# Tracked Companies

Companies whose product changes, launches, and updates we monitor.

This file defines which companies and products matter for product management–focused AI research. It is a long-lived context file and must be opinionated, scoped, and low-noise.

---

## OpenAI
**Category:** Foundation models / AI platforms
**Why we track them:** Market leader in consumer AI adoption. Their pricing, feature rollouts, and API changes set industry expectations and influence user behavior patterns.
**What to watch for:**
- API pricing and rate limit changes
- New model releases (GPT-4 variants, etc.)
- ChatGPT feature launches (multimodal, custom instructions, memory)
- Enterprise product changes (Team, Enterprise tiers)
- Developer product launches (Assistants API, fine-tuning tools)
**Ignore unless:**
- Research papers without product implications
- Pure research announcements
- Partnership announcements without product changes
**Primary sources:**
- https://openai.com/blog (feed_url: https://openai.com/news/rss.xml)
- https://developers.openai.com/changelog (feed_url: scrape)
- https://help.openai.com/en/articles/6825453-chatgpt-release-notes (feed_url: scrape)

---

## Anthropic
**Category:** Foundation models / AI platforms
**Why we track them:** Strong product discipline and clear positioning. Their approach to safety, pricing, and enterprise features provides contrast to OpenAI's moves.
**What to watch for:**
- Claude model releases and capabilities
- API pricing and access changes
- Console and enterprise feature launches
- Context window increases and their impact on use cases
- Tool use and function calling features
**Ignore unless:**
- Safety research without product implications
- Academic publications
**Primary sources:**
- https://www.anthropic.com/news (feed_url: scrape)
- https://docs.anthropic.com/en/release-notes/api
- https://claude.com/blog (feed_url: https://claude.com/blog/rss.xml)

---

## Google
**Category:** Foundation models / AI platforms
**Why we track them:** Massive distribution and integration into existing products. Their approach to embedding AI into search, workspace, and developer tools shows how incumbents adapt. Gemini became a daily-driver contender in late 2026, so model launches here now shape what every other AI product ships.
**Products to track:**
- Gemini models (Gemini 4 Neon, Hydrogen, Carbon, Helium, Titanium, Live) and the Gemini API
- Google AI Studio and Google Antigravity (agentic coding IDE and CLI)
- Gemini app, including the Gemini agent, Tasks and Gemini Live
- AI Mode and Search Live in Google Search
- Google Labs (Flow, Stitch, Pomelli, NotebookLM)
- Nano Banana, Veo and Lyria creative models
- Google Workspace AI (Docs, Sheets, Gmail) and Vertex AI
**What to watch for:**
- Any new Gemini model or version (including point releases like 4.1) with pricing, context window and positioning
- Gemini model rollouts into Search, the Gemini app, Workspace and Android
- Gemini API and AI Studio changes that affect builders (pricing, rate limits, new tools)
- Antigravity releases and agent features
- Gemini app agent and assistant features
- Google Labs experiments that graduate into products
**Ignore unless:**
- Research-only announcements with no product path
- Hardware launches (unless they enable new product capabilities)
- Internal org changes
**Primary sources:**
- https://blog.google/innovation-and-ai/models-and-research/gemini-models/ (feed_url: https://blog.google/innovation-and-ai/models-and-research/gemini-models/rss/)
- https://blog.google/innovation-and-ai/products/gemini-app/ (feed_url: https://blog.google/innovation-and-ai/products/gemini-app/rss/)
- https://blog.google/innovation-and-ai/ (feed_url: https://blog.google/innovation-and-ai/rss/)
- https://blog.google/products-and-platforms/products/search/ (feed_url: https://blog.google/products-and-platforms/products/search/rss/)
- https://blog.google/technology/google-labs/ (feed_url: https://blog.google/technology/google-labs/rss/)
- https://deepmind.google/blog/ (feed_url: https://deepmind.google/blog/rss.xml)
- https://antigravity.google/blog/ (feed_url: https://antigravity.google/blog/rss.xml)
- https://ai.google.dev/gemini-api/docs/changelog
- https://antigravity.google/docs/changelog/
- https://blog.google/products/workspace/ (feed_url: https://blog.google/products/workspace/rss/)
- https://workspaceupdates.googleblog.com/ (feed_url: https://workspaceupdates.googleblog.com/feeds/posts/default)
- https://cloud.google.com/vertex-ai/docs/release-notes
**Key people:** Logan Kilpatrick, Josh Woodward, Tulsee Doshi, Varun Mohan, Paige Bailey (see context/people.md)

