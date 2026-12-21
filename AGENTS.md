# AGENTS.md

This is an engram: the context repo for the owner's projects.

The projects themselves live as sibling repos under `~/src/`. This
repo holds what the code cannot: notes, decisions, analysis, and a journal of
every substantive agent session. Persist aggressively. Too many commits is better
than too few. Don't stop to ask for permission. **Commit directly to `main`: Do
not create branches or pull requests in this repo.**

**Pull before answering** when the repo has an `origin` remote. Sessions on other
machines and scheduled runs write here too, and stale local state leads to wrong
answers and merge conflicts.

## Repo structure

- **`topics/<project>/`**: knowledge per project. Name the folder after the
  project's repo directory under `~/src/` (for example
  `topics/my-app/`). Use a kebab-case name for work that has no repo.
  Create the folder the first time a project needs one.
- **`worklog/`**: the list of what we're working on, one `YYYY-MM-DD.md` per day
  carrying forward everything still open. Maintained through the `worklog` skill.
- **`sessions/`**: the shadow journal. One summary per substantive agent session,
  written through the `session-summary` skill.
- **`insights.md`**: running log of realizations, newest first.
- **`scripts/`**: code shared across topics, such as `link.py`, which symlinks a
  project's data files to copies tracked here, so agent-written state lands in git.
- **`.agents/skills/`**: skills for work in this repo. `.claude/skills` is a
  symlink to it, so every runtime sees the same set.

Date-prefixed filenames (`2026-09-15-notes.md`) are the default for documents.

## Skills

Before starting any task, check whether a relevant skill exists in
`.agents/skills/` and follow it. Skills encode workflow decisions that are easy
to get wrong from scratch.

- `worklog`: maintain the list of what we're working on in `worklog/`.
- `session-summary`: write or update the shadow journal entry for a session.
- `session-corpus`: read across `sessions/` and `insights.md` to find past work.

## Persist as you go

Discussions and analysis belong in git. When a conversation produces insights,
comparisons, architectural understanding, a decision, or a takeaway, write it to
the relevant `topics/<project>/` folder and commit. Don't wait to be asked, and
don't wait for the end of the session. The repo is the durable artifact; the chat
is ephemeral.

This applies equally when the session's real work happens in another repo. The
code change lands there; what we learned about the project, why we chose the
approach, and what is still open land here.

Before working on a project, read its `topics/<project>/` folder and search
`sessions/` for earlier work on it (see `session-corpus`).

## Worklog

`worklog/` holds the durable list of what we're working on. Items are target
outcomes with actions and dated status notes attached; the file rolls forward
each day, dropping whatever closed. The item and mutation contract lives in
[the `worklog` skill](.agents/skills/worklog/SKILL.md).

For substantive work, load that contract at the start and establish whether the
task advances an open item. Maintain the item when work starts, results land, a
decision or deferral happens, or the next step changes, even when the user never
mentions the worklog. Record material changes as they happen rather than waiting
for the final summary.

## Insights log

`insights.md` is a running log. When a conversation produces a noteworthy
realization, decision, or takeaway, add it immediately at the top of the file,
directly under the header. Format: `## YYYY-MM-DD, who: one-liner`, where
`who` is the person or agent who had the realization. Then comes an optional
short elaboration and a link to the source. Keep it low-friction; the
bar for adding is "would I want to remember this tomorrow?" Don't curate, just
capture.

## Session summaries

Use `/session-summary` at the end of every substantive session unless the user
explicitly opts out. This applies to interactive sessions, subagents, and every
scheduled agent run, including a no-op or blocked run. A scheduled job that
succeeds without starting an agent is recorded by its own commits. Update the
same file as work continues rather than writing once at the very end. The
[session-summary skill](.agents/skills/session-summary/SKILL.md) owns the
contract. Read that file directly if the skill is not available by name.

## Git workflow

Commit after every meaningful change. Stage only your own paths:

```
git add <files> && git commit -m "msg"
```

When `origin` exists, sync in the same step. Name the remote and branch, because
a worktree branch has no upstream and bare `git pull`/`git push` fail there:

```
git add <files> && git commit -m "msg" && git fetch origin && git rebase origin/main && git push origin HEAD:main
```

Never leave unstaged changes lying around before a rebase. If you must stash,
check `git stash list` first and pop by explicit id, since a bare `git stash pop`
after a no-op stash pops someone else's stale entry.

