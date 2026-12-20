# Client folders (stay on this laptop)

Each real client gets one folder here, for example `clients/llaneros/`. Everything in `clients/`
except this README and `example/` is ignored by git, so client files are never pushed to GitHub and
never reach the website. Keep a backup somewhere you control (an encrypted drive, for example).

## Make a new client
1. Copy `clients/example/` to `clients/<client-id>/` (lowercase, no spaces: `llaneros`).
2. Edit `client.json` (name, one-line description, answer language).
3. Fill in `facts.md`: the fact sheet every expert reads first. Only numbers you have checked.
4. Put documents every expert should know in `shared/` (recipes, SOPs, org chart, menu, prices).
5. Put documents only one expert needs in a folder named after that expert's id
   (`sop-trainer/`, `menu-engineer/`, `finance-controller/`, `operations-staffing/`, `compliance-safety/`,
   `sales-analyst/`, `guest-voice-analyst/`, `local-marketing/`, `orchestrator/`).
6. Start the app: double-click the desktop icon or `start-local.bat` (choose the client with `CLIENT=` in `.env`), or run `npm run local -- <client-id>`.

Files must be text: `.md` or `.txt`. For a Word or PDF file, save or export it as text first.
Every file is sent with every question an expert gets, so keep files focused: a 40-page manual makes
every answer slower and, on the Claude API, more expensive.

## What leaves the laptop
- `AI_PROVIDER=anthropic`: the question and that expert's files are sent to the Claude API to get an answer.
  The files themselves are stored only here.
- `AI_PROVIDER=ollama`: nothing leaves the laptop.