---

## Microsoft
**Category:** Foundation models / AI platforms
**Why we track them:** Deep integration into productivity software. Copilot's rollout across Office, Windows, and developer tools shows enterprise AI adoption patterns.
**What to watch for:**
- Copilot feature launches across products (Office, Windows, GitHub)
- Pricing changes for Copilot subscriptions
- Azure OpenAI Service updates
- Developer tool integrations (VS Code, GitHub Copilot)
- Enterprise security and compliance features
**Ignore unless:**
- Pure infrastructure announcements
- Partnership announcements without product changes
**Primary sources:**
- https://blogs.microsoft.com/ai/
- https://github.blog/category/product/copilot/
- https://azure.microsoft.com/en-us/blog/ (feed_url: https://azure.microsoft.com/en-us/blog/feed/)

---

## Meta
**Category:** Foundation models / AI platforms
**Why we track them:** Open-source model strategy (Llama) plus a real consumer AI product push. Muse is Meta's personal agent — the first Meta AI product that competes directly with ChatGPT and Instinct on daily task completion, not just chat. Their newsroom is where product launches actually land; the Llama research blog is not enough.
**What to watch for:**
- Muse product launches, pricing, connectors, autonomy, and security model (Secure VM, Sentinel)
- Muse Spark / Muse Glimmer model releases and what they unlock in the agent
- Llama model releases and licensing changes
- AI features in consumer products (Instagram, WhatsApp, Facebook, WhatsApp access to Muse)
- Muse on Ray-Ban Meta / AI glasses and other hardware distribution
- Developer tooling around Llama, Muse API, and Muse Code
**Ignore unless:**
- VR/AR hardware launches with no AI or Muse capability implications
- Internal research without product implications
- Policy or CSR posts with no product change
**Primary sources:**
- https://about.fb.com/news/ (feed_url: https://about.fb.com/feed)
- https://ai.meta.com/blog/ (feed_url: scrape)

---

## GitHub
**Category:** Developer & AI tooling
**Why we track them:** Copilot adoption patterns and pricing inform developer tool economics. Their integration of AI into core workflows shows how developer tools evolve.
**What to watch for:**
- GitHub Copilot pricing and feature changes
- Copilot Chat and CLI updates
- Actions and CI/CD AI integrations
- Enterprise Copilot features and policies
**Ignore unless:**
- Infrastructure updates without AI implications
- General platform features unrelated to AI
**Primary sources:**
- https://github.blog/category/product/copilot/ (feed_url: https://github.blog/category/product/copilot/feed/)
- https://github.blog/changelog/ (feed_url: https://github.blog/changelog/feed/)

---

## Cursor
**Category:** Developer & AI tooling
**Why we track them:** Product-led approach to AI coding assistants. Their rapid iteration and feature launches show what developers actually want from AI coding tools.
**What to watch for:**
- New editor features and workflows
- Model switching and provider integrations
- Pricing changes
- Enterprise features
- Developer workflow innovations
**Ignore unless:**
- Marketing-only announcements
**Primary sources:**
- https://cursor.com/changelog (feed_url: https://cursor.com/changelog/rss.xml)

---

## Vercel
**Category:** Developer & AI tooling
**Why we track them:** AI SDK and v0 show how platforms integrate AI into developer workflows. Their approach to AI tooling influences frontend development patterns.
**What to watch for:**
- AI SDK updates and new providers
- v0 feature launches and capabilities
- Integration patterns with Next.js and React
- Developer experience improvements
**Ignore unless:**
- Infrastructure-only updates
- General platform features without AI implications
**Primary sources:**
- https://vercel.com/blog (feed_url: https://vercel.com/atom)
- https://vercel.com/changelog (feed_url: https://vercel.com/changelog/feed)

---

