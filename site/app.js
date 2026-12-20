// Restaurant Advisors: chat with one expert, or ask the whole team (Rosa routes, experts answer in parallel, Rosa combines).
const COLORS = ["#1F5F8B", "#2F7D5B", "#8A4FB0", "#B8420E", "#0E7C86", "#B0306A", "#8C6D1F", "#3D4441", "#5A4FCF"];
const SUGGESTIONS = {
  __team: [
    "Fridays are our weakest day and guests complain about waits on Fridays. What should we change, and how do we test it?",
    "Should we drop the Tuesday soup special and the veggie wrap? What would replace them?",
    "Wait-time reviews are 91% negative. Give me the SOP and the review reply we should use starting Monday.",
  ],
  "sales-analyst": ["Which weekday is weakest, and by how much?", "Is the restaurant growing? Show me the weekly trend."],
  "menu-engineer": ["Which items are Puzzles, and how do we sell more of them?", "Put our menu in the menu engineering matrix."],
  "guest-voice-analyst": ["What are guests complaining about most?", "Do the Friday reviews explain the slow Fridays?"],
  "finance-controller": ["What prime cost should we target, and what do you need from me to check it?", "Is it worth adding a server on Friday lunch?"],
  "operations-staffing": ["How should we staff Fridays to fix the wait times?", "Build me a weekday staffing plan."],
  "local-marketing": ["Give me 3 ideas to bring guests in on Fridays.", "Reply to: 'Waited 45 mins and nobody told us why.'"],
  "sop-trainer": ["Write an SOP for quoting wait times to guests.", "One-page pre-shift checklist for Friday lunch."],
  "compliance-safety": ["What do new servers need before their first shift in Utah?", "When does a food handler permit need renewing?"],
};

const state = { agents: [], client: { name: "Canyon Grill", demo: true }, current: "__team", threads: {}, busy: false, password: sessionStorage.getItem("ra-pw") || "" };
const $ = (id) => document.getElementById(id);

// ---------- tiny, safe markdown ----------
function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function inline(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*])\*(?!\s)(.+?)\*/g, "$1<em>$2</em>").replace(/`(.+?)`/g, "<code>$1</code>"); }
function md(text) {
  const lines = String(text).split("\n"); let html = "", list = null, table = [];
  const flushList = () => { if (list) { html += `</${list}>`; list = null; } };
  const flushTable = () => {
    if (!table.length) return;
    html += "<table>" + table.map((r, i) => "<tr>" + r.replace(/^\||\|$/g, "").split("|").map((c) => i === 0 ? `<th>${inline(c.trim())}</th>` : `<td>${inline(c.trim())}</td>`).join("") + "</tr>").join("") + "</table>";
    table = [];
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (/^\s*\|.*\|\s*$/.test(line)) { flushList(); if (!/^\s*\|[\s:|-]+\|\s*$/.test(line)) table.push(line.trim()); continue; }
    flushTable();
    let m;
    if ((m = line.match(/^#{1,6}\s+(.*)/))) { flushList(); html += `<h3>${inline(m[1])}</h3>`; }
    else if ((m = line.match(/^\s*[-*•]\s+(.*)/))) { if (list !== "ul") { flushList(); html += "<ul>"; list = "ul"; } html += `<li>${inline(m[1])}</li>`; }
    else if ((m = line.match(/^\s*\d+[.)]\s+(.*)/))) { if (list !== "ol") { flushList(); html += "<ol>"; list = "ol"; } html += `<li>${inline(m[1])}</li>`; }
    else if (!line.trim()) { flushList(); }
    else { flushList(); html += `<p>${inline(line)}</p>`; }
  }
  flushList(); flushTable();
  return html;
}

// ---------- API ----------
async function api(payload) {
  const res = await fetch("/api/chat", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...payload, password: state.password }),
  });
  const data = await res.json().catch(() => ({ error: `Server error (${res.status}).` }));
  if (res.status === 401 && data.needPassword) {
    const ok = await askPassword();
    if (ok) return api(payload);
  }
  if (!res.ok) throw new Error(data.error || `Server error (${res.status}).`);
  return data;
}

