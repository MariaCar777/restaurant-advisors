# Restaurant Advisors

A team of **synthetic employees**: ten AI experts built as Claude Code agents, plus a meta agent that builds new ones. They advise **Canyon Grill**, a fictional independent restaurant with 2 locations in Utah County, using the demo sales and reviews from [Review Pulse](https://zingy-mandazi-c141b6.netlify.app/).

Chat with one expert, or **ask the whole team**: Rosa (the orchestrator) picks 2 to 4 experts, they answer in parallel, and she combines their answers into one plan with owners and next steps.

Maria Carmona · CAI 2300 Introduction to NLP (Fall 2026, Dr. Ernesto Lee) · Agent Assignment.

## The team
| Expert | Role | Brain |
|---|---|---|
| Rosa Delgado | General manager, orchestrator | Sonnet |
| Marco Reyes | Sales data analyst | Sonnet |
| Dana Whitfield | Chef and menu engineer | Sonnet |
| Priya Nair | Guest voice and review analyst (NLP) | Sonnet |
| Grace Okafor | Finance controller | Opus |
| Luis Herrera | Operations and staffing | Sonnet |
| Jade Kim | Local marketing and reputation | Sonnet |
| Ben Carter | SOP writer, trainer and recipe adherence coach | Sonnet |
| Elena Vargas | Central kitchen production and quality control | Sonnet |
| Tom Becker | Food safety and Utah compliance | Haiku |
| Ada Lin | Meta agent: builds agents (Claude Code only) | Opus |

Why each brain and personality: [docs/agent-brains.md](docs/agent-brains.md). Shared skills: [docs/skills-map.md](docs/skills-map.md).

## What's in the repo
| Path | What |
|---|---|
| `docs/` | Research (costs, menu engineering, reviews, scheduling, Utah food safety), roster, brains, prompts, architecture |
| `.claude/agents/` | 11 Claude Code subagents |
| `.claude/skills/` | 11 shared skills |
| `knowledge/<agent>/` | Each agent's knowledge folder (notes with sources); `knowledge/shared/` has the Canyon Grill fact sheet |
| `scripts/team_spec.py`, `scripts/generate_team.py` | Single source of truth for the team, and the generator |
| `site/` | The web app (plain HTML, CSS, JS) |
| `scripts/build.mjs` | Netlify build: reads the agents and knowledge, writes `dist/` and the function's team file |
| `lib/advisors.mjs` | The only code that calls an AI model: Claude API or a local Ollama model (key stays on the server) |
| `netlify/functions/chat.mjs` | The website's function (demo team), a thin wrapper around `lib/advisors.mjs` |
| `scripts/local.mjs`, `start-local.bat` | The laptop version for real clients (see below) |
| `clients/` | One folder per real client; ignored by git, so client files never leave the laptop |
| `scripts/test.mjs`, `scripts/test-local.mjs` | Tests with a fake Claude API and a fake Ollama |

## Deploy on Netlify
1. **app.netlify.com** → **Add new project** → **Import an existing project** → **GitHub** → pick **restaurant-advisors**.
2. Leave the build settings as they are (`netlify.toml` sets `npm run build`, `dist`, `netlify/functions`).
3. Under **Environment variables** → **Add key/value pairs**:
   - `ANTHROPIC_API_KEY` = your key from platform.claude.com (tick **Contains secret values**)
   - `APP_PASSWORD` = a password you choose (recommended, so strangers can't spend your credit)
4. Click **Deploy**. Every push to `main` redeploys.

Already deployed and forgot a variable? **Project configuration → Environment variables**, add it, then **Deploys → Trigger deploy → Deploy site**.

## Use it in Claude Code
- One expert: `@agent-menu-engineer Which items are Puzzles?`
- Whole team: `@agent-orchestrator Fridays are our weakest day. Give me a 4-week plan.`
- More prompts: [docs/how-to-talk-to-your-experts.md](docs/how-to-talk-to-your-experts.md)

## Run on your laptop (real clients)
Client work runs on the laptop, not the website: double-click `start-local.bat`, or `npm run local -- llaneros`.
Claude API or a free local model (Ollama), your choice in `.env`. Setup: [docs/07-run-on-your-laptop.md](docs/07-run-on-your-laptop.md).

## Build and test
```
npm run build
npm test
```

## Limits
Demo restaurant and data; plate costs are assumptions. AI answers can be wrong. Food safety answers are not legal advice.