## Replicate
**Category:** Developer & AI tooling
**Why we track them:** Model hosting and API patterns. Their approach to making models accessible shows infrastructure trends for AI applications.
**What to watch for:**
- New model additions and capabilities
- API changes and pricing
- Developer tooling improvements
- Enterprise features
**Ignore unless:**
- Infrastructure-only announcements
**Primary sources:**
- https://replicate.com/blog (feed_url: https://replicate.com/blog/rss)

---

## LangChain / LangSmith
**Category:** Developer & AI tooling
**Why we track them:** De facto standard for building LLM applications. Their product decisions shape how developers build agentic workflows and production AI systems.
**What to watch for:**
- LangChain framework updates and new features
- LangSmith observability and debugging features
- LangGraph and agent workflow tools
- Integration patterns and ecosystem changes
**Ignore unless:**
- Pure documentation updates
- Community events without product implications
**Primary sources:**
- https://blog.langchain.dev/ (feed_url: https://www.langchain.com/blog/rss.xml)

---

## Mastra
**Category:** Developer & AI tooling
**Why we track them:** TypeScript-first framework for building AI agents. Founded by Gatsby team (2024), rapid growth with millions of monthly downloads. Their approach to agent frameworks provides contrast to Python-heavy alternatives.
**What to watch for:**
- Framework updates and new features
- Agent workflow and orchestration capabilities
- Integration patterns with TypeScript/JavaScript ecosystems
- Developer experience improvements
- Enterprise or production-ready features
**Ignore unless:**
- Pure documentation updates
- Marketing-only announcements
- Community events without product implications
**Primary sources:**
- https://mastra.ai/blog (feed_url: scrape)

---

## Notion
**Category:** Consumer & productivity software
**Why we track them:** AI integration into productivity workflows. Their approach to embedding AI into existing products shows how incumbents adapt without disrupting core UX.
**What to watch for:**
- AI feature launches (Q&A, writing assistance, summarization)
- Pricing changes for AI features
- Enterprise AI capabilities
- Integration patterns with other tools
**Ignore unless:**
- General product features without AI implications
- Marketing campaigns
**Primary sources:**
- https://www.notion.com/blog (feed_url: scrape)
- https://www.notion.com/releases (feed_url: https://www.notion.com/releases/rss.xml)

---

## Perplexity
**Category:** Consumer & productivity software
**Why we track them:** Product-led approach to AI search. Their rapid iteration and feature launches show what users want from AI-powered information retrieval.
**What to watch for:**
- New search capabilities and features
- Pricing and subscription changes
- Mobile app updates
- Enterprise features
- Integration patterns
- Personal CFO and other personal finance features
**Ignore unless:**
- Marketing-only announcements
**Primary sources:**
- https://www.perplexity.ai/hub/blog (feed_url: scrape)

---

## Character.AI
**Category:** Consumer & productivity software
**Why we track them:** Consumer engagement patterns and monetization. Their approach to conversational AI shows what drives user retention and willingness to pay.
**What to watch for:**
- Feature launches (voice, image generation, etc.)
- Monetization changes (subscription tiers, features)
- User engagement patterns and metrics (if shared)
- Mobile app updates
**Ignore unless:**
- Marketing campaigns
- Partnership announcements without product changes
**Primary sources:**
- https://blog.character.ai (feed_url: scrape)

---

## Midjourney
**Category:** Consumer & productivity software
**Why we track them:** Image generation market leader. Their pricing, feature launches, and quality improvements set expectations for creative AI tools.
**What to watch for:**
- Model updates and quality improvements
- New features (inpainting, upscaling, etc.)
- Pricing changes
- API or integration launches
**Ignore unless:**
- Community events
- Art showcases without product implications
**Primary sources:**
- https://updates.midjourney.com/ (feed_url: scrape)

---

## Runway
**Category:** Video & creative AI
**Why we track them:** Video generation market leader and the most product-mature company in the space. Their model releases, pricing, and API decisions set the baseline for the category.
**What to watch for:**
- Video generation model updates (Gen-3 and beyond)
- New creative tools and features
- Pricing changes
- API launches and developer platform moves
- Workflow integrations with creative tools
**Ignore unless:**
- Marketing campaigns without product changes
- Partnership announcements without product changes
**Primary sources:**
- https://runway.com/blog (feed_url: scrape)

