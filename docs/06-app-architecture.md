# App architecture (Netlify)

- **Static site** (`site/`): the chat page. No framework, no build tools needed.
- **Build step** (`npm run build` = `node scripts/build.mjs`): reads `.claude/agents/*.md` and `knowledge/**` from this repo and writes
  - `dist/agents.json`: public info for the sidebar (name, role, personality, brain), and
  - `netlify/functions/_team.mjs`: each agent's instructions + knowledge, bundled into the server function only.
- **Netlify Function** (`netlify/functions/chat.mjs`, logic in `lib/advisors.mjs`): the only place that calls the Claude API. The key comes from the `ANTHROPIC_API_KEY` environment variable, so it never reaches the browser. An optional `APP_PASSWORD` stops strangers from spending the API credit.
- **Ask the whole team**: the browser makes three kinds of calls, each short enough for a Netlify Function: (1) Rosa (orchestrator) picks 2 to 4 experts and writes each a sub-question, (2) those experts answer in parallel, (3) Rosa combines their answers.
- Every push to `main` rebuilds the site, so new knowledge files are used right away.
- **Laptop version** (`scripts/local.mjs`): the same app and the same `lib/advisors.mjs`, served at localhost for one client from `clients/<client>/`, with the Claude API or a local Ollama model. See [07-run-on-your-laptop.md](07-run-on-your-laptop.md).