function askPassword() {
  return new Promise((resolve) => {
    const dlg = $("pw"), input = $("pwInput");
    input.value = "";
    dlg.showModal();
    $("pwForm").onsubmit = (e) => {
      e.preventDefault();
      state.password = input.value; sessionStorage.setItem("ra-pw", state.password);
      dlg.close(); resolve(true);
    };
    dlg.oncancel = () => resolve(false);
  });
}

// ---------- rendering ----------
const agentById = (id) => state.agents.find((a) => a.id === id);
const initials = (name) => name.split(" ").map((w) => w[0]).join("").slice(0, 2);
const avatar = (a, cls = "") => `<span class="avatar ${cls}" style="background:${a.color}" aria-hidden="true">${esc(initials(a.name))}</span>`;
const firstName = (a) => a.name.split(" ")[0];

function renderMembers() {
  $("members").innerHTML = state.agents.map((a) => `
    <button type="button" class="member" data-agent="${a.id}" aria-pressed="false" ${a.chat ? "" : "disabled"}>
      ${avatar(a)}
      <span class="who">
        <strong>${esc(a.name)}</strong>
        <span>${esc(a.role)}</span>
        <span class="voice">${esc(a.voice)}</span>
        <span class="badge ${a.model}">${a.model[0].toUpperCase() + a.model.slice(1)} brain${a.chat ? "" : " · Claude Code only"}</span>
      </span>
    </button>`).join("");
}

function renderHead() {
  const head = $("chatHead");
  if (state.current === "__team") {
    head.innerHTML = `<h1>Ask the whole team</h1><p>Rosa, the general manager, picks the right experts for your question, they answer in parallel, and she combines it into one plan.</p>`;
  } else {
    const a = agentById(state.current);
    head.innerHTML = `<h1>${esc(a.name)}</h1><p>${esc(a.role)} · <span class="badge ${a.model}">${a.model} brain</span></p>`;
  }
  document.querySelectorAll(".member").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.agent === state.current)));
  $("q").placeholder = state.current === "__team" ? `Ask the whole team a question about ${state.client.name}…` : `Ask ${firstName(agentById(state.current))} a question…`;
}

function renderSuggest() {
  const list = state.threads[state.current]?.length || !state.client.demo ? [] : (SUGGESTIONS[state.current] || []);
  $("suggest").innerHTML = list.map((s) => `<button type="button" data-suggest="${esc(s)}">${esc(s)}</button>`).join("");
}