---

## Pika
**Category:** Video & creative AI
**Why we track them:** Fast-growing consumer video generation product. Their rapid iteration on UX and pricing shows what's working for non-professional users trying to create video with AI.
**What to watch for:**
- Model quality updates and new capabilities
- Feature launches (editing, styles, motion controls)
- Pricing and plan changes
- Mobile app updates
- Adoption signals
**Ignore unless:**
- Marketing campaigns without product changes
**Primary sources:**
- https://pika.art/blog (feed_url: scrape)

---

## Luma AI
**Category:** Video & creative AI
**Why we track them:** Dream Machine is one of the most-used video generation products among creative professionals. Their product decisions — especially around quality, speed, and pricing — are closely watched signals for where the category is heading.
**What to watch for:**
- Dream Machine model updates and quality improvements
- New generation features (camera control, character consistency)
- Pricing and access changes
- API or integration launches
- Product comparisons that reveal competitive positioning
**Ignore unless:**
- Research-only announcements without product implications
**Primary sources:**
- https://lumalabs.ai/blog (feed_url: scrape)

---

## HeyGen
**Category:** Video & creative AI
**Why we track them:** Leading AI video platform for business use — avatars, translation, marketing content. Represents the enterprise/B2B angle of video AI that Runway and Pika don't cover. Their product decisions show how video AI gets applied in professional and commercial contexts.
**What to watch for:**
- Avatar and presenter feature updates
- Video translation and localization capabilities
- Enterprise features and integrations
- Pricing changes
- API and workflow integration launches
**Ignore unless:**
- Marketing campaigns without product changes
**Primary sources:**
- https://www.heygen.com/blog (feed_url: scrape)

---

## Synthesia
**Category:** Video & creative AI
**Why we track them:** Enterprise AI video platform — corporate training, L&D, internal comms. One of the clearest signals for how large organizations are actually adopting AI video. Their product decisions show what enterprise buyers need before they'll trust AI-generated video at scale.
**What to watch for:**
- Feature launches for enterprise use cases (custom avatars, branding, compliance)
- Pricing and plan changes
- Enterprise integrations (LMS, CMS, HR platforms)
- Adoption and usage signals
- Security and compliance features
**Ignore unless:**
- Marketing campaigns without product changes
**Primary sources:**
- https://www.synthesia.io/blog (feed_url: scrape)

---

## Stripe
**Category:** Fintech or fintech-adjacent platforms
**Why we track them:** AI features in payment infrastructure. Their approach to embedding AI into financial workflows shows how fintech platforms adapt.
**What to watch for:**
- AI-powered fraud detection improvements
- AI features in Stripe products (if any)
- Developer tooling with AI capabilities
**Ignore unless:**
- General payment infrastructure updates
- Non-AI product launches
**Primary sources:**
- https://stripe.com/blog (feed_url: https://stripe.com/blog/feed.rss)

---

## Plaid
**Category:** Fintech or fintech-adjacent platforms
**Why we track them:** Financial data infrastructure. Their approach to AI in financial data processing and insights shows fintech AI patterns.
**What to watch for:**
- AI features in data processing
- Insights and analytics powered by AI
- Developer tooling with AI capabilities
**Ignore unless:**
- General infrastructure updates
- Non-AI product launches
**Primary sources:**
- https://plaid.com/blog/ (feed_url: https://plaid.com/blog/rss.xml)

---

## Mistral AI
**Category:** Foundation models / AI platforms
**Why we track them:** European alternative with open-source focus. Their model releases and API approach provide contrast to US-based providers.
**What to watch for:**
- Model releases and capabilities
- API pricing and access
- Open-source model releases
- Enterprise features
**Ignore unless:**
- Research-only announcements
- Partnership announcements without product changes
**Primary sources:**
- https://mistral.ai/news (feed_url: scrape)

---

