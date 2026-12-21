---
name: session-corpus
description:
  "Read the agent session summaries in sessions/ and the insights.md log as a
  body of evidence rather than one file at a time. Use when looking for earlier
  work on a project, answering what happened last week, finding what a scheduled
  run did while nobody watched, or spotting repeated shapes of work."
---

# Reading the session corpus

Substantive agent sessions and scheduled runs write summaries to `sessions/` in
the engram repo through [session-summary](../session-summary/SKILL.md).
`insights.md` holds realizations newest first. Use both to find past work before
starting on a project, and cite them when you build on them.

This skill holds the reading rules. It produces no output of its own.

## What the summaries are

A summary is written by the agent, after the fact, about the path it ended up on.
The turn-by-turn record of what the owner actually asked for lives outside the
repo, in the runtime's transcript store (for Claude Code,
`~/.claude/projects/<project-dir>/<session-id>.jsonl`). Summaries keep selected
failures and corrections. Go to the transcript when the question needs exact
feedback, sequence, or omitted detail.

Each summary has six sections: `## Problems we tried to solve`,
`## Decisions made`, `## Changes made`, `## New insights`, `## Open threads`,
`## Patterns worth noting`. Read by position and meaning if a file deviates.

Frontmatter fields `problem`, `task_types`, and `topics` help locate comparable
work. They do not establish the outcome. Labels are best effort, so keep
unlabelled and differently labelled candidates when their content is relevant.
`topics` names folders under `topics/`, which are named after project repos.

Use `mode`, `session_id`, `skills`, `automation`, `host`, and `timestamp` for
provenance. The body carries the same values in its `> Run:` line. If the two
disagree, flag it and resolve it from the source session when possible. Unknown
values and empty skill lists are missing evidence, not proof that nothing ran.

`satisfaction` is a reading of the last five human messages, with `feedback` and
`feedback_note` as its evidence. Positive feedback does not prove success, and
neutral may mean there was no feedback. Read the result and open threads in the
body before reusing an example.

## Establish the window first

State the window in whole days and enumerate the files by name before reading
any of them. The filename carries the date, so the window is a name filter. For
a project question with no natural window, list every summary whose `topics`
includes the project, then widen to a text search for the project name, since
labels are incomplete.

## Scale the read to the window

A handful of files can be read in full. For a large window, work in two passes.
First extract the finding sections (`Decisions made`, `Changes made`,
`New insights`, `Open threads`, `Patterns worth noting`) from every file. Then
read in full only the files whose extracts leave an outcome unsettled: a failure
with no cause, a method described by reference to something outside the extract,
or two sections that disagree. Report coverage as two numbers: files scanned and
files read in full.

Keep intermediates in the session's scratchpad directory and delete them at the
end.

## Lexical filtering is for scope, never for the verdict

Filtering by date prefix, splitting on `## `, and grepping to find candidate
files are all fine, because someone then reads the content and decides.
Concluding that two sessions are about the same thing because they share words
is a verdict, and that is the banned move (AGENTS.md: don't test a semantic
property with a lexical check). Session titles are written for the session and
often share no vocabulary with the question you are asking.

## Read what the session concluded, not what it attempted

A session that went looking for something and found it fails has the failure as
its headline. `## Problems we tried to solve` states the attempt. The conclusion
lives in `## Decisions made` and `## New insights`. Taking the attempt as the
outcome repeats the exact mistake the session was written to warn about.

## Separate a scheduled run's findings from its routine output

A scheduled task writes a session per run, and much of that is the run confirming
nothing changed. Classify per paragraph with one test: would this sentence be
different if the workflow were working perfectly? "All checks unchanged" is what
a healthy run says, so it carries no signal. "The check silently skipped two
hosts" is only ever said when something is wrong, so it is a finding. Do not skip
the whole file on its filename.

## A session is evidence of a claim, not proof of a state

The corpus records what an agent believed when it wrote. Two sessions can
disagree, and the disagreement is often the finding. When a session states a fact
that a live system can answer today, and the answer matters, go ask the live
system.

## Linking a session

Link the file rather than restating it, so the work stays findable:

```markdown
([session](../../sessions/2026-09-15-pump-duty-cycle.md))
```

Adjust the relative depth for wherever the citation lands.