function renderThread() {
  const items = state.threads[state.current] || [];
  $("thread").innerHTML = items.length ? items.map((it) => it.html).join("") :
    `<div class="msg"><div class="md"><p>${state.current === "__team"
      ? (state.client.demo
        ? "Ask anything about Canyon Grill's sales, menu, reviews, staffing, marketing or food safety. Everyone works from the same 12-week demo data from Review Pulse."
        : `Ask anything about ${state.client.name}: recipes, processes, staffing, training, costs, marketing or food safety. Everyone works from the files in this client's folder.`)
      : esc(`Hi, I'm ${firstName(agentById(state.current))}. ${agentById(state.current).description}`)}</p></div></div>`;
  $("thread").scrollTop = $("thread").scrollHeight;
  renderSuggest();
}

function push(thread, html, extra = {}) {
  (state.threads[thread] ||= []).push({ html, ...extra });
  if (thread === state.current) renderThread();
  return state.threads[thread].length - 1;
}
function replace(thread, index, html) {
  state.threads[thread][index].html = html;
  if (thread === state.current) renderThread();
}
const userMsg = (text) => `<div class="msg user">${esc(text)}</div>`;
const agentMsg = (a, body, cls = "") => `<div class="msg ${cls}"><div class="from">${avatar(a)}${esc(a.name)}</div><div class="md">${body}</div></div>`;
const errorMsg = (text) => `<div class="msg error">${esc(text)}</div>`;

// ---------- asking ----------
async function askExpert(id, question) {
  const a = agentById(id);
  const history = (state.threads[id] || []).filter((m) => m.role).map((m) => ({ role: m.role, content: m.text }));
  push(id, userMsg(question), { role: "user", text: question });
  const i = push(id, agentMsg(a, `<p class="typing">${esc(firstName(a))} is thinking…</p>`));
  try {
    const { text } = await api({ mode: "ask", agent: id, messages: [...history, { role: "user", content: question }] });
    state.threads[id][i] = { html: agentMsg(a, md(text)), role: "assistant", text };
    if (id === state.current) renderThread();
  } catch (e) { replace(id, i, errorMsg(e.message)); }
}

async function askTeam(question) {
  const rosa = agentById("orchestrator");
  push("__team", userMsg(question));
  const i = push("__team", agentMsg(rosa, `<p class="typing">Rosa is choosing the experts…</p>`));
  try {
    const plan = await api({ mode: "route", question });
    const picked = plan.experts.map((e) => ({ ...e, agent: agentById(e.id), text: null, error: null }));
    const draw = () => {
      const cards = picked.map((p) => `<div class="msg"><div class="from">${avatar(p.agent)}${esc(p.agent.name)}</div><p class="sub">${esc(p.subquestion)}</p><div class="md">${
        p.error ? `<p>${esc(p.error)}</p>` : p.text ? md(p.text) : `<p class="typing">${esc(firstName(p.agent))} is working…</p>`}</div></div>`).join("");
      return agentMsg(rosa, `<p class="plan-note">${esc(plan.why)} I'm bringing in ${picked.map((p) => esc(firstName(p.agent))).join(", ")}.</p>`) + `<div class="experts">${cards}</div>`;
    };
    replace("__team", i, draw());
    await Promise.all(picked.map(async (p) => {
      try { p.text = (await api({ mode: "ask", agent: p.id, messages: [{ role: "user", content: p.subquestion }] })).text; }
      catch (e) { p.error = e.message; }
      replace("__team", i, draw());
    }));
    const answers = picked.filter((p) => p.text).map((p) => ({ id: p.id, text: p.text }));
    if (!answers.length) throw new Error("None of the experts could answer. Please try again.");
    const j = push("__team", agentMsg(rosa, `<p class="typing">Rosa is combining the answers…</p>`, "final"));
    const { text } = await api({ mode: "combine", question, answers });
    replace("__team", j, agentMsg(rosa, md(text), "final"));
  } catch (e) { push("__team", errorMsg(e.message)); }
}

async function submit(question) {
  question = question.trim();
  if (!question || state.busy) return;
  state.busy = true; $("send").disabled = true; $("q").value = "";
  try { state.current === "__team" ? await askTeam(question) : await askExpert(state.current, question); }
  finally { state.busy = false; $("send").disabled = false; $("q").focus(); }
}

// ---------- events ----------
document.addEventListener("click", (e) => {
  const m = e.target.closest(".member");
  if (m && !m.disabled) { state.current = m.dataset.agent; renderHead(); renderThread(); $("q").focus(); return; }
  const s = e.target.closest("[data-suggest]");
  if (s) submit(s.dataset.suggest);
});
$("composer").addEventListener("submit", (e) => { e.preventDefault(); submit($("q").value); });
$("q").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit($("q").value); } });

fetch("agents.json").then((r) => r.json()).then((data) => {
  if (data.client) state.client = data.client;
  if (!state.client.demo) {
    $("eyebrow").textContent = `${state.client.name}'s advisory team`;
    $("fine").textContent = "Private workspace on this laptop. AI answers can be wrong: check them before acting.";
    document.title = `Restaurant Advisors · ${state.client.name}`;
  }
  state.agents = data.agents.map((a, i) => ({ ...a, color: COLORS[i % COLORS.length] }));
  renderMembers(); renderHead(); renderThread();
}).catch(() => { $("thread").innerHTML = errorMsg("Could not load the team. Please reload the page."); });