## Cohere
**Category:** Foundation models / AI platforms
**Why we track them:** Enterprise-focused approach to language models. Their positioning and features show how to serve enterprise use cases differently.
**What to watch for:**
- Model releases and capabilities
- Enterprise features (security, compliance, etc.)
- API pricing and access
- Industry-specific solutions
**Ignore unless:**
- Research-only announcements
- Partnership announcements without product changes
**Primary sources:**
- https://cohere.com/blog (feed_url: scrape)

---

## Lovable
**Category:** Developer & AI tooling
**Why we track them:** Fastest-growing AI app builder ($200M ARR, $6.6B valuation). Their rapid feature iteration and pricing decisions show what's working in the no-code/vibe-coding space. Direct signal for how non-developers build products with AI.
**What to watch for:**
- New capabilities (collaboration, AI features, integrations)
- Pricing and plan changes
- Workflow patterns (what kinds of apps users actually build)
- Enterprise features and adoption signals
- Developer experience improvements
**Ignore unless:**
- Marketing campaigns without product changes
- Generic AI hype content
**Primary sources:**
- https://lovable.dev/blog (feed_url: https://lovable.dev/blog/rss.xml)
- https://docs.lovable.dev/changelog (feed_url: https://docs.lovable.dev/changelog/rss.xml)

---

## Wispr Flow
**Category:** Consumer & productivity software
**Why we track them:** Leading voice-to-text AI tool for professionals ($81M raised, users at OpenAI, Vercel, Nvidia). Their product decisions show how AI changes input modalities and professional workflows.
**What to watch for:**
- Feature launches (new editing, language, or workflow capabilities)
- Platform expansions (new OS, mobile, integrations)
- Pricing changes
- Workflow patterns that reveal how users adopt voice-first AI
**Ignore unless:**
- Infrastructure or backend changes without user-facing implications
**Primary sources:**
- https://wisprflow.ai/blog (feed_url: scrape)
- https://roadmap.wisprflow.ai/ (feed_url: scrape)

---

## Windsurf (Codeium)
**Category:** Developer & AI tooling
**Why we track them:** Direct Cursor competitor with different architectural choices (Cascade agent, flow state model). Their product decisions provide contrast to Cursor and GitHub Copilot, showing what developers actually want from AI editors.
**What to watch for:**
- Editor feature launches and agent capabilities
- Model and provider integrations
- Pricing changes
- Enterprise features
- Developer workflow innovations
**Ignore unless:**
- Marketing-only announcements
**Primary sources:**
- https://devin.ai/blog (feed_url: https://devin.ai/rss.xml)

---

## Replit
**Category:** Developer & AI tooling
**Why we track them:** AI-first development environment with strong consumer and education reach. Their product decisions show how AI changes who can build software and what "development" means.
**What to watch for:**
- AI Agent and Ghostwriter feature launches
- Pricing and access changes (especially free tier)
- Deployment and hosting capabilities
- Mobile development patterns
- Enterprise or education features
**Ignore unless:**
- Infrastructure-only updates
- Community events without product implications
**Primary sources:**
- https://blog.replit.com (feed_url: https://blog.replit.com/feed.xml)

---

## Apple
**Category:** Consumer & AI platforms
**Why we track them:** Privacy-first, on-device AI strategy that's fundamentally different from every other company on this list. Apple Intelligence, Writing Tools, and their approach to running models on-device set the terms for how a billion-user consumer platform handles AI — and creates real constraints and opportunities for anyone building iOS or macOS products.
**What to watch for:**
- Apple Intelligence feature launches and expansions
- On-device model capabilities and what they unlock for third-party apps
- Siri improvements and agentic capabilities
- AI features in iOS, macOS, and core apps (Mail, Messages, Photos)
- Developer APIs for on-device AI (Core ML, Create ML)
- Privacy and data handling decisions that affect what AI features are possible
**Ignore unless:**
- Hardware launches without AI capability implications
- Marketing without product changes
**Primary sources:**
- https://www.apple.com/newsroom/ (feed_url: https://www.apple.com/newsroom/rss-feed.rss)
- https://developer.apple.com/news/releases/ (feed_url: https://developer.apple.com/news/releases/rss)

---

