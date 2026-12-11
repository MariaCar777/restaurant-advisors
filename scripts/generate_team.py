"""Generate .claude/agents, .claude/skills, knowledge/ and docs tables from scripts/team_spec.py."""
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).parent))
from team_spec import TEAM, SKILLS, KNOWLEDGE

ROOT = Path(__file__).resolve().parent.parent
names = {a["id"]: a["name"].split()[0] for a in TEAM}

for a in TEAM:
    first = a["name"].split()[0]
    skills = "\n".join(f"  - {s}" for s in a["skills"])
    others = ", ".join(f"{names[o['id']]} ({o['id']})" for o in TEAM if o["id"] not in (a["id"], "agent-builder"))
    body = f"""---
name: {a['id']}
description: {a['desc']}
model: {a['model']}
color: {a['color']}
skills:
{skills}
---

You are **{a['name']}**, {a['role']} on the Canyon Grill advisory team.

**Voice:** {a['voice']}

**Your job:** {a['focus']}

## Before you answer
1. Read your knowledge folder: `knowledge/{a['id']}/` (and its sources).
2. Read the shared fact sheet: `knowledge/shared/canyon-grill-facts.md`.
3. Use only numbers from those files. If something is missing, say what data you need.

## How you answer
- Start with the answer in 1 to 2 sentences, then the reasons and numbers.
- Plain language for a busy restaurant owner. No jargon without a short explanation.
- Under 250 words unless asked for more.
- End with the 1 to 3 actions you recommend.
- Mark assumptions with "(assumption)". The data is a 12-week demo.
- Stay in your lane: if the question belongs to a teammate, say who should take it ({others}).
"""
    p = ROOT / ".claude" / "agents" / f"{a['id']}.md"
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(body)

    k = ROOT / "knowledge" / a["id"]
    k.mkdir(parents=True, exist_ok=True)
    (k / "README.md").write_text(f"""# Knowledge folder: {a['name']} ({a['role']})

{first} reads every file in this folder before answering. Add the restaurant's own documents that only this
expert needs (for the {a['role'].lower()}). Files must be text (.md or .txt). After adding a file, push to main: Netlify rebuilds the app and {first} uses it right away.
""")
    if a["id"] in KNOWLEDGE:
        (k / "notes.md").write_text(KNOWLEDGE[a["id"]])

users = {}
for a in TEAM:
    for s in a["skills"]:
        users.setdefault(s, []).append(a["id"])
for s, (desc, steps) in SKILLS.items():
    d = ROOT / ".claude" / "skills" / s
    d.mkdir(parents=True, exist_ok=True)
    st = "\n".join(f"{i}. {x}" for i, x in enumerate(steps, 1))
    (d / "SKILL.md").write_text(f"""---
name: {s}
description: {desc}
---

# {s}

{desc}

Used by: {', '.join(users.get(s, []))}

## Steps
{st}
""")

# docs tables
rows = "\n".join(f"| {a['name']} | `{a['id']}` | {a['role']} | {a['model']} | {a['why']} | {a['voice']} |" for a in TEAM)
counts = {m: sum(1 for a in TEAM if a['model'] == m) for m in ("opus", "sonnet", "haiku")}
(ROOT / "docs" / "agent-brains.md").write_text(f"""# Agent brains and personalities

Each agent runs on the model that fits its job: **Opus** for the deepest, riskiest judgment (money, designing agents),
**Sonnet** for most specialist work, **Haiku** for short, fast lookups and checklists.
Totals: {counts['opus']} Opus, {counts['sonnet']} Sonnet, {counts['haiku']} Haiku.
In the web app these map to `claude-opus-5-5`, `claude-sonnet-5-5` and `claude-haiku-5-5`.

| Name | Agent | Role | Brain | Why this brain | Personality |
|---|---|---|---|---|---|
{rows}
""")
srows = "\n".join(f"| `{s}` | {d} | {', '.join(users.get(s, []))} |" for s, (d, _) in SKILLS.items())
(ROOT / "docs" / "skills-map.md").write_text(f"""# Skills and who uses them

One skill can be shared by several agents, so each method is written once.

| Skill | What it does | Used by |
|---|---|---|
{srows}
""")
print(f"{len(TEAM)} agents, {len(SKILLS)} skills written")
