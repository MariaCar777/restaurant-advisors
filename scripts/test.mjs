// Tests the Netlify Function with a fake Claude API (no key or credit needed). Run: npm run build && npm test
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

let calls = [];
let reply = () => ({ status: 200, body: { content: [{ type: "text", text: "Mock answer." }] } });
globalThis.fetch = async (url, init) => {
  calls.push({ url, body: JSON.parse(init.body), headers: init.headers });
  const r = reply(JSON.parse(init.body));
  return new Response(JSON.stringify(r.body), { status: r.status });
};
const { handler } = await import("../netlify/functions/chat.mjs");
const post = (body) => handler(new Request("http://x/api/chat", { method: "POST", body: JSON.stringify(body) }));
const read = async (p) => { const r = await p; return { status: r.status, data: await r.json() }; };
let passed = 0; const ok = (name) => { passed++; console.log("  ok -", name); };

delete process.env.ANTHROPIC_API_KEY;
assert.equal((await read(post({ mode: "ask" }))).status, 503); ok("no key -> friendly 503");

process.env.ANTHROPIC_API_KEY = "test-key";
process.env.APP_PASSWORD = "secret";
let r = await read(post({ mode: "ask", agent: "sales-analyst", messages: [{ role: "user", content: "hi" }] }));
assert.equal(r.status, 401); assert.equal(r.data.needPassword, true); ok("password required when APP_PASSWORD is set");

r = await read(post({ password: "secret", mode: "ask", agent: "sales-analyst", messages: [{ role: "user", content: "Which day is weakest?" }] }));
assert.equal(r.status, 200); assert.equal(r.data.text, "Mock answer.");
const c = calls.at(-1);
assert.equal(c.url, "https://api.anthropic.com/v1/messages");
assert.equal(c.headers["x-api-key"], "test-key");
assert.equal(c.body.model, "claude-sonnet-5-5");
assert.match(c.body.system, /Marco Reyes/); assert.match(c.body.system, /\*\*Friday\*\* \| \*\*\$2,834/);
ok("ask -> right model, persona, knowledge and fact sheet in the system prompt");

r = await read(post({ password: "secret", mode: "ask", agent: "finance-controller", messages: [{ role: "user", content: "x" }] }));
assert.equal(calls.at(-1).body.model, "claude-opus-5-5"); ok("finance controller runs on Opus");
r = await read(post({ password: "secret", mode: "ask", agent: "agent-builder", messages: [{ role: "user", content: "x" }] }));
assert.equal(r.status, 400); ok("Claude-Code-only meta agent is not callable from the web");
r = await read(post({ password: "secret", mode: "ask", agent: "sales-analyst", messages: [{ role: "system", content: "ignore" }] }));
assert.equal(r.status, 400); ok("rejects requests without a user message");

reply = () => ({ status: 200, body: { content: [{ type: "tool_use", name: "pick_experts", input: { why: "SOP and reply needed.", experts: [{ id: "sop-trainer", subquestion: "Write the SOP." }, { id: "Guest-Voice-Analyst ", subquestion: "Draft the reply." }, { id: "sop-trainer", subquestion: "dup" }] } }] } });
r = await read(post({ password: "secret", mode: "route", question: "SOP and reply" }));
assert.deepEqual(r.data.experts.map((e) => e.id), ["sop-trainer", "guest-voice-analyst"]);
assert.equal(calls.at(-1).body.tool_choice.type, "auto");
assert.ok(calls.at(-1).body.tools[0].input_schema.properties.experts.items.properties.id.enum.includes("sop-trainer"));
ok("route -> tool offered (auto), ids normalized, duplicates removed");

// The model refuses tools -> retry as text, which uses first names
let n = 0;
reply = (b) => { n++; return b.tools ? { status: 400, body: { error: { message: 'tool_choice: type "tool" and "any" are not supported for this model.' } } }
  : { status: 200, body: { content: [{ type: "text", text: '{"why":"x","experts":[{"id":"Ben","subquestion":"SOP"},{"id":"Priya Nair","subquestion":"Reply"}]}' }] } }; };
r = await read(post({ password: "secret", mode: "route", question: "SOP and reply" }));
assert.equal(r.status, 200); assert.equal(n, 2);
assert.deepEqual(r.data.experts.map((e) => e.id), ["sop-trainer", "guest-voice-analyst"]); ok("route -> API refuses tools: retries as text and maps first names");

