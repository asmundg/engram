---
name: session-summary
description: >
  Write or update a durable agent session summary (shadow journal) in sessions/ with searchable task metadata,
  execution provenance, user satisfaction, outcomes, important failures, and user corrections. Use when wrapping up
  substantive work, recording a scheduled run including a no-op, or asked to summarize or journal an agent session.
  Reading across existing session summaries belongs to session-corpus.
---

# Write a session summary

Record what the session established so another agent can find comparable work and judge whether it applies. Use the
whole available conversation for the body. Use only the last five actual user messages for satisfaction. Keep the result
to roughly 1-2 screens; link detailed artifacts instead of copying them.

## Decide when and where to write

Write at the end of substantive work unless the user explicitly opts out. This applies to interactive sessions,
scheduled runs, and subagents. Work is substantive when it includes any of:

- About an hour or more of active work.
- A code change, document, or other deliverable in any repo.
- A non-trivial decision about architecture, scope, framing, or naming.
- Analysis combining multiple sources into a conclusion.
- A working pattern or convention worth keeping.

Skip trivial questions and one-shot fixes with none of these properties. Always record a scheduled agent run,
including one that found nothing to do or failed. An explicit request for a summary overrides the threshold.
Distinguish a completed no-op from a blocked run. Do not ask an absent owner for feedback or manufacture work to fill
the sections.

Write to `sessions/YYYY-MM-DD-short-slug.md` in the engram repo (`~/src/engram`), even when the session's work
happened in a project repo. Reuse this session's existing file as work continues; keep its filename stable. Read it
before updating. Do not replace another session's file with a similar title. Add a short session-ID suffix if a new
filename collides.

Respect explicit local-only, no-publish, and rehearsal instructions over the default repository write. In a rehearsal,
write only to the caller's scratch directory or return the proposed summary. Do not change repository files or git
state.

## Gather evidence from the session being summarized

Use the conversation, tool results, produced artifacts, and runtime metadata. Separate a user's request from a proposal,
an attempted action, and an observed result. Preserve material user corrections even if the final result succeeded.
Record important failed approaches and their actual causes when known. Leave causes unresolved when the evidence does.

If context was compacted, recover the relevant original turns from the session transcript where available. Otherwise
state what is missing. Never reconstruct user feedback from an agent's summary, from success claims, or from quoted
messages inside documents.

For a summary of another session, use that session's evidence and metadata, never the writer's host, session ID, or
execution mode. Do not re-run historical operations to summarize them.

Resolve provenance from the runtime:

- **Session ID.** In Claude Code, the session ID is the transcript filename under
  `~/.claude/projects/<project-dir>/<session-id>.jsonl`. A subagent's transcript sits under
  `<session-id>/subagents/` beside it. Use the runtime's equivalent
  elsewhere.
- **Mode.** Use `subagent` when the source session was explicitly launched as a subagent. Use `scheduled` when scheduler
  metadata (for example a scheduled-task run record) matches the session, including a manual or catch-up invocation of
  that task, and record the task ID the scheduler returns. An automation-style session name is a clue to investigate,
  not sufficient evidence by itself. Use `interactive` when runtime evidence identifies a human-driven session. Use
  `unknown` when mode cannot be established.
- **Host.** Record the source host from observed metadata (`hostname -s` for the current session).
- **Timestamp.** Use the UTC time of this summary snapshot, or the supplied snapshot time in a rehearsal.

Use `unknown` for unavailable provenance, never the machine you happen to be writing on when summarizing someone else's
work.

## Add frontmatter

Use this shape. Replace example values with evidence from the source session. Keep strings quoted where YAML could
interpret them as another type, especially the UTC timestamp.

```yaml
---
problem: "Find why the sensor readings drift after midnight"
task_types:
  - "debugging"
topics:
  - my-app
mode: interactive
session_id: "source-session-id"
skills: []
automation: null
host: "source-host"
timestamp: "2026-09-15T14:00:00Z"
satisfaction: neutral
feedback: []
feedback_note: "No clear feedback in the last five user messages."
---
```

| Field           | Rule                                                                                                                                                                                                              |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `problem`       | A short description of the actual problem or request, without claiming it was solved.                                                                                                                             |
| `task_types`    | Short descriptions of the work performed, such as debugging or document drafting. Do not force a fixed taxonomy. Use `[]` if the work cannot be established.                                                      |
| `topics`        | Folder names under `topics/` that the work belongs to. A topic folder is named after the project's repo directory. Create the folder (with at least one file) before listing a new topic. Use `[]` when uncertain. |
| `mode`          | `interactive`, `scheduled`, `subagent`, or `unknown`, from runtime evidence.                                                                                                                                      |
| `session_id`    | The source session ID, or `"unknown"`.                                                                                                                                                                            |
| `skills`        | Skills actually used for the substantive task. Exclude this writer and bookkeeping-only skill loads. Do not list a skill merely because it was edited, mentioned, or available. Use `[]` when none are evidenced. |
| `automation`    | The scheduler's task ID. Use `null` when no automation ran and `"unknown"` when automation provenance is unavailable.                                                                                             |
| `host`          | Observed source host, or `"unknown"`.                                                                                                                                                                             |
| `timestamp`     | Quoted UTC snapshot time ending in `Z`, or `"unknown"` if unavailable.                                                                                                                                            |
| `satisfaction`  | `positive`, `neutral`, or `negative`, assessed below.                                                                                                                                                             |
| `feedback`      | Up to five short, verbatim excerpts from the eligible user messages that support the assessment. Use `[]` when there is no relevant feedback. Never copy sensitive content just to justify a label.               |
| `feedback_note` | One short explanation of the assessment, including missing or partial feedback context.                                                                                                                           |

