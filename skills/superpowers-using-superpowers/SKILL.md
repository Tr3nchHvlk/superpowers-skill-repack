---
name: using-superpowers
description: Use when the user asks how Superpowers skills work, wants help choosing or ordering them, or requests coordination of a Superpowers workflow. Not a conversation-start checklist; ordinary tasks should use directly relevant skills without loading this guide.
---

<SUBAGENT-STOP>
If you were dispatched as a subagent to execute a specific task, ignore this skill.
</SUBAGENT-STOP>

<IMPORTANT>
This is an orientation and routing guide, not a session-start bootstrap. Do not invoke it merely because a conversation started or because some other skill might apply.
</IMPORTANT>

## When to Use This Skill

Use this guide when the user asks about Superpowers' skill system, asks which Superpowers workflow fits, or requests help coordinating one. For ordinary work, use a directly relevant skill based on its own description; do not load this guide just to route to that skill. Do not force a skill onto a task where none materially applies.

When coordinating a requested Superpowers workflow, start with brainstorming for design-led feature work or systematic-debugging for bug investigations, unless that work is already underway. Announce skills you actually use and follow their applicable instructions. Apply checklists and task tracking when the work warrants them.

## Skill Priority

This ordering applies when a Superpowers workflow is relevant; it is not a preflight for every task.

- A requested design/build workflow → brainstorming first, then relevant implementation skills.
- A requested bug-fix workflow → systematic-debugging first, then relevant domain skills.
- For ordinary tasks, use a directly relevant skill if its own description fits; do not invoke this guide as a mandatory router.

## Activation Guardrails

| Signal | Guidance |
|---------|---------|
| A new conversation has started | Not a reason to load this guide. |
| Some other skill might apply | Consider that skill directly; this guide is not a prerequisite. |
| The user asks how Superpowers works or which workflow to use | This guide is relevant. |
| No Superpowers-specific workflow is needed | Proceed normally. |

## Platform Adaptation

If your harness appears here, read its reference file for special instructions:

- Codex: `references/codex-tools.md`
- Kilo Code: `references/kilo-tools.md`
- Pi: `references/pi-tools.md`
- Antigravity: `references/antigravity-tools.md`
- Hermes Agent: `references/hermes-tools.md`

## User Instructions

User instructions (CLAUDE.md, AGENTS.md, GEMINI.md, etc, direct requests) take precedence over skills, which in turn override default behavior. Only skip skill workflows or instructions when your human partner has explicitly told you to.
