// The only code that talks to the Claude API. Runs on Netlify's servers, so the key never reaches the browser.
// Modes:
//   ask      -> one expert answers a conversation
//   route    -> Rosa (orchestrator) picks 2-4 experts and writes each a sub-question
//   combine  -> Rosa combines the experts' answers into one plan
import team from "./_team.mjs";

const MODELS = { opus: "claude-opus-5-5", sonnet: "claude-sonnet-5-5", haiku: "claude-haiku-5-5" };
const MAX_CHARS = 2000;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });

async function callClaude({ agent, messages, extraSystem = "", maxTokens = 4000, tools, toolChoice, model }) {
  const a = team[agent];
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: model || MODELS[a.model] || MODELS.sonnet,
      max_tokens: maxTokens,
      system: a.system + (extraSystem ? "\n\n" + extraSystem : ""),
      messages,
      ...(tools ? { tools, tool_choice: toolChoice } : {}),
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || `Claude API error ${res.status}`;
    const err = new Error(msg); err.status = res.status; throw err;
  }
  const content = data.content || [];
  let text = content.filter((c) => c.type === "text").map((c) => c.text).join("\n").trim();
  if (data.stop_reason === "max_tokens") text += "\n\n*(Answer cut short: ask a follow-up to get the rest.)*";
  return { text, toolInput: content.find((c) => c.type === "tool_use")?.input, empty: !visible(text), model: model || MODELS[a.model] };
}