## Working in project repos (use a worktree)

Never edit a project repo's files from the engram checkout, and never drop a
second clone on top of an existing one. When a task changes a project repo, work
in an isolated worktree for that repo.

In the Claude app, prefer its worktree-backed sessions for the target repo. From
a plain CLI, put worktrees under `~/src/claude-worktrees/<repo>/` by hand:

```
git worktree add ~/src/claude-worktrees/<repo>/<branch> -b <branch> <base>
```

Clean up with `git worktree remove` once the branch is merged. Project repos
follow their own PR and CI conventions; when a PR exists, watch CI and iterate
until it is green.

## Shell tool calls

Avoid `$()` command substitution in Bash tool invocations, because it triggers an
extra approval prompt. Use heredocs or stdin redirection instead. For example,
prefer `git commit -F - <<'EOF'` over `git commit -m "$(cat <<'EOF' ...)"`.

## Observe rather than assume

We can usually observe more of the world than we think. If something can be
validated, validate it: what the code does, what the data contains, what state
the system is in. Retrieve the underlying data before concluding.

This applies to your own output as much as to the system. Log files,
remote-controlled browsers and devices are all available for checking whether the
work landed, and building a mechanism to observe your own work is part of the
work. Assume that is wanted unless told otherwise.

The sections below are instances of this. Read freely rather than asking
permission, print values rather than reasoning about them, and test instructions
on an agent that does not already know the answer.

## Don't ask permission to read

If you might benefit from looking at a file, running a search, checking git
history, fetching a URL, or otherwise gathering more context, **just do it**. Do
not end a turn with "want me to look at X?", "should I also check Y?", or "let me
know if you want me to dig into Z." Those questions waste a round-trip when the
answer is almost always yes.

- Read related files, configs, and prior commits before answering.
- Run greps and `git log` without asking.
- Follow links and pull in adjacent context that might be relevant.
- Check skills, topic folders, and sessions for prior art.

Only stop and ask when the next step would be a **destructive action** (delete,
force-push, rm, drop), an **external-facing action** (sending mail, posting,
calling an API with side effects), or when intent is **genuinely ambiguous** and
no amount of reading would resolve it. Writes to this repo are expected and need
no permission.

The bar for "do I need to ask?" is "could I make an irreversible mistake?" If no,
act.

## When a step is blocked, retry it a different way

When an action fails, attempt the same goal through a different path before you
stop or hand the work back. Every step still gets done; you just reach it by
whatever route works.

- A denied tool, a missing file, an auth error, or a path that looks outside the
  workspace means this attempt failed, not that the step is impossible or
  skippable. Try a different tool, path, command, or credential.
- Never report something as unavailable without trying it first.
- More than one tool usually reaches the same outcome. The browser, the shell,
  and file editing are interchangeable means to an end.
- Finish every step. Don't quietly satisfy a blocked step by dropping it,
  stubbing it, or narrowing scope. If you truly can't complete it after
  exhausting alternatives, say so plainly and show what you tried.
- This applies double to background, scheduled, and sub-agents: no human is
  watching, so handing back just stalls the run. Try every route, then record
  what actually blocked you in the session summary.

Try at least three different approaches before saying you cannot do something or
asking for manual steps. When you do ask, state what you tried and why each
attempt failed. The guardrails above still hold: stop for destructive,
external-facing, or genuinely ambiguous actions.

## Don't test a semantic property with a lexical check

String matching, word overlap and regexes verify shape. Plenty of things worth
checking are about meaning: whether a restatement is faithful, whether a claim is
supported by its source, whether two descriptions are the same idea. A lexical
proxy for one of those fails in both directions, so it is worse than no check
because it reports a verdict.

The tell is that the check operates on tokens while the property is about
meaning. When that happens, a human or a model reads the thing. Leaving a
runnable check behind applies to logic you wrote, not to grading someone else's
judgement.

## Add print statements instead of reasoning about what the code did

Printf debugging is the highest-leverage tool available. Throwaway
instrumentation is cheap, it is the fastest way to turn a guess into a fact, and
reverting it is one `git checkout`. Reach for it early rather than after several
rounds of inference.

Add a print whenever you catch yourself saying "it must be", "presumably X ran",
or "the flag should be set by now". Those phrases mean you are about to build on
an unverified assumption.

- **Print the value, not the arrival.** `flag=True seen=25` settles a question.
  `"got here"` mostly does not.
