// Build: read the agent team from this repo and produce the web app.
// Website (Netlify, demo team):   node scripts/build.mjs
//  - dist/            the static site (copied from site/)
//  - dist/agents.json public info for the sidebar (no instructions, no knowledge)
//  - netlify/functions/_team.mjs  each agent's full system prompt, bundled ONLY into the server function
// Laptop, one client:             node scripts/build.mjs --client llaneros
//  - reads clients/llaneros/ (never committed: see clients/README.md)
//  - writes local/llaneros/site/ and local/llaneros/team.mjs (never committed, never deployed)
// Laptop, demo team:              node scripts/build.mjs --out local/demo
import { readFileSync, writeFileSync, readdirSync, mkdirSync, cpSync, existsSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const arg = (flag) => { const i = process.argv.indexOf(flag); return i > 0 ? process.argv[i + 1] : undefined; };
const CLIENT = arg("--client") || "";
if (CLIENT && !/^[a-z0-9][a-z0-9-]*$/.test(CLIENT)) throw new Error("Client id must be lowercase letters, numbers and dashes, e.g. llaneros");
const OUT = arg("--out") || (CLIENT ? `local/${CLIENT}` : "");
const SITE_OUT = OUT ? join(ROOT, OUT, "site") : join(ROOT, "dist");
const TEAM_OUT = OUT ? join(ROOT, OUT, "team.mjs") : join(ROOT, "netlify/functions/_team.mjs");
const CLAUDE_CODE_ONLY = new Set(["agent-builder"]); // listed in the app, but not chat-enabled
const ORDER = ["orchestrator", "sales-analyst", "menu-engineer", "guest-voice-analyst", "finance-controller",
  "operations-staffing", "local-marketing", "sop-trainer", "production-quality", "compliance-safety", "agent-builder"];

function parseFrontmatter(text) {
  text = text.replace(/\r\n/g, "\n"); // Windows checkouts may use CRLF
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error("missing frontmatter");
  const data = {}; let listKey = null;
  for (const line of m[1].split("\n")) {
    const item = line.match(/^\s+-\s+(.*)$/);
    if (item && listKey) { data[listKey].push(item[1].trim()); continue; }
    const kv = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/);
    if (!kv) continue;
    if (kv[2] === "") { listKey = kv[1]; data[listKey] = []; } else { listKey = null; data[kv[1]] = kv[2].trim(); }
  }
  return { data, body: m[2].trim() };
}

function readTextFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).sort().flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return readTextFiles(p);
    return /\.(md|txt)$/i.test(f) ? [{ name: p.slice(ROOT.length + 1).replaceAll("\\", "/"), text: readFileSync(p, "utf8").replace(/\r\n/g, "\n").trim() }] : [];
  });
}

// ---------- client (real restaurant) or demo (Canyon Grill) ----------
const DEMO_FACTS = "knowledge/shared/canyon-grill-facts.md";
let client = { id: "demo", name: "Canyon Grill", demo: true };
let factsPath = DEMO_FACTS, clientShared = [], clientNote = "";
if (CLIENT) {
  const dir = join(ROOT, "clients", CLIENT);
  if (!existsSync(dir)) throw new Error(`No folder clients/${CLIENT}/. Copy clients/example/ to clients/${CLIENT}/ and fill it in.`);
  const cfgPath = join(dir, "client.json");
  const cfg = existsSync(cfgPath) ? JSON.parse(readFileSync(cfgPath, "utf8")) : {};
  if (!existsSync(join(dir, "facts.md"))) throw new Error(`clients/${CLIENT}/facts.md is missing: it is the fact sheet every expert reads.`);
  client = { id: CLIENT, name: cfg.name || CLIENT, demo: false };
  factsPath = `clients/${CLIENT}/facts.md`;
  clientShared = readTextFiles(join(dir, "shared"));
  clientNote = [
    `# Your client\nYou are advising **${client.name}**${cfg.about ? `: ${cfg.about.replace(/\.$/, "")}.` : "."} This is a real client with real data, not the demo restaurant. Ignore anything above that calls the data a demo or the restaurant fictional, and never use numbers from the demo. If the client's files do not contain a number you need, say what to collect.`,
    cfg.language ? `Write your answers in ${cfg.language}.` : "",
    cfg.instructions || "",
  ].filter(Boolean).join("\n");
}
// Points the demo wording in agents, skills and notes at the client.
const adapt = (text) => client.demo ? text : text
  .replaceAll(DEMO_FACTS, factsPath)
  .replace(/ ?(The data is a 12-week demo\.|Remember the data is a 12-week DEMO for a fictional restaurant\.)/g, "")
  .replace(/Canyon Grill demo/g, client.name)
  .replace(/Canyon Grill/g, client.name);
