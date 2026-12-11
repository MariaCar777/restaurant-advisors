# Building agents for this team

- Subagents live in .claude/agents/<name>.md with YAML frontmatter (name, description required; tools, model, skills optional). Skills live in .claude/skills/<name>/SKILL.md.
- Source of truth: scripts/team_spec.py. Regenerate with python scripts/generate_team.py.

Sources:
- https://code.claude.com/docs/en/sub-agents
- https://code.claude.com/docs/en/skills
