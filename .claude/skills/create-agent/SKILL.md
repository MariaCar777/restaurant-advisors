---
name: create-agent
description: Create or improve an agent or skill for this team.
---

# create-agent

Create or improve an agent or skill for this team.

Used by: agent-builder

## Steps
1. Add the agent to scripts/team_spec.py (id, name, role, model, voice, skills, focus).
2. Run python scripts/generate_team.py to regenerate .claude/agents, skills, knowledge READMEs and docs.
3. Run npm run build to update the web app.
4. Push to main; Netlify redeploys.