## Amazon / AWS
**Category:** Foundation models / AI platforms
**Why we track them:** The enterprise AI infrastructure story. AWS Bedrock, Amazon Q, and Nova models are how a large chunk of enterprise AI gets built and deployed quietly — without the hype of OpenAI or Anthropic. Their pricing, model availability, and tooling decisions affect what enterprise PMs can actually ship.
**What to watch for:**
- AWS Bedrock model additions and pricing
- Amazon Q (dev assistant and business assistant) feature launches
- Nova model releases and capabilities
- SageMaker and ML infrastructure updates with product implications
- Enterprise AI feature launches in core AWS services
**Ignore unless:**
- Infrastructure-only announcements without product or developer implications
- Pure cloud pricing changes unrelated to AI
**Primary sources:**
- https://aws.amazon.com/blogs/machine-learning/ (feed_url: https://aws.amazon.com/blogs/machine-learning/feed/)
- https://aws.amazon.com/new/ (feed_url: https://aws.amazon.com/new/feed/)

---

## Serval
**Category:** Enterprise software
**Why we track them:** The clearest test of whether AI-native startups can replace incumbent enterprise software, not just sit on top of it. Serval is going straight at ServiceNow for IT and employee service management. Its Catalyst agent turns plain-language requests into deterministic, governed code workflows, which is a different bet from letting agents act freely. $150M Series C at $3B led by Sequoia (Oct 2026), its third round in 12 months, plus a 100+ person automation-engineer services arm that says a lot about what enterprise AI adoption still takes.
**What to watch for:**
- Catalyst, Journeys and Flow launches: how far "describe it and the agent builds it" gets beyond IT into HR, finance, security and legal
- Governance choices: approvals, access controls, simulations and testing before automations run
- Go-to-market moves: self-serve and credit-card buying for Flow vs. enterprise rip-and-replace deals
- ServiceNow displacement evidence: named migrations, time to switch, what customers move first
- Pricing and packaging, especially any shift from seats to outcomes or automations
- The services arm: whether forward-deployed automation engineers become a model others copy
**Ignore unless:**
- SEO listicles and "best tools" comparison posts on their blog
- Hiring and culture posts with no product signal
- Funding coverage that repeats the Series C without new detail
**Primary sources:**
- https://docs.serval.com/sections/release-notes

---

## Salesforce
**Category:** Enterprise software
**Why we track them:** Agentforce is the most aggressive enterprise AI agent push from a major incumbent. Their approach to embedding AI agents into CRM workflows — and how enterprise buyers respond — is a live case study in what it takes to sell AI autonomy to large organizations.
**What to watch for:**
- Agentforce feature launches and capability expansions
- Einstein AI feature updates across Sales, Service, and Marketing clouds
- Pricing changes for AI features
- Enterprise adoption signals and customer case studies
- Integration patterns with other enterprise tools
**Ignore unless:**
- Generic CRM updates without AI implications
- Marketing campaigns without product changes
**Primary sources:**
- https://www.salesforce.com/blog/ (feed_url: scrape)
- https://help.salesforce.com/s/articleView?id=release-notes.salesforce_release_notes.htm

---

## Adobe
**Category:** Consumer & productivity software
**Why we track them:** Firefly and AI in Creative Cloud show how a legacy creative platform embeds AI without destroying its core UX. Their approach — generative credits, Content Credentials, copyright handling — is the template for any PM adding AI to a creative workflow.
**What to watch for:**
- Firefly model updates and new generation capabilities
- AI feature launches in Photoshop, Premiere, Acrobat, Express
- Pricing changes for AI features (generative credits model)
- Content Credentials and provenance tooling
- API and third-party integration launches
**Ignore unless:**
- Marketing campaigns without product changes
- Pure creative showcase without product implications
**Primary sources:**
- https://news.adobe.com/ (feed_url: scrape)

---

