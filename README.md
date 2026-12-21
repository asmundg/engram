# engram

A starting point for an engram: a git repo that holds the context for your projects. The code lives in its own repos. The
engram holds what the code cannot: notes, decisions, analysis, a worklog, and a journal of every substantive agent
session. Agents (Claude Code, Codex, and anything else that reads `AGENTS.md`) read it before working and write back to
it as they go.

An engram is the trace a memory leaves in the brain. This repo is where agent sessions leave theirs.

## What's inside

| Path                             | Purpose                                                                                    |
| -------------------------------- | ------------------------------------------------------------------------------------------ |
| `AGENTS.md`                      | The conventions agents follow: persistence, git workflow, debugging habits, writing style. |
| `CLAUDE.md`                      | Imports `AGENTS.md` for Claude Code.                                                       |
| `topics/<project>/`              | Notes per project, named after the project's repo directory.                               |
| `worklog/YYYY-MM-DD.md`          | The list of open work, rolled forward daily.                                               |
| `sessions/`                      | One summary per substantive agent session.                                                 |
| `insights.md`                    | Realizations worth remembering, newest first.                                              |
| `systemd/claude-rc.service`      | A systemd user unit that serves Claude Code Remote Control sessions from the engram.       |
| `scripts/link.py`                | Symlinks a project's data files to copies tracked in the engram.                           |
| `.agents/skills/worklog`         | Maintains the worklog, with a carry-forward script and an optional Google Calendar mirror. |
| `.agents/skills/session-summary` | Writes the session journal entry, with a shape check and rehearsal cases.                  |
| `.agents/skills/session-corpus`  | Rules for reading across past sessions and insights.                                       |

`.claude/skills` is a symlink to `.agents/skills`, so Claude Code and other runtimes see the same skills.

`link.py` is for projects that keep state an agent edits, such as a bot's data files. Run it before the project starts
to point the project's data paths at copies under `topics/<project>/`, so every change lands in git.

The skills mention scheduled runs. Those are any agent run started by a scheduler (cron, Claude Code routines)
instead of a person. Nothing here sets one up.

A worklog item looks like this:

```markdown
- [ ] The fountain pump stops cycling at night. `origin:2026-10-02` `provenance:user` `prio:0`
  > Status 2026-10-02 (auto): duty cycle logged, [session](../sessions/2026-10-02-pump.md).
  > Next: replace the float switch.
```

## Setup

1. Create a repo from this template and clone it next to your project repos as `engram`.
2. `AGENTS.md` assumes projects live under `~/src/` and worktrees under `~/src/claude-worktrees/`. Change those paths
   to match your machine. The session-summary skill names the engram path too (`~/src/engram` in
   `.agents/skills/session-summary/SKILL.md`), and so does the Remote Control unit (`WorkingDirectory` in
   `systemd/claude-rc.service`, and the `systemctl --user link` command below).
3. The worklog skill has an optional Google Calendar mirror. Fill in `<calendar-id>` and `<repo-url>`, or delete the
   section "Mirror the worklog to Google Calendar" along with the two sentences in "Expect what happens without a
   nudge" that mention the calendar.
4. Rename `worklog/2026-10-02.md` to today's date, and change the date in its first heading to match. The
   carry-forward script needs one dated file to start from.
5. Adjust the tone and writing-style sections of `AGENTS.md` to your taste. They are opinionated on purpose.

## Remote Control server

`systemd/claude-rc.service` runs `claude remote-control` in the engram checkout, so sessions started from claude.ai/code
or the phone work in the engram on an always-on machine. Adjust `WorkingDirectory`, `--capacity` and `MemoryMax` to the
machine, then install it:

```sh
loginctl enable-linger "$USER"   # start at boot without a login
systemctl --user link ~/src/engram/systemd/claude-rc.service
systemctl --user enable --now claude-rc.service
```

Linking keeps the unit file in git: edit it in the engram, then run `systemctl --user daemon-reload` and restart.
`journalctl --user -u claude-rc` shows the server's stderr and systemd's start, exit and OOM lines.

The server has no idle timeout, so sessions left open pile up until the machine runs out of memory. `--capacity`
refuses sessions past the limit. `MemoryMax` with `OOMPolicy=continue` kills the largest session instead of the
whole server. `claude remote-control --help` starts a second server instead of printing help, so read flags from the
docs.

## Requirements

- Node.js 18 or later for `.agents/skills/worklog/scripts/carry-forward.mjs`.
- [uv](https://docs.astral.sh/uv/) for the session-summary shape check (`uvx --with pyyaml python ...`).
- Python 3 for `scripts/link.py`.

## Checks

```sh
node .agents/skills/worklog/scripts/carry-forward.selfcheck.mjs
python3 scripts/test_link.py
```
