# Kilo Code Tool Mapping

Skills speak in actions ("dispatch a subagent", "create a todo", "read a file"). In Kilo Code these resolve to the tools below. Trust the tools available in the current session over this table when they differ.

| Action skills request | Kilo Code equivalent |
|-----------------------|----------------------|
| Read a file or directory | `read` |
| Read multiple files at once | Multiple `read` calls through `multi_tool_use.parallel` |
| Create or edit files with a patch | `apply_patch` |
| Write a complete file | `write` |
| Run a shell command | `bash` (uses the host shell; follow the shell instructions injected into the session) |
| Search file contents | `grep` |
| Find files by name | `glob` |
| Fetch a URL | `webfetch` |
| Invoke a skill | `skill` |
| Dispatch a subagent (`Subagent (general-purpose):` template) | `task` with `subagent_type: "general"` |
| Dispatch a codebase-search subagent | `task` with `subagent_type: "explore"` |
| Multiple parallel dispatches | Multiple `task` calls through `multi_tool_use.parallel` |
| Task tracking ("create a todo", "mark complete") | `todowrite` |
| Ask a structured question | `question` |

## Instructions and skills

When a skill mentions "your instructions file," use the applicable `AGENTS.md`. Kilo also loads compatible instruction files such as `CLAUDE.md` and `CONTEXT.md`, plus files selected by the `instructions` setting in `kilo.json`.

User-level skills live at `~/.config/kilo/skills/<skill-name>/SKILL.md`. Project skills live at `.kilo/skills/<skill-name>/SKILL.md`. Kilo can also discover shared skills under `~/.agents/skills/` when that location is configured or supported by the installation.

## Subagent support

Use `task` for ordinary Superpowers subagents. Fill every placeholder in referenced prompt templates, then pass the complete prompt with a short description and the required `subagent_type`. Give a fresh subagent all context it needs because it does not automatically inherit the parent conversation.

Resume the same subagent for fixes or follow-up work by calling `task` with its returned `task_id`. Do not start a replacement subagent when continuity matters.

For independent work, issue multiple `task` calls in one `multi_tool_use.parallel` call. Use `background: true` when work can continue independently; completion is reported automatically, so do not poll. Keep dependent tasks sequential.

`agent_manager` is not the ordinary subagent tool. Use it only when the human partner explicitly requests visible Agent Manager sessions or worktrees.

## Task tracking

Use `todowrite` for multi-step work. Statuses are `pending`, `in_progress`, `completed`, and `cancelled`. Keep exactly one item `in_progress` while work remains, and update the list as each step starts or finishes.

## Optional tools

MCP tools and other integrations vary by configuration. Use them only when they appear in the current tool list, and use their exposed Kilo tool names rather than inventing calls from another harness.
