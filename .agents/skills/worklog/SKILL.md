---
name: worklog
description: >
  Maintain the worklog, the durable list of what we are working on, during substantive work: kickoff, material
  results, decisions, deferrals, and closures, even when the user does not mention the worklog. Also handles
  explicit requests to add, update, defer, drop, or close an item.
---

# Worklog

`worklog/YYYY-MM-DD.md` holds the durable list of what the owner is working on. One file per day, carrying forward
everything still open. Conversations and scheduled runs write to the same file. Keep updates small and tied to
material work or decisions.

Loading this contract starts no workflow. Read `AGENTS.md` for repository-wide rules.

## Resolve the current file

Check today's local date against the newest `YYYY-MM-DD.md` in `worklog/`. Resolve by filename, never by
modification time. Carry forward when needed, from the repo root:

```sh
node .agents/skills/worklog/scripts/carry-forward.mjs --dir worklog
```

The script keeps open items with their notes, drops closed items with their bodies, and is a no-op when today's
file already exists. Never reimplement carry-forward inline.

Re-resolve the current file immediately before writing. A daily roll or another session may have changed it while
the work ran.

## Maintain the item while doing the work

At the start of substantive work, read the open items and establish whether the task advances one. Match the
meaning of the outcome, then keep a unique title fragment for later edits. Stop on an ambiguous match. A shared
word or topic establishes no match.

Record material results, decisions, explicit deferrals, and handoffs as they happen rather than waiting for the
final summary. Update a next action the result has overtaken. Keep the outcome open when only one step finished.
Record a stated deferral date and reason without inventing either. If no next step is stated, leave it unstated;
finishing a step creates no obligation to supply a new action or date in the same conversation.

An unchanged observation produces no edit. Attach the result rather than copying the investigation into the item;
detailed analysis belongs in `topics/<project>/` or a session summary, linked from the item.

Merge items only after the owner confirms the consolidation. Preserve every still-wanted outcome, action, decision,
and source link on the survivor before closing the duplicate as merged.

If no item matches, create one only when the request supplies actual work for the owner. A topic mention, someone
else's outcome, or an incidental finding creates no obligation.

## Worklog items

An item is a target outcome with actions attached. Writing or rewriting one, in order:

1. **Title the outcome, not the action.** "The fountain pump stops cycling at night", rather than "read the pump
   docs". An action-titled item closes when the step completes instead of when the outcome lands. The tell is an
   item that completes on being uttered.
2. **Only state an outcome the source supports.** Words can be edited for clarity; interpretation cannot be
   backfilled. Adding a plausible qualifier is the single most common way this goes wrong.
3. **If the outcome is not in the source, tag `outcome:unclear`** and say what is missing. The next action is then
   to establish what we are trying to achieve. That is an item in good standing: a confidently wrong outcome aims
   every action under it at the wrong thing. "Let's look at X" and "dig into it" state an activity, not an
   outcome. Keep the stated action as the provisional title in that case; a question-shaped title like "whether X
   is settled" is an outcome nobody asked for. Expect a large share of items to sit at `outcome:unclear`, and read
   that as the rule working.
4. **Keep the action, attached rather than deleted.** Retitling moves the old action to a `> Next:` line.
5. **Next actions come from the owner.** Record one that was stated, propose one if useful, never invent the plan.
6. **Priority is the owner's to set.** Items carry `prio:N` on the nice(1) scale: -20 highest, 20 lowest. An item
   nobody has ranked is 10, and the absence of a tag is how that is written, so do not add `prio:10`. Never infer
   a priority from urgency in the source or a deadline; an invented ranking is worse than none, because it
   reorders the list the owner reads.

   | Wording                               |                  Priority |
   | ------------------------------------- | ------------------------: |
   | "Drop everything", "highest priority" |                       -20 |
   | "High priority", "very important"     |                       -10 |
   | "Important"                           |                         0 |
   | "Normal" or unspecified               | 10, written without a tag |
   | "Low priority", "when there's room"   |                        20 |

7. **Keep the source link.** Capture it when the item is created, since the trigger is in hand only then. Carry
   any identifier the item has: a PR, issue, or device id turns a follow-up into a lookup.
8. **Give a new item `origin:YYYY-MM-DD`** for its creation date, and a `provenance:` tag (below).
9. **Attach the work.** When a session does work that accrues to an item, prepend one line saying what happened
   and linking the result:

   ```markdown
   > Status 2026-09-20: made the pump duty cycle observable,
   > [session](../sessions/2026-09-20-pump.md).
   ```

   Link the artifact rather than summarising it, or the item grows into the thing nobody reads.