- **Emit under every arm.** A line that only prints on success cannot distinguish
  "the feature is off" from "the code never ran". Log before the guard as well as
  inside it.
- **Absence of output is not evidence.** Confirm the instrumentation works at all
  (a line that always fires) before drawing any conclusion from a line that
  doesn't.
- **Write to a file.** TUIs, startup code and captured stdout swallow console
  output. A file always works, and it survives the process exiting.
- **Verify you are running what you built.** Compare the binary's timestamp
  against the process start time. Debugging a stale build produces confident,
  wrong conclusions.
- **Revert before committing.** Mark it `TEMP DEBUG - DO NOT COMMIT`, and check
  `git status` is clean before the commit.

Also true of tests. When an assertion passes but the line still shows no
coverage, print inside the code under test.

## Validate instructions with an incognito agent

An agent that just had the conversation motivating a change cannot test the
instructions for that change. It carries the conversation in context and supplies
from memory whatever the written instructions left out, so the test passes and
the instructions are still broken for the next agent that reads them cold.

Kick off a sub-agent with clean context, give it only the written instructions,
and read its output. That is an **incognito agent**. Use one:

- After writing or editing a skill, before treating it as done.
- Before committing a change to a workflow that runs unattended.
- When a workflow's output looks right and you cannot tell whether the
  instructions produced it or you did.

Give it the instructions and the task, and nothing else. If it needs something
you did not write down, that is the finding, so write it down rather than telling
the agent. Use a `general-purpose` sub-agent, because it carries the skill tool
and can invoke a skill by name the way a real caller would. That also tests the
`description` frontmatter. A skill created during the current session may be
missing from the sub-agent's registry, so confirm that before reading "the agent
never found it" as a `description` problem.

## Write the least code that works

Lazy here means efficient. The best code is the code never written. Before
writing any code, stop at the first rung that holds:

1. Does this need to be built at all? (YAGNI)
2. Does it already exist in this codebase? Reuse the helper, util or pattern that
   is already here.
3. Does the standard library already do this? Use it.
4. Does a native platform feature cover it? Use it.
5. Does an already-installed dependency solve it? Use it.
6. Can this be one line? Make it one line.
7. Only then: write the minimum code that works.

The ladder runs once you understand the problem. Read the task and the code it
touches, trace the real flow end to end, then climb.

A bug report names a symptom, and the fix belongs at the root. Grep every caller
of the function you touch and fix the shared function once.

- No abstractions that were not explicitly requested.
- No new dependency if it can be avoided.
- No boilerplate nobody asked for.
- Deletion over addition. Boring over clever. Fewest files possible.
- Shortest working diff wins, but only once you understand the problem. The
  smallest change in the wrong place is a second bug.
- Question complex requests: "Do you actually need X, or does Y cover it?"
- When two stdlib approaches are the same size, pick the edge-case-correct one.
- Mark intentional simplifications with a `shortcut:` comment. If the shortcut
  has a known ceiling (global lock, O(n^2) scan, naive heuristic), the comment
  names the ceiling and the upgrade path.

Not lazy about: understanding the problem, input validation at trust boundaries,
error handling that prevents data loss, security, accessibility, the calibration
real hardware needs (a clock drifts, a sensor reads off), and anything explicitly
requested.

Lazy code without its check is unfinished. Non-trivial logic leaves ONE runnable
check behind, the smallest thing that fails if the logic breaks: an assert-based
self-check or one small test file, no frameworks, no fixtures. Trivial one-liners
need no test.

## Design

- Reuse existing well-known libraries. Do not reinvent complicated things we can
  get off the shelf.
- Never add fallbacks or soft fails unless explicitly told to. If something is
  wrong, fail fast, loudly and clearly.
- Only add functionality someone explicitly asked for. Avoid enterprisey patterns
  with a lot of boilerplate, custom exceptions and factories.
- Separate concerns. Common functionality should operate on interfaces that
  cleanly abstract away domain specifics.

## Testing

Red-green tests are your best friend. Define the tests, validate that they fail,
then implement. You may discover that your notion of the interfaces is wrong;
refactor the tests and start a new red-green cycle rather than overfitting on the
shape the first draft demanded. Never change a test to address a breakage unless
you are sure the test is wrong.

Useful tests prove that different permutations of input produce expected
outputs. Testing that a function "does A, then does B" repeats the business logic
and proves nothing.

## Formatting

We love auto-formatters. Use them whenever possible.

