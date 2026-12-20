// Runs the advisory app on this computer only (http://localhost:8787). No Netlify, no password:
// it listens on 127.0.0.1, so nothing else on the network can reach it.
//   npm run local                 demo team (Canyon Grill)
//   npm run local -- llaneros     one client, from clients/llaneros/
// Settings come from the .env file next to package.json (see .env.example).
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync, readdirSync } from "node:fs";
import { join, dirname, extname, normalize, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync, spawn } from "node:child_process";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

// Tiny .env reader (KEY=value lines; # comments). Values already set in the environment win.
const envFile = join(ROOT, ".env");
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m && !line.trim().startsWith("#") && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
  }
}

// Update the app and the experts from GitHub before starting (only a safe fast-forward;
// skipped when offline, when git is missing or with --no-update / NO_UPDATE=1). clients/ and .env are git-ignored.
if (existsSync(join(ROOT, ".git")) && !process.argv.includes("--no-update") && !process.env.NO_UPDATE) {
  try {
    execFileSync("git", ["pull", "--ff-only", "--quiet"], { cwd: ROOT, stdio: "pipe", timeout: 30000 });
    console.log("Up to date.");
  } catch { console.log("Could not update right now; opening the version already on this laptop."); }
}

// Which client: command line, then CLIENT in .env, then the only client folder there is.
const listClients = () => existsSync(join(ROOT, "clients"))
  ? readdirSync(join(ROOT, "clients")).filter((d) => d !== "example" && statSync(join(ROOT, "clients", d)).isDirectory()) : [];
let client = (process.argv.slice(2).find((a) => !a.startsWith("--")) || process.env.CLIENT || "").trim().toLowerCase();
if (!client && listClients().length === 1) client = listClients()[0];
if (client && !existsSync(join(ROOT, "clients", client))) {
  console.log(`No folder clients/${client}/ yet: opening the demo team instead.`); client = "";
}
const out = client ? `local/${client}` : "local/demo";
const port = Number(process.env.PORT) || 8787;
delete process.env.APP_PASSWORD; // only this computer can reach the app

// Rebuild every start, so new files in the client folder are always used.
try {
  execFileSync(process.execPath, [join(ROOT, "scripts/build.mjs"), ...(client ? ["--client", client] : []), "--out", out], { stdio: "inherit" });
} catch { console.error("\nThe build failed (see the message above)."); process.exit(1); }

const { createHandler } = await import(pathToFileURL(join(ROOT, "lib/advisors.mjs")).href);
const team = (await import(pathToFileURL(join(ROOT, out, "team.mjs")).href + `?t=${Date.now()}`)).default;
const handler = createHandler(team);
const SITE = join(ROOT, out, "site");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon" };

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${port}`);
    if (url.pathname === "/api/chat") {
      const chunks = []; for await (const c of req) chunks.push(c);
      const r = await handler(new Request(url, { method: req.method, headers: { "content-type": "application/json" }, body: req.method === "POST" ? Buffer.concat(chunks) : undefined }));
      res.writeHead(r.status, { "content-type": "application/json" }); res.end(await r.text()); return;
    }
    let file = normalize(join(SITE, decodeURIComponent(url.pathname)));
    if (!file.startsWith(SITE + sep) && file !== SITE) { res.writeHead(403); res.end(); return; }
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!existsSync(file)) { res.writeHead(404); res.end("Not found"); return; }
    res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream", "cache-control": "no-store" });
    res.end(readFileSync(file));
  } catch (e) {
    res.writeHead(500, { "content-type": "application/json" }); res.end(JSON.stringify({ error: e.message }));
  }
});
server.requestTimeout = 0; // a local model can take minutes

server.listen(port, "127.0.0.1", () => {
  const url = `http://localhost:${port}`;
  const ai = (process.env.AI_PROVIDER || "anthropic").toLowerCase() === "ollama"
    ? `Ollama model "${process.env.OLLAMA_MODEL || "(set OLLAMA_MODEL in .env)"}" on this computer: nothing leaves the laptop`
    : "Claude API: questions and the client's notes go to Anthropic, files stay on this laptop";
  console.log(`\nRestaurant Advisors is running at ${url}\nAI: ${ai}\nClose this window (or press Ctrl+C) to stop.\n`);
  if (process.env.NO_OPEN) return;
  const [cmd, args] = process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : process.platform === "darwin" ? ["open", [url]] : ["xdg-open", [url]];
  spawn(cmd, args, { stdio: "ignore", detached: true }).on("error", () => {}).unref();
});
server.on("error", (e) => {
  console.error(e.code === "EADDRINUSE" ? `Port ${port} is busy: the app may already be open at http://localhost:${port}, or set PORT=8788 in .env.` : e.message);
  process.exit(1);
});
