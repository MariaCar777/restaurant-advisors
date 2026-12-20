// Tests the laptop version: client builds and the Ollama provider (fake Ollama, no model needed). Run: npm test
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync, rmSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
let passed = 0; const ok = (name) => { passed++; console.log("  ok -", name); };
const id = "zz-test-client", dir = join(ROOT, "clients", id), out = join(ROOT, "local", id);
rmSync(dir, { recursive: true, force: true }); rmSync(out, { recursive: true, force: true });
mkdirSync(join(dir, "shared"), { recursive: true }); mkdirSync(join(dir, "sop-trainer"), { recursive: true });
writeFileSync(join(dir, "client.json"), JSON.stringify({ name: "Taqueria Prueba", about: "one restaurant in Magna, Utah", language: "Spanish" }));
writeFileSync(join(dir, "facts.md"), "# Taqueria Prueba facts\n- Cooks per shift: 3 (TEST-FACT-123)");
writeFileSync(join(dir, "shared", "recipes.md"), "Arepa recipe: SHARED-RECIPE-456");
writeFileSync(join(dir, "sop-trainer", "training.md"), "Training note: SOP-ONLY-789");

try {
  execFileSync(process.execPath, [join(ROOT, "scripts/build.mjs"), "--client", id], { stdio: "pipe" });
  const team = (await import(pathToFileURL(join(out, "team.mjs")).href)).default;
  const sop = team["sop-trainer"].system, sales = team["sales-analyst"].system;
  assert.match(sales, /TEST-FACT-123/); assert.match(sales, /SHARED-RECIPE-456/); assert.doesNotMatch(sales, /SOP-ONLY-789/);
  assert.match(sop, /SOP-ONLY-789/); assert.match(team["production-quality"].system, /TEST-FACT-123/); assert.match(sop, /Five Whys/); ok("client build: fact sheet + shared files for all, expert folder only for that expert");
  assert.doesNotMatch(sales, /Canyon Grill|\$2,834|canyon-grill-facts/); ok("client build: no Canyon Grill name, numbers or fact sheet");
  assert.match(sales, /advising \*\*Taqueria Prueba\*\*/); assert.match(sales, /Write your answers in Spanish/); ok("client build: client note and answer language");
  const pub = JSON.parse(readFileSync(join(out, "site", "agents.json"), "utf8"));
  assert.deepEqual(pub.client, { name: "Taqueria Prueba", demo: false, local: true });
  assert.doesNotMatch(JSON.stringify(pub), /TEST-FACT|SHARED-RECIPE|SOP-ONLY/); ok("client build: public agents.json has no client files");
  const site = readFileSync(join(ROOT, "netlify/functions/_team.mjs"), "utf8");
  assert.doesNotMatch(site, /Taqueria Prueba|TEST-FACT/); ok("client build never touches the website's team file");

  // Ollama provider with a fake streaming server
  process.env.AI_PROVIDER = "ollama"; delete process.env.ANTHROPIC_API_KEY;
  const { createHandler } = await import(pathToFileURL(join(ROOT, "lib/advisors.mjs")).href);
  const handler = createHandler(team);
  const post = async (body) => { const r = await handler(new Request("http://x/api/chat", { method: "POST", body: JSON.stringify(body) })); return { status: r.status, data: await r.json() }; };
  let calls = [], lines = () => [{ message: { content: "Hola, " } }, { message: { content: "<think>hmm</think>respuesta." } }, { done: true, done_reason: "stop" }];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) });
    const text = lines(JSON.parse(init.body)).map((l) => JSON.stringify(l)).join("\n") + "\n";
    return new Response(new Blob([text]).stream(), { status: 200 });
  };
  delete process.env.OLLAMA_MODEL;
  let r = await post({ mode: "ask", agent: "sop-trainer", messages: [{ role: "user", content: "SOP" }] });
  assert.equal(r.status, 503); assert.match(r.data.error, /OLLAMA_MODEL/); ok("ollama: missing model name -> clear message, no API key needed");
  process.env.OLLAMA_MODEL = "test-model";
  r = await post({ mode: "ask", agent: "sop-trainer", messages: [{ role: "user", content: "SOP" }] });
  assert.equal(r.status, 200); assert.equal(r.data.text, "Hola, respuesta.");
  const c = calls.at(-1);
  assert.equal(c.url, "http://127.0.0.1:11434/api/chat"); assert.equal(c.body.model, "test-model");
  assert.equal(c.body.messages[0].role, "system"); assert.match(c.body.messages[0].content, /SOP-ONLY-789/);
  assert.equal(c.body.options.num_ctx, 16384); ok("ollama: streams the answer, strips thinking, sends the expert prompt with a big context window");
  lines = () => [{ message: { content: "Largo" } }, { done: true, done_reason: "length" }];
  r = await post({ mode: "ask", agent: "sop-trainer", messages: [{ role: "user", content: "SOP" }] });
  assert.match(r.data.text, /cut short/); ok("ollama: length limit says so");
  lines = () => [{ message: { content: '{"why":"x","experts":[{"id":"sop-trainer","subquestion":"a"},{"id":"menu-engineer","subquestion":"b"}]}' } }, { done: true }];
  calls = [];
  r = await post({ mode: "route", question: "Estandarizar recetas" });
  assert.deepEqual(r.data.experts.map((e) => e.id), ["sop-trainer", "menu-engineer"]);
  assert.equal(calls.length, 1); assert.equal(calls[0].body.format, "json"); ok("ollama: routing goes straight to JSON mode");
  globalThis.fetch = async () => { throw new TypeError("fetch failed"); };
  r = await post({ mode: "ask", agent: "sop-trainer", messages: [{ role: "user", content: "SOP" }] });
  assert.equal(r.status, 503); assert.match(r.data.error, /Ollama is not running/); ok("ollama not running -> clear message");
} finally {
  rmSync(dir, { recursive: true, force: true }); rmSync(out, { recursive: true, force: true });
}
console.log(`\n${passed} local tests passed`);