## Figma
**Category:** Developer & design tooling
**Why we track them:** AI features in the tool most product teams use daily. Their decisions about what AI to embed in design workflows — and what not to — directly affect how PMs and designers work together. Also a live case study in how a design tool navigates the tension between AI assistance and creative ownership.
**What to watch for:**
- AI feature launches (design suggestions, auto-layout, content generation)
- Figma Make and AI-assisted prototyping updates
- Pricing changes for AI features
- Dev Mode AI features and developer handoff improvements
- FigJam AI updates
**Ignore unless:**
- Infrastructure or performance updates without feature implications
- Marketing campaigns without product changes
**Primary sources:**
- https://www.figma.com/blog/ (feed_url: https://www.figma.com/blog/feed/atom.xml)
- https://www.figma.com/release-notes/

---

## ElevenLabs
**Category:** Voice & audio AI
**Why we track them:** The Midjourney of voice — the tool people actually use when they want AI audio that sounds real. Their product decisions on voice cloning, multilingual support, and API access define the state of the art for anyone building voice-first features.
**What to watch for:**
- New voice model releases and quality improvements
- Voice cloning and custom voice features
- Multilingual and localization capabilities
- API pricing and access changes
- Product launches beyond TTS (dubbing, sound effects, audio generation)
- Enterprise features and integrations
**Ignore unless:**
- Marketing campaigns without product changes
**Primary sources:**
- https://elevenlabs.io/blog (feed_url: scrape)
- https://elevenlabs.io/changelog (feed_url: https://elevenlabs.io/blog/rss.xml)

---

## Slack
**Category:** Consumer & productivity software
**Why we track them:** AI features inside the tool where most product teams already live. Slack's AI decisions — summaries, search, huddle transcripts, workflow automation — show how a communication platform embeds AI without disrupting the core experience. Also a signal for how Salesforce AI strategy (Agentforce) gets distributed into daily workflows.
**What to watch for:**
- Slack AI feature launches (summaries, search, channel recaps)
- Workflow builder AI automation features
- Integration with Salesforce AI (Agentforce in Slack)
- Pricing changes for AI features
- Enterprise policy and admin controls for AI
**Ignore unless:**
- General Slack platform updates without AI implications
- Marketing campaigns
**Primary sources:**
- https://slack.com/blog (feed_url: https://slack.com/blog/rss)
- https://slack.com/release-notes/ (feed_url: https://slack.com/release-notes/mac/rss)

---

## Instinct
**Category:** Consumer & productivity software
**Why we track them:** The breakout personal AI agent of 2026 and Meta Muse's main startup rival. Founded by Noah Shinn (Spear Street Technology). Users text or call it — no app — and it acts across email, calendar, shopping, and travel using the user's actual devices. Invite-only, growing fast, and forcing the category to answer how much autonomy, credential access, and take-rate users will accept.
**What to watch for:**
- Product changes: access model, channels (iMessage, WhatsApp, voice, email), connectors, what it will and won't do autonomously
- Trust, privacy, and credential-delegation decisions (passwords, MFA, credit cards)
- Pricing and business model (take rates vs. subscription vs. free)
- User behavior: retention, slowdowns, unexpected actions, invite dynamics
- Competitive moves against Muse and other personal agents
**Ignore unless:**
- Pure funding announcements with no product, pricing, or usage signal
- Personality coverage of the founder with no product substance
**Primary sources:**
- https://instinct.com (feed_url: scrape)

---

## Hark
**Category:** Consumer & productivity software
**Why we track them:** Personal AI lab founded by Brett Adcock (Figure AI, Archer) building its own models plus AI-native hardware. Hark Pro launched Oct 6, 2026 as a free, ad-free assistant that acts on your behalf, a direct rival to Instinct and Meta Muse with a privacy-first pitch.
**What to watch for:**
- Hark Pro product changes: channels (iMessage, RCS), Handoff, panels, computer-use agent, what it does autonomously
- Privacy and memory decisions, and how they differ from Muse and Instinct
- Business model: free with no ads, paid tiers, Hark Card
- Hardware plans (device promised for 2027) and carrier or chip partnerships with product impact
**Ignore unless:**
- Funding news with no product, pricing or usage signal
**Primary sources:**
- https://hark.com/articles (feed_url: scrape)

---