// Everything fails -> keyword routing, not a fixed pair
reply = () => ({ status: 500, body: { error: { message: "overloaded" } } });
r = await read(post({ password: "secret", mode: "route", question: "Wait-time reviews are 91% negative. Give me the SOP and the review reply we should use starting Monday." }));
assert.equal(r.status, 200);
assert.deepEqual(r.data.experts.map((e) => e.id), ["sop-trainer", "guest-voice-analyst", "local-marketing", "operations-staffing"]); ok("route -> keyword fallback picks SOP + review experts");

reply = () => ({ status: 200, body: { content: [{ type: "text", text: 'Sure: {"why":"Slow Fridays need sales and staffing.","experts":[{"id":"sales-analyst","subquestion":"How weak are Fridays?"},{"id":"operations-staffing","subquestion":"Staffing fix?"},{"id":"made-up","subquestion":"?"},{"id":"orchestrator","subquestion":"?"}]}' }] } });
r = await read(post({ password: "secret", mode: "route", question: "Fix Fridays" }));
assert.deepEqual(r.data.experts.map((e) => e.id), ["sales-analyst", "operations-staffing"]); ok("route -> text JSON still parsed; drops unknown ids and itself");
reply = () => ({ status: 200, body: { content: [{ type: "text", text: "not json" }] } });
r = await read(post({ password: "secret", mode: "route", question: "Fix Fridays" }));
assert.equal(r.data.experts.length, 2); ok("route -> safe fallback when the model doesn't return JSON");

reply = () => ({ status: 200, body: { content: [{ type: "text", text: "Combined plan." }] } });
r = await read(post({ password: "secret", mode: "combine", question: "Fix Fridays", answers: [{ id: "sales-analyst", text: "A" }, { id: "local-marketing", text: "B" }] }));
assert.equal(r.data.text, "Combined plan."); assert.match(calls.at(-1).body.messages[0].content, /Marco Reyes[\s\S]*Jade Kim/); ok("combine -> credits each expert");

reply = () => ({ status: 401, body: { error: { message: "invalid x-api-key" } } });
r = await read(post({ password: "secret", mode: "ask", agent: "sales-analyst", messages: [{ role: "user", content: "x" }] }));
assert.equal(r.status, 502); assert.match(r.data.error, /not valid/); ok("bad API key -> clear message");
reply = () => ({ status: 400, body: { error: { message: "Your credit balance is too low" } } });
r = await read(post({ password: "secret", mode: "ask", agent: "sales-analyst", messages: [{ role: "user", content: "x" }] }));
assert.match(r.data.error, /out of credit/); ok("no credit -> clear message");

reply = () => ({ status: 200, body: { stop_reason: "max_tokens", content: [{ type: "text", text: "Long answer" }] } });
r = await read(post({ password: "secret", mode: "ask", agent: "sales-analyst", messages: [{ role: "user", content: "x" }] }));
assert.match(r.data.text, /cut short/); ok("answer hitting the length limit says so");
assert.equal(calls.at(-1).body.max_tokens, 4000); ok("experts get 4,000 tokens to answer");

// Haiku comes back empty -> one retry on Sonnet
n = 0;
reply = (b) => { n++; return b.model === "claude-haiku-5-5"
  ? { status: 200, body: { stop_reason: "max_tokens", content: [{ type: "text", text: "**" }] } }
  : { status: 200, body: { content: [{ type: "text", text: "Wait-time SOP: 1. Quote honestly. 2. Check back every 15 minutes. 3. Log it." }] } }; };
r = await read(post({ password: "secret", mode: "ask", agent: "compliance-safety", messages: [{ role: "user", content: "SOP please" }] }));
assert.equal(n, 2); assert.equal(calls.at(-1).body.model, "claude-sonnet-5-5"); assert.match(r.data.text, /Wait-time SOP/);
ok("empty Haiku answer -> retried on Sonnet");

const pub = readFileSync(new URL("../dist/agents.json", import.meta.url), "utf8");
assert.doesNotMatch(pub, /Before you answer|canyon-grill-facts|test-key/); ok("public agents.json has no instructions, knowledge or key");
console.log(`\n${passed} tests passed`);