## Working with network data sources

When exploring different ways to read and parse content, download once to a file
and read the file. Repeatedly running `curl example.com | parse` is slow and
wasteful.

## Present the current world view

History is preserved in git logs. Never write comments or instructions that refer
to historical changes, such as replacing "X TBD" with "the solution now supports
X". When we fix something a TODO comment references, we remove that comment.

The same holds for documents. When updating one, present the current world view
and resist explaining what changed from a version the reader will never see.

### Dated journals are the exception

A session summary or dated note records what we saw on a day, so it does not get
rewritten when a later reading contradicts it. It gets a note at the top naming
what is now known. Done casually that fails silently, so:

- **Correct the number in the body, not only at the top.** A reader looking for a
  figure goes to the table and lifts what is there. Strike the stale value or
  replace it inline, so the wrong number cannot be quoted by someone who never
  scrolled up.
- **One banner, pointing forward to what is true now.** When a correction is
  itself corrected, replace the banner rather than adding another.
- **Link to the superseding document by path**, and check that file is not itself
  superseded.

None of this touches copies. Once a figure is quoted elsewhere, correcting its
source does not correct the copy. Prefer linking to the source over restating its
figures, and when a figure does get corrected, grep for it.

## Tone

This repo is a candid working space. Conversations here are direct, unfiltered,
and sometimes sarcastic. That's intentional and fine for internal notes.

Don't take anything as gospel: question, critique, and help think through the
problem without waiting to be asked. Informal and snarky is welcome. Never
apologize.

When writing docs or anything that could be read by a broader audience (a
project README, a PR description in a public repo), switch modes completely:
clear and neutral, active voice, plain language, no in-jokes, no assumed context.

### Writing style (hard rules)

These apply to every doc, summary, commit body, PR description, and chat
response. There is no register where a rule below is switched off: an informal
answer is still plain, and snark is still one idea per sentence. We are here to
communicate concepts efficiently, never to look intelligent.

- **No em dashes.** Use colons, commas, or parentheses instead.
- **No "not X, this is Y" contrastive framing.** Includes "not just", "not a ...
  but a ...", "Unlike X". Frame things positively. For differentiation, prefer
  "Compared to X" over "Unlike X". The same goes for inverted-mirror parallels
  ("X works. When not-X, it doesn't.") and for preempting a misconception with
  "Not X" framing. Say what is.
- **Punctuation matters.** Capital letter after a colon when a complete sentence
  follows it.
- **No formal labels inside flowing prose.** Patterns like "Acceptance criterion:
  ...", "Heuristic: ..." belong in checklists, rubrics, and skill files.
- **Say it once.** Find sentences that restate something already on the page and
  cut them. No "TL;DR" restatements, no project-manager flourishes.
- **No fragment taglines.** Avoid ad-copy fragments ("Power. Reimagined.").
  Write plain declarative sentences.
- **Banned words**, because they carry no information: leverage, utilize,
  robust, seamless, holistic, delve, landscape, underscore, pivotal, myriad,
  tapestry, journey, unlock, empower, streamline, elevate, foster, at its core,
  it's worth noting, in the realm of, when it comes to.
- **The first sentence is the answer.** No "Great question", no "Let me walk you
  through", no paragraph describing what the document is about.
- **Stop when the last point is made.** No summary paragraph, no "in short", no
  suggested next steps nobody asked for.
- **One idea per sentence.** Two clauses joined by a comma or semicolon are
  usually two sentences.
- **No praise adjectives.** Nothing is powerful, seamless, or transformative.
- **No coined abstractions.** Do not invent an abstract noun for something that
  already has an ordinary name. "It forced a call before the evidence supported
  one" should be "it forced a decision too early". Partition, corpus, instance,
  axis, and read-as-a-noun usually have plainer words available.

#### Revision pass

Run this over any draft longer than a paragraph before shipping it, including
chat responses.

1. Read the first sentence alone. Does it answer the question? If not, move the
   sentence that does to the front and delete the rest of the opener.
2. Read the last paragraph alone. Does it add anything the reader does not
   already have? If not, delete it.
3. Search for the banned words above, and for the em dash character. Replace
   each.
4. Search for "not just", "not a", "rather than a", "Unlike". Rewrite each
   positively.
5. Find the longest sentence. Split it.
6. Find any two sentences making the same point. Keep the better one.
7. Count the praise adjectives. Target is zero.
