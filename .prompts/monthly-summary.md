# Monthly Summary Generation Prompt

Use this prompt when generating monthly summaries for the AI PM Research Hub.

## Instructions

Generate a monthly summary based on all daily updates from the month. The summary should:

### Tone & Style
- Write like a human explaining to another human
- Be conversational and friendly, not corporate or jargony
- Avoid AI slop phrases like "in the evolving landscape" or "cutting-edge"
- Use specific examples and numbers when available
- Keep it concise - respect the reader's time
- Never use em dashes. Use commas, periods, colons, or parentheses instead
- Each company or story counts once, even if it appeared in several daily issues

### Structure

**Opening paragraph (2-3 sentences):**
- Identify the main theme or shift happening this month
- Make it compelling - why should someone care?
- Don't repeat what you'll say in the bullets

**Second paragraph (1-2 sentences):**
- Add a secondary theme or observation if relevant
- Connect it back to practical implications for PMs

**What Matters section (3 bullets):**
- Each bullet should have a **bold header** followed by specific details
- Include concrete examples (company names, product names, numbers)
- Show don't tell - use specifics not generalities
- Each bullet should stand alone - don't assume they read the others

**Essential Resources (3 items):**
- Pick the 3 most valuable/impactful sources from the month
- NO DUPLICATES - verify each source is unique
- Format: `**Source**: [Descriptive title](URL). One-line summary of what you'll learn.`
- One-line summaries should be specific and actionable
- Prioritize diversity: different companies, different perspectives, different types of content

### Quality Checks

Before finalizing, verify:
- [ ] No duplicate sources in Essential Resources
- [ ] Opening paragraphs don't repeat the bullet points
- [ ] Each bullet has specific examples (names, numbers, products)
- [ ] No jargon or corporate speak
- [ ] Sounds like a human wrote it
- [ ] Links are all unique and valid
- [ ] Resource descriptions are specific and helpful

### Bad Example
❌ "Companies sharing production agent system implementations as the space matures from experimentation to real-world deployment at scale."

### Good Example
✅ "LangChain's Remote case study reveals practical patterns for multi-agent customer onboarding that handles 1000+ users."

## Template

```markdown
---
title: "[Month] [Year] Research Summary"
date: [YYYY-MM-01]
tags:
  - monthly-summary
  - ai-pm-research
---

# [Month] [Year] Research Summary

[2-3 sentence opening paragraph identifying the main theme/shift. Be specific and compelling.]

[1-2 sentence secondary observation connecting to PM implications.]

## What Matters

- **[Bold header for theme 1].** [Specific details with examples, company names, numbers.]
- **[Bold header for theme 2].** [Specific details with examples, company names, numbers.]
- **[Bold header for theme 3].** [Specific details with examples, company names, numbers.]


## Essential Resources (3)

1. **[Source]**: [Descriptive title](URL). [One-line specific summary.]
2. **[Source]**: [Descriptive title](URL). [One-line specific summary.]
3. **[Source]**: [Descriptive title](URL). [One-line specific summary.]
```

Note: Output only the body starting at the `#` heading. Do NOT include frontmatter, code fences, or a footer line. The pipeline adds those automatically.

**Note:** The "View all updates" link now points to the dashboard with pre-populated date filters for the entire month. Replace `[YYYY-MM-last-day]` with the actual last day of the month (28/29/30/31).

## How to Use

The script will provide you with:
- **One-Line Summaries**: A single sentence from each daily update capturing the day's key insights
- **Weekly Patterns**: Patterns identified in "This Week's Pattern" sections from daily updates
- **All Items**: Full details from the "Items" section of each daily update, including:
  - Company/Author name and title
  - Source URL
  - What happened (2-4 sentences)
  - Why it matters for PMs (2-3 sentences)
  - Dates for each item

**Your process:**
1. Review the one-line summaries to identify overarching themes
2. Look at weekly patterns to see recurring topics
3. Review all items to understand the depth and breadth of coverage
4. Identify 2-3 main themes or shifts that connect multiple items
5. Pick the 3 most valuable distinct sources (prioritize diversity: different companies, different perspectives)
6. Write opening paragraphs that set up the themes without repeating bullets
7. Write specific, example-rich bullet points for "What Matters"
8. Format Essential Resources with source, title, URL, and one-line summary
9. Run through quality checks
10. Generate the summary

## Notes

- Monthly summaries should feel like a curator's perspective, not a dry recap
- Focus on signals and patterns, not just events
- Help readers understand what matters and why
- Make it easy to scan but rewarding to read carefully
- Use the "Why it matters for PMs" sections from daily updates to inform your synthesis
- Reference specific companies, products, and numbers from the daily items
- Connect patterns across multiple days - don't just summarize individual items
- The "This Week's Pattern" sections from daily updates can help identify monthly themes