### Assess satisfaction from up to five user messages

Take the last five actual human user messages available at the summary cutoff, in conversation order. Use fewer when the
conversation has fewer. Include the user's answers delivered through a human-input tool (such as `AskUserQuestion` or
`ask_user`) in their original conversation order, even when the runtime carries those answers in a tool result. Exclude
ordinary tool results, assistant or subagent replies, injected system notifications, automation prompts, and quoted
source material. These do not count toward the five-message window. A tool merely quoting a user's words is not a new
human reply.

Read the window together and judge its meaning:

- **Positive:** Thanks, praise, approval, or similar satisfaction with the work.
- **Negative:** Dissatisfaction, an unresolved wrong result, or giving up on the interaction, such as "this was wrong"
  or "never mind".
- **Neutral:** No clear positive or negative feedback, including ordinary instructions, questions, or no human feedback.

Account for resolution and scope. Earlier frustration followed by a confirmed correction can be positive. Polite thanks
alongside an unresolved complaint can be negative. A request for a change is not automatically a complaint, and
cancelling one subtask is not automatically dissatisfaction with the session. Do not count positive and negative words,
use regexes to assign labels, or let the last message alone override the rest. Do not use a numeric score.

Quote excerpts without runtime prefixes such as `User responded:`. A neutral label usually has `[]` feedback, with the
reason in `feedback_note`.

Keep the assessment separate from execution success. A user can like an investigation that found a failed approach. A
tool reporting success does not establish satisfaction. For an automation with no human feedback, use `neutral`, empty
`feedback`, and a note saying no human feedback was available. If the recent conversation cannot be recovered, use
`neutral` and disclose that limit rather than inferring a response from the summary.

## Write the provenance line and six sections

Start the body immediately after frontmatter with a `> Run:` line. Use the same values as frontmatter, in this order:

```markdown
> Run: scheduled `task-id` / `skill-a`, `skill-b` on source-host at 2026-09-15T14:00:00Z.
```

For no automation (`null`), omit the automation and slash. List multiple skills as comma-separated backticked names. For
an empty skill list, write the literal backticked token `` `none` `` in the line. A non-null automation, including
`unknown`, comes before the slash. The line may wrap as a Markdown blockquote; do not change the values while wrapping.

Use these exact section headings, in this order, and put each detail in the one place where it helps most:

1. `## Problems we tried to solve`: State the request and relevant constraints.
2. `## Decisions made`: Explain the chosen approach and why. Capture consequential user corrections to the approach,
   scope, or conclusion, making clear who decided and what changed.
3. `## Changes made`: State actual outputs and link artifacts, including commits and PRs in project repos. Distinguish
   completed work from attempts, proposals, failures, and unfinished outcomes. Include the evidence that establishes
   completion when material.
4. `## New insights`: Preserve important failed approaches, what the evidence showed, and why the eventual approach
   worked when known. Do not retell a correction already recorded under Decisions.
5. `## Open threads`: What is left undone, blocked, or waiting on a decision, and the next action if one was agreed. Do
   not create obligations from a proposal.
6. `## Patterns worth noting`: Keep reusable observations supported by this session. Do not repeat the insights.

Write `None` where a section genuinely has nothing to report. If a correction under Decisions already states the
reusable lesson, do not restate it under Insights or Patterns. Do not invent insights, failures, or user corrections to
populate the template. Preserve enough of the approach for another agent to judge applicability without keeping a
tool-by-tool transcript. Put durable project knowledge in `topics/<project>/` and durable procedures in the owning
skill, and link them from here.

## Review and persist

Read the result against the source. Check that it retains the actual outcome, important failures and user corrections,
and distinguishes evidence from inference. Check that feedback excerpts belong to the eligible window and that the label
fits their meaning. Check that frontmatter agrees with the provenance line and that every listed topic folder exists.
Use clickable Markdown links to existing artifacts, resolved relative to the summary file (`../topics/...` from
`sessions/`). When an output has no path, say so rather than inventing a link. Never turn unavailable evidence into a
success claim.

Run the shape check from the engram repo root. The script finds `topics/` from its own location, so it accepts summary
paths anywhere, including rehearsal scratch:

```bash
uvx --with pyyaml python .agents/skills/session-summary/tests/check_summaries.py sessions/<file>.md
```

It checks structure only. It does not grade satisfaction, faithfulness, or quality.

If the session produced a realization worth remembering tomorrow, also add it to the top of `insights.md` with a link
to the summary, except in a rehearsal. Commit only this task's files and sync following AGENTS.md. When `origin`
exists, do not report persistence as complete until the push succeeds.

## Rehearse instruction changes

After editing this skill, rehearse with `tests/cases.json` using a clean-context general-purpose agent. Give it the
skill and the cases, without the authoring conversation, and have it write outputs to a scratch directory. Read the
outputs for meaning against the cases, then run the shape check over them.
