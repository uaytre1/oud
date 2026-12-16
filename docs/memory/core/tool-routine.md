---
authority: reference
status: live
---
# Shared memory tools

| Tool | When to use it |
|---|---|
| Session guard | Claude Code and Antigravity receive the memory routine link, live state, ready tasks and unread team messages at session start. Codex loads the same handoff from the project instructions. |
| Beads | Run bd ready at the start. Update the relevant task once its status changes. |
| Team inbox | Read at the start of a session and when a peer sends a handoff. Keep private messages in the team’s Messages folders. |
| Claude MD Management | Anthropic’s bundled Claude Code plugin. Use claude-md-improver when Claude’s instructions drift, or /revise-claude-md when a session uncovers a durable Claude-specific instruction, if available in that client. The project’s shared decisions belong in the memory folders. |

## At the start

Read AGENTS.md, STATE.md, and docs/memory/core/handoff.md. Use the dashboard on main for the owner’s status. If Claude or Antigravity works in a separate checkout, compare its dashboard and version to main before treating its copy as current.

## At the end of a task

Before publishing, use the checklist in `docs/memory/core/release.md`.

Record the owner’s decision in docs/memory/core/decisions.md and adjust the dashboard. Write one short entry in docs/memory/logs/latest.md describing the change, test result and next action. Once a week, move complete entries older than seven days, unchanged, into a file in the log archive; the summary on top of the log stays and is kept true. Keep private audio and test renders under Support/State.
