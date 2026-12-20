# Run the advisors on your laptop (client work)

The website on Netlify stays the public demo (Canyon Grill). Real client work runs on your laptop:
the client's files live in `clients/<client>/`, which git ignores, so they never reach GitHub or the website.

## One-time setup (Windows)
1. Install **Node.js LTS** from https://nodejs.org (accept the defaults).
2. Get this repo onto the laptop: GitHub Desktop → Clone `restaurant-advisors`, or Code → Download ZIP and unzip.
3. In the repo folder, copy `.env.example` to `.env` and open it in Notepad.
4. Pick how the experts think (the next two sections). You can switch later by editing `.env`.
5. Make the client folder: copy `clients/example` to `clients/llaneros` and fill it in (see `clients/README.md`).
6. In `.env`, set `CLIENT=llaneros` (with only one client folder you can leave it empty).
7. Double-click `make-desktop-icon.bat` once. A **Restaurant Advisors** icon appears on your desktop.

Every day: double-click the **Restaurant Advisors** desktop icon (or `start-local.bat`). A black window opens and your browser opens the app at
http://localhost:8787. Close the black window to stop. Only your laptop can open that address.

## Option 1: Claude API (best answers, pay per use)
- In `.env`: `AI_PROVIDER=anthropic` and `ANTHROPIC_API_KEY=` your key from https://platform.claude.com.
- Add a small amount of credit and set a monthly spend limit in the Claude Console.
- What leaves the laptop: each question plus that expert's files, sent to Anthropic to get the answer.
  The files are stored only on the laptop.

## Option 2: Ollama (free, nothing leaves the laptop)
1. Install Ollama from https://ollama.com and open it once.
2. In a terminal, download a model that fits your RAM, for example `ollama pull <model>`
   (16 GB RAM: a ~12B model; 32 GB: a ~26-31B model). Check the current names on ollama.com.
3. In `.env`: `AI_PROVIDER=ollama` and `OLLAMA_MODEL=` the exact name from `ollama list`.
- Expect slower answers (a whole-team question can take minutes without a graphics card) and weaker
  plans than Claude. Check important outputs (SOPs, manuals in Spanish) before sending them to the client.
- One model answers for every expert; the "brain" labels in the sidebar apply to the Claude API only.

## Without the .bat file
```
npm run local -- llaneros     # one client
npm run local                 # demo team
```

## Notes
- If the folder was downloaded with git, the app updates itself and the experts and the experts from GitHub each time it opens (only when the update is safe; otherwise it opens the copy you have). Client folders are never touched.
- The app rebuilds every time it starts, so new files in the client folder are used right away.
- Files must be `.md` or `.txt`. Every file goes into every answer from that expert, so keep them focused.
- Back up `clients/` yourself: it is not on GitHub.