10. **Mark a note the owner has not seen with `(auto)`**, directly after the date:
    `> Status 2026-09-20 (auto): pump still cycling at 03:00.` Git cannot answer who touched an item, since agent
    commits land under their name, so the note is the only record. An unmarked note means they reacted. A scheduled
    writer may carry its run time: `> Status 2026-09-20 (auto, 09:00 UTC): ...`. Only the date in this leading
    stamp counts as a touch; dates inside a note's prose belong to whatever it describes.

    The test is whether the content reached them, rather than whose fingers typed it. A note recording what they
    said in conversation is unmarked, even though an agent wrote the line. A note recording something the agent
    observed is `(auto)`, even when they asked for the check.

## Record who chose to track the item

One keyword on the item heading, alongside its other tags:

| Keyword               | Meaning                                                                           |
| --------------------- | --------------------------------------------------------------------------------- |
| `provenance:user`     | The owner explicitly chose to put or keep this item on the worklog.               |
| `provenance:inferred` | The agent inferred that real work should stay tracked, with no tracking decision. |

A request to do work supplies no tracking decision by itself. "Keep the unfinished setup on my worklog" establishes
user provenance, and so does setting a priority, a return date, or a next action on it, because each is a decision
about an item they intend to keep. Read meaning and context; no particular phrase is required. Every new item gets one
of the two keywords. The inferred keyword creates no permission to invent work from a topic mention.

When the owner explicitly adopts an inferred item, change the keyword to `provenance:user` and note the dated
tracking decision, saying it was originally inferred. Praise, a routine update, or authorizing a task alone does
not confirm continued tracking. Preserve the keyword through carry-forward, retitling, and closure. Never
downgrade user provenance because a later update came from an agent.

## Leave an ordered, readable worklog

Preserve the established sections (`Plan for today`, `Done recently`, `In progress`, `To do`). Within a section,
order by priority, lowest number first, treating an absent tag as 10, and preserve relative order for ties.

When the owner explicitly chooses work for today, add a concise bullet under `## Plan for today` in the current file,
reusing a matching entry and preserving the rest. The choice applies to the stated day.

Move whole item blocks with all their notes and links. A note-only edit preserves placement. Check the affected
section for misplaced blocks, broken headings, and duplicated notes before finishing.

## Close and defer honestly

Close an item when the outcome lands, not when a step does. Check the box, move the whole block to
`## Done recently`, attach a completion note, and retire the next action. Carry-forward drops it the next day;
that day's file is its permanent record. An already-closed item produces no new edit.

Closing is part of the work. Whenever a session touches the worklog, check each item its work bears on, and any
item whose notes already show the outcome in place. When the evidence clearly shows the outcome landed, close the
item in that session without being asked. When it is unclear, ask the owner whether to close it. Say what the evidence
shows and what is missing. A merged PR with no sign it runs, or a finished step whose effect nobody has observed,
is the usual unclear case. A scheduled run has nobody to ask, so it adds an `(auto)` note naming the evidence and
`Next: confirm closing`, and the next interactive session asks.

Link the evidence when there is any: a session, a commit, a PR, a dashboard. Work that happened away from any
agent, on a phone or with a screwdriver, leaves nothing to link. Say who reported it and move on rather than
linking something adjacent that does not show the outcome.

Untracking work that is no longer wanted needs the owner's confirmation. Untracking an item does not stop an
associated automation or change anything outside the worklog.

A deferral records the chosen return date or observable condition and any stated reason; the outcome stays open.
"Waiting" and "ETA unknown" are context, not decisions. When recording a wait, name the dependency and its
expected date with the evidence, or write **ETA unknown** and say what is missing. Once an ETA passes, mark it
missed; do not silently move it forward. Preserve an intentional deferral and parking without a return date. Do
not reopen an item before its chosen date merely because it was deferred before.

## Expect what happens without a nudge

Some steps happen in the normal course of things: a PR gets merged, a scheduled run produces its first output, a
parcel arrives. Record such a step as an expectation with a check date instead of an action:

```markdown
> Expect: my-app#2 merged by 2026-10-01.
```

Name something an agent can observe, since the check is what makes the line useful. The check date is the owner's when
they state one. Otherwise propose one, and prefer a date that leaves room before whatever depends on the step.