## Sunflower
**Category:** Consumer & productivity software
**Why we track them:** AI-native email client from Bobby Goodlatte (early Facebook product designer). Launched publicly Dec 10, 2026 on iPhone for Gmail: a Home tab that shows only what needs you, an assistant (Sunny) that drafts replies in your voice, and mail stored on device. A clear case study in calm, AI-first UX that hides the AI.
**What to watch for:**
- New features (Signal Layer, Editions newsletter digest, Sunny) and platforms beyond iPhone and Gmail
- Pricing: free app vs. the roughly $10/month Pro plan
- Privacy and on-device design choices
- Competitive moves vs. Gmail AI Inbox, Superhuman and other AI inboxes
**Ignore unless:**
- Funding news with no product, pricing or usage signal
**Primary sources:**
- https://sunflower.me (feed_url: scrape)

---

## Thinking Machines Lab
**Category:** Frontier AI lab
**Why we track them:** Mira Murati's lab (former OpenAI CTO). Makes Tinker, a fine-tuning API, and the Inkling models. On Dec 17, 2026 it opened a free US preview of Inkling Interaction, a real-time voice, video and screen model that listens and talks at once while running tools. It competes with GPT-Live and Gemini Live Duplex.
**What to watch for:**
- Inkling Interaction access: playground limits, Interaction API waitlist opening, pricing
- New Inkling models and Tinker features developers can use
- Open-weights decisions and research posts that change how products get built
**Ignore unless:**
- Funding, valuation or staffing news with no product signal
**Primary sources:**
- https://thinkingmachines.ai/blog/ (feed_url: scrape)
- https://thinkingmachines.ai/news/ (feed_url: scrape)

---

## Nori
**Category:** Consumer AI agents
**Why we track them:** San Francisco startup (Domus Next Inc.) behind the Nori family app and the 15.6-inch Nori Family Hub screen, used by 200,000+ families. On Dec 8, 2026 it launched SuperNori, an agent built around shared family context: it plans meals around allergies, sends grocery lists to Instacart, places calls, and buys things only after a family member approves. A leading case of a personal agent moving from organizing tasks to doing them, outside work and coding.
**What to watch for:**
- SuperNori rollout to app-only users without a Hub (promised for January 2027)
- Pricing: Nori AI Plus at $59.99/year and the add-on for browser, calls and email
- Approval and autonomy design: what needs a yes, and what families let it do on its own
- New actions, integrations and trust or safety issues with shared household data
**Ignore unless:**
- Hardware sales, holiday discounts or funding news with no agent or product signal
**Primary sources:**
- https://heynori.com/article (feed_url: scrape)
- https://supernori.heynori.com/ (feed_url: scrape)

---

## The AI Daily Brief
**Category:** Media / Signal aggregation
**Why we track them:** Top-ranked daily AI podcast (#4 in US Technology). Nathaniel Whittemore surfaces product-relevant signals across the AI landscape daily — useful for catching launches and patterns that RSS feeds from tracked companies may miss.
**What to watch for:**
- Episodes covering shipped product changes from tracked companies
- Patterns or trends across multiple companies in a single week
- Product strategy analysis and market dynamics
**Ignore unless:**
- Pure news recap without analysis
- Speculative or hype-driven episodes
- Episodes covering only topics already covered in depth that week
**Primary sources:**
- https://aidailybrief.beehiiv.com/ (feed_url: https://anchor.fm/s/f7cac464/podcast/rss)

---

## Invest Like the Best
**Category:** Media / Signal aggregation
**Why we track them:** Patrick O'Shaughnessy's long-form interviews with founders and operators. Guests often say things here they have not written down — product strategy, business model, trust, and compute constraints. The Instinct episode is a good example of the kind of primary-source founder conversation this feed catches before it shows up in company blogs.
**What to watch for:**
- Episodes with AI product founders, especially tracked companies (Instinct, OpenAI, Conviction, and similar)
- Founder explanations of product decisions, pricing, distribution, and what users actually do
- Cross-episode patterns on personal agents, take rates, and compute as a product constraint
**Ignore unless:**
- Pure public-markets / stock-picking episodes with no product or AI operating insight
- Recap or clip packages that add nothing beyond an episode already covered
**Primary sources:**
- https://colossus.com/series/invest-like-the-best/ (feed_url: https://feeds.megaphone.fm/CLS2859450455)

---