// True when an answer has real words (not just "**" or the cut-short note).
const visible = (t) => String(t).replace(/\*\(Answer cut short[^)]*\)\*/, "").replace(/[\s*#_\->|]/g, "").length > 3;

// Ask an expert; if the answer comes back empty (e.g. the model spent its budget
// before writing), ask once more on Sonnet so the owner never sees a blank answer.
async function askExpert(agent, messages) {
  const first = await callClaude({ agent, messages });
  if (!first.empty || first.model === MODELS.sonnet) return first.text;
  console.log(`empty answer from ${agent} on ${first.model}; retrying on sonnet`);
  const second = await callClaude({ agent, messages, model: MODELS.sonnet });
  return second.text;
}

const clean = (s) => String(s ?? "").slice(0, MAX_CHARS);
const experts = () => Object.keys(team).filter((id) => id !== "orchestrator");

function parseJson(text) {
  try { return JSON.parse(String(text).match(/\{[\s\S]*\}/)[0]); } catch { return null; }
}

// Accepts an exact id, a first or full name ("Ben", "Priya Nair") or an id with extra text.
function resolveExpert(raw) {
  const v = String(raw || "").trim().toLowerCase();
  if (!v) return null;
  for (const id of experts()) {
    const name = team[id].name.toLowerCase();
    if (v === id || v === name || v === name.split(" ")[0] || v.includes(id) || v.startsWith(name.split(" ")[0] + " ")) return id;
  }
  return null;
}

// Last resort: pick experts from words in the question.
const KEYWORDS = [
  [/\bsop|procedure|checklist|training|train\b/i, "sop-trainer"],
  [/review|rating|complain|guest|sentiment|yelp|google/i, "guest-voice-analyst"],
  [/repl(y|ies)|respond|promot|marketing|social|traffic/i, "local-marketing"],
  [/menu|item|dish|price|pricing|special/i, "menu-engineer"],
  [/cost|margin|profit|money|budget|prime|worth/i, "finance-controller"],
  [/staff|schedul|shift|wait|server|labor|hire|hiring/i, "operations-staffing"],
  [/permit|food safety|health|handler|inspection|law|legal/i, "compliance-safety"],
  [/sales|revenue|trend|weekday|friday|slow day|weakest/i, "sales-analyst"],
];
function keywordRoute(question) {
  const ids = [];
  for (const [re, id] of KEYWORDS) if (re.test(question) && !ids.includes(id)) ids.push(id);
  for (const id of ["sales-analyst", "operations-staffing"]) if (ids.length < 2 && !ids.includes(id)) ids.push(id);
  return ids.slice(0, 4);
}

export async function handler(req) {
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);
  if (!process.env.ANTHROPIC_API_KEY) {
    return json({ error: "This app has no Claude API key yet. The owner needs to add ANTHROPIC_API_KEY in Netlify (Project configuration → Environment variables) and redeploy." }, 503);
  }
  let body;
  try { body = await req.json(); } catch { return json({ error: "Bad request." }, 400); }

  const password = process.env.APP_PASSWORD;
  if (password && body.password !== password) return json({ error: "This app needs a password.", needPassword: true }, 401);

  try {
    if (body.mode === "ask") {
      if (!team[body.agent]) return json({ error: "Unknown expert." }, 400);
      const messages = (Array.isArray(body.messages) ? body.messages : [])
        .slice(-8)
        .filter((m) => (m.role === "user" || m.role === "assistant") && m.content)
        .map((m) => ({ role: m.role, content: clean(m.content) }));
      if (!messages.length || messages[messages.length - 1].role !== "user") return json({ error: "Ask a question first." }, 400);
      const text = await askExpert(body.agent, messages);
      return json({ text });
    }

    if (body.mode === "route") {
      const question = clean(body.question);
      if (!question) return json({ error: "Ask a question first." }, 400);
      const ids = experts();
      const roster = ids.map((id) => `- ${id}: ${team[id].name}, ${team[id].role}`).join("\n");
      const routing = `# Routing step\nPick the 2 to 4 experts from this list whose jobs match the owner's question, and write each a focused sub-question. If the owner asks for an SOP include sop-trainer; for a review reply include guest-voice-analyst or local-marketing; for money include finance-controller.\n${roster}`;
      const tool = {
        name: "pick_experts",
        description: "Choose which experts answer the owner's question. Always call this tool.",
        input_schema: {
          type: "object",
          properties: {
            why: { type: "string", description: "One sentence: why these experts." },
            experts: {
              type: "array", minItems: 2, maxItems: 4,
              items: {
                type: "object",
                properties: { id: { type: "string", enum: ids }, subquestion: { type: "string" } },
                required: ["id", "subquestion"],
              },
            },
          },
          required: ["why", "experts"],
        },
      };
      let plan = null;
      try {
        // Offer the tool (not forced: some models refuse a forced tool_choice).
        const r = await callClaude({
          agent: "orchestrator", maxTokens: 800, extraSystem: routing + "\nAnswer by calling the pick_experts tool.",
          messages: [{ role: "user", content: question }], tools: [tool], toolChoice: { type: "auto" },
        });
        plan = r.toolInput || parseJson(r.text);
      } catch (e) {
        console.log("route with tool failed:", e.message);
      }
      if (!plan) {
        try {
          const r = await callClaude({
            agent: "orchestrator", maxTokens: 800,
            extraSystem: routing + '\nReply with JSON only, no other text: {"why": "<one sentence>", "experts": [{"id": "<id>", "subquestion": "<question>"}]}',
            messages: [{ role: "user", content: question }],
          });
          plan = parseJson(r.text);
        } catch (e) { console.log("route as text failed:", e.message); }
      }
      const seen = new Set();
      let picked = (plan?.experts || [])
        .map((e) => ({ subquestion: String(e.subquestion || question), id: resolveExpert(e.id) }))
        .filter((e) => e.id && !seen.has(e.id) && seen.add(e.id))
        .slice(0, 4);
      if (picked.length < 2) {
        console.log("route fallback", JSON.stringify(plan).slice(0, 300));
        plan = { why: "I'm bringing in the experts whose areas match your question." };
        picked = keywordRoute(question).map((id) => ({ id, subquestion: question }));
      }
      return json({ why: plan?.why || "I'm bringing in the experts closest to this question.", experts: picked });
    }

    if (body.mode === "combine") {
      const question = clean(body.question);
      const answers = (Array.isArray(body.answers) ? body.answers : []).slice(0, 4)
        .filter((a) => team[a.id]).map((a) => `## ${team[a.id].name} (${a.id})\n${String(a.text || "").slice(0, 6000)}`).join("\n\n");
      if (!question || !answers) return json({ error: "Nothing to combine." }, 400);
      const { text } = await callClaude({
        agent: "orchestrator", maxTokens: 2200,
        extraSystem: "# Combining step\nUse your combine-expert-answers skill. Credit experts by first name.",
        messages: [{ role: "user", content: `Owner's question: ${question}\n\nYour experts answered:\n\n${answers}\n\nCombine this into one plan for the owner.` }],
      });
      return json({ text });
    }

    return json({ error: "Unknown mode." }, 400);
  } catch (err) {
    const status = err.status === 401 ? 502 : err.status === 429 ? 429 : 502;
    const hint = err.status === 401 ? "The Claude API key in Netlify is not valid." :
      err.status === 429 ? "Too many requests right now; wait a moment and try again." :
      /credit|billing/i.test(err.message) ? "The Claude API account is out of credit." : err.message;
    return json({ error: hint }, status);
  }
}

export default handler;
export const config = { path: "/api/chat" };