Whenever a session touches the item, check the expectation. When it has happened, replace the `Expect:` line with a
status note saying so. When the check date passes without it, replace the line with a status note saying the
expectation was missed and a `Proposed:` nudge (`Next:` when the owner names the nudge). Never move a missed check date
forward silently. Either way, carry the item's still-wanted `Next:` or `Proposed:` line under the new note, since
the calendar reads the action from the newest note only.

An item whose newest note carries both an `Expect:` and a `Next:` line keeps both: the expectation is a timer, and
the action is still the work. An action that waits on the expectation ("after the merge") gets no calendar event
until the expectation is met. A check date is not a deadline.

## Mirror the worklog to Google Calendar

Optional: delete this section if the owner does not want calendar reminders. To enable it, replace
`<calendar-id>` with the calendar's ID and `<repo-url>` with this repo's GitHub URL. The section assumes a Google
Calendar connector, such as the claude.ai one. The owner gets reminders from that calendar. The worklog is the source
of truth and the calendar mirrors it. Leave every other calendar alone.

Every open item shows up on the calendar, so nothing on the worklog goes unseen. The events are:

- One per `## Plan for today` bullet, on that day.
- One per deadline in an open item's title or notes, on the deadline date.
- One per open item for its current action: the `Next:` or `Proposed:` line under the newest-dated status note,
  since older ones are often overtaken. The event goes on the date the action is due. An undated action goes on
  the sync day, and so does a date that only names what to look at ("check the 2026-09-27 check-in").
- One per `Expect:` line, on its check date, with the summary `Check: <what was expected>`. The event is the
  timeout: when a sync finds the expectation met, the line goes and so does its event. A missed check keeps its
  event as a past-dated record, and the nudge gets its own action event. An `Expect:` line is never
  an item's current action, so an item carrying only an expectation gets no `Look at:` event.
- An open item with none of the above gets `Look at: <short item title>` on the sync day.

Each sync moves undated events forward to the sync day, so they keep reappearing until the item gets a date or
closes.

Each event is all-day (`allDay: true`, `startTime` the date, `endTime` the next date) with `availability:
AVAILABILITY_FREE`. An all-day event stays at the top of its day until midnight, where a timed event drops out of the
phone's upcoming view once its time passes. Reminder minutes on an all-day event count back from midnight at the start
of the day. A negative value fires after that midnight, so 09:00 that day is `-540`; the API accepts negative values.
Actions and checks get a popup at `-540`. Deadlines get popups at `-540`, `900` (09:00 the day before) and `9540`
(09:00 a week before). When creating any event for today after 09:00, replace its `-540` with the next quarter hour
strictly after now, such as `-600` at 09:50. On a later sync, leave that value as it is. The summary is the action in
imperative form, `Deadline: <what>`, or `Look at: <item>`. The description starts with `Worklog item: <full item
title>`. At most two lines of context follow, such as the checklist a plan bullet names or the figure a check compares
against. Then comes the link `<repo-url>/blob/main/worklog/<file>.md`, and last the marker line `engram-worklog`.

Sync whenever an edit adds, changes or closes an item, action or date, and after a carry-forward. List the existing
mirror first with `list_events` on `<calendar-id>`, `fullText: "engram-worklog"`, and an explicit
`startTime`/`endTime` range a year either side of today. A search without the range can miss events far from today.
Match events to entries by the `Worklog item:` line plus the summary, because one item can carry several events. Then:

- create an event for an entry that has none,
- update an event whose date, summary, all-day flag or reminders differ from what this section prescribes,
- delete events that match no current entry, such as a closed item or an overtaken action. Deletion needs no
  confirmation, because the event only mirrors the worklog.

Leave dated events whose date has passed while the item is still open. The event still shows what was due that day.
Only touch events that carry the marker.

## Apply minimal, current edits

Read the item again before changing it. Preserve its title, checkbox, decisions, identifiers, and unrelated notes
unless the change concerns them. Put new notes first, immediately after the complete item title including wrapped
continuation lines, above the existing notes. Replacing a status removes the old paragraph rather than adding a
second copy.

Notes are separate paragraphs in the item's blockquote, separated by a bare `>` line. Markdown reads consecutive
`>` lines as one paragraph, so without the separator two notes reflow into one sentence.

Confirm every edit belongs to the intended item, and that repeating an unchanged finding would produce no further
edit. Read meaning against the source; word overlap cannot establish whether a title is faithful. Commit and sync
only the paths this work changed, following `AGENTS.md`.
