/**
 * Does the person a story credits match the author of the post it links to?
 *
 * The name inside an X link cannot be trusted: x.com/anyone/status/ID opens
 * post ID whoever wrote it. So the real author is looked up from X's public
 * embed service, and Bluesky names from its public profile service. LinkedIn
 * has no such lookup, so only accounts listed in context/people.md are known.
 *
 * A mismatch can mean a wrong name or a wrong link, and code cannot tell which,
 * so the story is flagged, never renamed. Stories that credit nobody, and links
 * to articles or company pages, are not checked.
 */

const { parsePeopleFile } = require('../../src/adapters/markdown');

const plain = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const squash = s => plain(s).replace(/ /g, '');
const hasPhrase = (text, phrase) => !!plain(phrase) && ` ${plain(text)} `.includes(` ${plain(phrase)} `);
const surname = name => { const w = plain(name).split(' '); return w.length > 1 && w[w.length - 1].length > 2 ? w[w.length - 1] : ''; };

/** Names and account handles from context/people.md: [{ name, x, linkedin }] */
function peopleDirectory(peopleText) {
  return parsePeopleFile('people.md', { readFile: () => String(peopleText || '') }).map(p => ({
    name: p.name,
    x: (p.twitter || '').toLowerCase(),
    linkedin: ((p.linkedin || '').match(/\/in\/([^/?#]+)/) || [])[1]?.toLowerCase() || '',
  }));
}

/** The account in a link to one post, or null when the link is not a post. */
function parsePost(url) {
  const u = String(url);
  let m;
  if ((m = u.match(/\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/(\w+)\/status\/(\d+)/i))) return { site: 'x', handle: m[1].toLowerCase(), id: m[2], url: u };
  if ((m = u.match(/linkedin\.com\/posts\/([^/?#_]+)_/i))) return { site: 'linkedin', handle: m[1].toLowerCase(), url: u };
  if ((m = u.match(/bsky\.app\/profile\/([^/?#]+)\/post\//i))) return { site: 'bluesky', handle: m[1].toLowerCase(), url: u };
  return null;
}

/** Real author of a post, or null if the site does not say (deleted post, or site down). */
async function fetchAuthor(post) {
  try {
    if (post.site === 'bluesky') {
      const res = await fetch(`https://public.api.bsky.app/xrpc/app.bsky.actor.getProfile?actor=${encodeURIComponent(post.handle)}`, { signal: AbortSignal.timeout(15000) });
      return res.ok ? { name: (await res.json()).displayName || '', handle: post.handle } : null;
    }
    if (post.site !== 'x') return null;
    const target = encodeURIComponent(`https://twitter.com/${post.handle}/status/${post.id}`);
    const res = await fetch(`https://publish.twitter.com/oembed?omit_script=1&url=${target}`, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return null;
    const j = await res.json();
    const handle = String(j.author_url || '').split('/').pop().toLowerCase();
    return handle ? { name: j.author_name || '', handle } : null;
  } catch (_) { return null; }
}

/** People the story credits: tracked people in its subject, plus the name the model read. */
function creditedPeople(story, directory, credited) {
  const names = directory.filter(p => hasPhrase(story.subject, p.name)).map(p => p.name);
  const read = typeof credited === 'string' ? credited.trim() : '';
  if (read && hasPhrase(`${story.title} ${story.text}`, read) && !names.some(n => hasPhrase(n, read) || hasPhrase(read, n))) names.push(read);
  return names;
}

const isAuthor = (name, author) => {
  if (author.person) return hasPhrase(author.person, name) || hasPhrase(name, author.person);
  if (hasPhrase(author.name, name) || hasPhrase(name, author.name)) return true;
  const last = surname(name);
  return (last && (hasPhrase(author.name, last) || squash(author.handle).includes(last))) || squash(author.handle).includes(squash(name));
};

/**
 * Stories whose credited person did not write any of the linked posts.
 * @returns {Promise<Array<{id, reason, mismatch: true}>>}
 */
async function authorProblems(stories, { directory, verdicts = [], postAuthor = fetchAuthor, log = () => {} }) {
  const out = await Promise.all(stories.map(async s => {
    const posts = s.urls.map(parsePost).filter(Boolean);
    const credited = posts.length ? creditedPeople(s, directory, (verdicts.find(v => v.id === s.id) || {}).credited_to) : [];
    if (!credited.length) return null;
    const authors = await Promise.all(posts.map(async post => {
      const real = await postAuthor(post);
      if (!real && post.site !== 'linkedin') log(`   Could not look up who wrote ${post.url}`);
      const handle = real ? real.handle : post.handle;
      const person = (directory.find(p => p[post.site] === handle) || {}).name;
      // An account we could not look up and do not know is not proof of anything
      return { name: (real && real.name) || '', handle, person, sure: !!(real || person), url: post.url };
    }));
    // One link by the credited person is enough, and so is a story that names the real author
    const named = a => [a.person, a.name].some(n => n && (hasPhrase(`${s.title} ${s.text}`, n)));
    if (authors.some(a => credited.some(c => isAuthor(c, a)) || named(a) || !a.sure)) return null;
    const a = authors[0];
    return { id: s.id, mismatch: true, reason: `credits ${credited.join(' and ')}, but the linked post is by ${a.person || a.name || a.handle} (@${a.handle}): ${a.url}` };
  }));
  return out.filter(Boolean);
}

module.exports = { peopleDirectory, parsePost, fetchAuthor, authorProblems };