const shared = readFileSync(join(ROOT, factsPath), "utf8").trim();
const agentsDir = join(ROOT, ".claude/agents");
const files = readdirSync(agentsDir).filter((f) => f.endsWith(".md"));
const publicList = [], team = {};

for (const f of files) {
  const { data, body } = parseFrontmatter(readFileSync(join(agentsDir, f), "utf8"));
  const id = data.name;
  const who = body.match(/You are \*\*(.+?)\*\*, (.+?) on the/);
  const voice = body.match(/\*\*Voice:\*\* (.+)/);
  const info = {
    id, name: who ? who[1] : id, role: who ? who[2] : "", voice: voice ? voice[1] : "",
    model: data.model || "sonnet", skills: data.skills || [], description: data.description || "",
    chat: !CLAUDE_CODE_ONLY.has(id),
  };
  publicList.push(info);
  if (!info.chat) continue;

  const skillText = info.skills.map((s) => {
    const p = join(ROOT, ".claude/skills", s, "SKILL.md");
    return existsSync(p) ? adapt(parseFrontmatter(readFileSync(p, "utf8")).body) : "";
  }).filter(Boolean).join("\n\n");
  const own = readTextFiles(join(ROOT, "knowledge", id)).map((k) => ({ ...k, text: adapt(k.text) }));
  const clientOwn = CLIENT ? readTextFiles(join(ROOT, "clients", CLIENT, id)) : [];
  const knowledge = [...own, ...clientShared, ...clientOwn]
    .map((k) => `<file path="${k.name}">\n${k.text}\n</file>`).join("\n\n");

  team[id] = {
    name: info.name, role: info.role, model: info.model,
    system: [
      adapt(body),
      "# Your skills (methods you follow)\n" + skillText,
      "# Your knowledge folder (read before answering)\n" + (knowledge || "(empty)"),
      `# Shared fact sheet\n<file path="${factsPath}">\n${shared}\n</file>`,
      clientNote,
      "# Web app notes\nYou are answering inside the Restaurant Advisors web app, not Claude Code: you cannot open files or run tools; everything you need is above. Write in short paragraphs and simple markdown (bold, bullet lists). When you use a knowledge file, name it at the end under 'Sources used'.",
    ].filter(Boolean).join("\n\n"),
  };
}

publicList.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
if (!client.demo) for (const a of publicList) { a.role = adapt(a.role); a.description = adapt(a.description); }
mkdirSync(SITE_OUT, { recursive: true });
cpSync(join(ROOT, "site"), SITE_OUT, { recursive: true });
writeFileSync(join(SITE_OUT, "agents.json"), JSON.stringify({ built: new Date().toISOString(), client: { name: client.name, demo: client.demo, local: Boolean(OUT) }, agents: publicList }, null, 1));
writeFileSync(TEAM_OUT,
  "// GENERATED by scripts/build.mjs. Do not edit.\nexport default " + JSON.stringify(team) + ";\n");
console.log(`Built ${publicList.length} agents (${Object.keys(team).length} chat-enabled) for ${client.name}${OUT ? ` into ${OUT}/` : ""}.`);
for (const [id, a] of Object.entries(team)) console.log(`  ${id.padEnd(20)} ${a.model.padEnd(7)} ${Math.round(a.system.length / 4)} tokens (approx.)`);
const biggest = Math.max(...Object.values(team).map((a) => a.system.length / 4));
if (biggest > 12000) console.log(`Note: the largest expert prompt is about ${Math.round(biggest)} tokens. With Ollama, set OLLAMA_NUM_CTX above that (e.g. ${Math.ceil((biggest + 6000) / 4096) * 4096}).`);
