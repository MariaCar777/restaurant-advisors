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

async function callClaude({ agent, messages, extraSystem = "", maxTokens = 900 }) {
  const a = team[agent];
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: MODELS[a.model] || MODELS.sonnet,
      max_tokens: maxTokens,
      system: a.system + (extraSystem ? "\n\n" + extraSystem : ""),
      messages,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || `Claude API error ${res.status}`;
    const err = new Error(msg); err.status = res.status; throw err;
  }
  return (data.content || []).filter((c) => c.type === "text").map((c) => c.text).join("\n").trim();
}

const clean = (s) => String(s ?? "").slice(0, MAX_CHARS);
const experts = () => Object.keys(team).filter((id) => id !== "orchestrator");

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
      const text = await callClaude({ agent: body.agent, messages });
      return json({ text });
    }

    if (body.mode === "route") {
      const question = clean(body.question);
      if (!question) return json({ error: "Ask a question first." }, 400);
      const roster = experts().map((id) => `- ${id}: ${team[id].name}, ${team[id].role}`).join("\n");
      const text = await callClaude({
        agent: "orchestrator", maxTokens: 500,
        extraSystem: `# Routing step\nPick 2 to 4 experts from this list for the owner's question:\n${roster}\nReply with JSON only, no other text: {"why": "<one sentence>", "experts": [{"id": "<id>", "subquestion": "<focused question for that expert>"}]}`,
        messages: [{ role: "user", content: question }],
      });
      let plan = null;
      try { plan = JSON.parse(text.match(/\{[\s\S]*\}/)[0]); } catch { /* fall back below */ }
      let picked = (plan?.experts || []).filter((e) => team[e.id] && e.id !== "orchestrator").slice(0, 4);
      if (picked.length < 2) {
        picked = [{ id: "sales-analyst", subquestion: question }, { id: "operations-staffing", subquestion: question }];
      }
      return json({ why: plan?.why || "I'm bringing in the experts closest to this question.", experts: picked });
    }

    if (body.mode === "combine") {
      const question = clean(body.question);
      const answers = (Array.isArray(body.answers) ? body.answers : []).slice(0, 4)
        .filter((a) => team[a.id]).map((a) => `## ${team[a.id].name} (${a.id})\n${String(a.text || "").slice(0, 4000)}`).join("\n\n");
      if (!question || !answers) return json({ error: "Nothing to combine." }, 400);
      const text = await callClaude({
        agent: "orchestrator", maxTokens: 1200,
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
