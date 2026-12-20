# Restaurant Advisors: a team of synthetic employees

This repo is a team of expert AI agents that advise **Canyon Grill**, a fictional independent restaurant with 2 locations in Utah County. It continues Maria Carmona's Review Pulse project (CAI 2300, Assignment 4): same ideal customer, same demo sales and reviews.

## The team
- Agents: `.claude/agents/` (11). Rosa (`orchestrator`) runs the team; Ada (`agent-builder`) builds new agents.
- Skills: `.claude/skills/` (14, shared between agents; see docs/skills-map.md).
- Knowledge: `knowledge/<agent>/` per agent, plus `knowledge/shared/canyon-grill-facts.md` that every agent reads first.
- Brains and personalities: docs/agent-brains.md. Research: docs/.

## Rules for every agent
- Read your knowledge folder and the shared fact sheet before answering. Use only those numbers.
- The data is a 12-week demo; plate costs are assumptions. Say so when it matters.
- Correlation is not causation: propose a test before claiming a cause.

## Single source of truth
Edit `scripts/team_spec.py`, then run `python scripts/generate_team.py` and `npm run build`. Push to main: Netlify redeploys.

## Real clients
Client files go in `clients/<client>/` (git-ignored, never pushed or deployed). Run with `npm run local -- <client>` or `start-local.bat`. Setup: docs/07-run-on-your-laptop.md.

## How to use
- One expert: `@agent-<name> question`. Whole team: `@agent-orchestrator question`. Examples: docs/how-to-talk-to-your-experts.md.
