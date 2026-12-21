#!/usr/bin/env node
// Self-check for carry-forward.mjs. Runs on assertions only; no framework.
// node .agents/skills/worklog/scripts/carry-forward.selfcheck.mjs

import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dropClosed, retitle, localToday, carryForward } from "./carry-forward.mjs";

const log = (name) => console.log(`ok - ${name}`);

// A closed item leaves with its indented notes; the open one keeps its notes.
{
  const src = [
    "## To do",
    "",
    "- [x] ~~Talk to Alice~~ done 2026-07-31.",
    "    > Agenda: roadmap.",
    "    > Venue: cafe.",
    "- [ ] Ping Bob and Carol.",
    "    > Draft: invite.",
    "",
  ].join("\n");
  const { text, dropped } = dropClosed(src);
  assert.equal(dropped, 1);
  assert.ok(!text.includes("Alice"), "closed item still present");
  assert.ok(!text.includes("roadmap"), "closed item's note still present");
  assert.ok(text.includes("Ping Bob and Carol"), "open item was dropped");
  assert.ok(text.includes("Draft: invite"), "open item's note was dropped");
  log("closed item leaves with its notes, open item survives intact");
}

// An H3 grouping that only held closed items goes away; a mixed one stays.
{
  const src = [
    "## Carried over from previous logs",
    "",
    "### From 2026-05-19",
    "",
    "- [x] ~~Only closed thing~~ done 2026-07-31.",
    "",
    "### From 2026-06-24",
    "",
    "- [x] ~~Closed~~ done 2026-07-31.",
    "- [ ] Still open.",
    "",
  ].join("\n");
  const { text } = dropClosed(src);
  assert.ok(!text.includes("From 2026-05-19"), "emptied heading survived");
  assert.ok(text.includes("From 2026-06-24"), "mixed heading was removed");
  assert.ok(text.includes("## Carried over from previous logs"), "H2 was removed");
  assert.ok(!/\n\n\n/.test(text), "blank-line runs were not collapsed");
  log("emptied H3 groupings are pruned, mixed ones and H2s are kept");
}

// H2 sections stay even when emptied, because they are the file's skeleton.
{
  const { text } = dropClosed("## Done recently\n\n- [x] ~~Shipped~~ done 2026-07-27.\n\n## To do\n\n- [ ] Open.\n");
  assert.ok(text.includes("## Done recently"), "H2 skeleton was removed");
  assert.ok(!text.includes("Shipped"), "closed item survived");
  log("emptied H2 sections are kept as skeleton");
}

// A closed parent takes its nested children; nesting alone is not a drop.
{
  const src = "- [x] ~~Parent~~ done.\n    - [ ] Child.\n- [ ] Sibling.\n    - [x] ~~Nested closed~~ done.\n";
  const { text, dropped } = dropClosed(src);
  assert.equal(dropped, 2);
  assert.ok(!text.includes("Child"), "child of closed parent survived");
  assert.ok(text.includes("Sibling"), "open parent was dropped");
  assert.ok(!text.includes("Nested closed"), "nested closed item survived");
  log("closed parents take their children; nested closed items drop alone");
}

// A blank line inside a closed item's body is still part of the item. Closing
// an item prepends a "Closed:" stamp, which can wrap the title and leave a
// blank line behind; stopping the block there drops the bullet alone and
// orphans the body onto the item above, where it reads as that item's status.
{
  const src = [
    "- [ ] Open item.",
    "  > Its note.",
    "- [x] Closed item.",
    "",
    "  > Closed 2026-09-04: done.",
    "  >",
    "  > Was: the original body.",
    "",
    "- [ ] Next item.",
    "",
  ].join("\n");
  const { text, dropped } = dropClosed(src);
  assert.equal(dropped, 1);
  assert.ok(!text.includes("Closed item."), "closed bullet survived");
  assert.ok(!text.includes("Closed 2026-09-04"), "closed body orphaned onto the item above");
  assert.ok(!text.includes("Was: the original body"), "closed body orphaned onto the item above");
  assert.ok(text.includes("Its note."), "open item's note was dropped");
  assert.ok(text.includes("Next item."), "following item was dropped");
  log("a blank line inside a closed item's body does not orphan its notes");
}

// Nothing closed means nothing changes.
{
  const src = "# 2026-08-05 Work Log\n\n## To do\n\n- [ ] One.\n    > note\n";
  const { text, dropped } = dropClosed(src);
  assert.equal(dropped, 0);
  assert.equal(text, src.replace(/\n$/, "\n"));
  log("a log with no closed items is unchanged");
}

// Retitle rewrites only the H1.
{
  const out = retitle("# 2026-08-04 Work Log (+ open items from previous days)\n\n## To do\n\n- [ ] # not a heading\n", "2026-08-05");
  assert.ok(out.startsWith("# 2026-08-05 Work Log (+ open items from previous days)"));
  assert.ok(out.includes("- [ ] # not a heading"));
  log("retitle rewrites the H1 and nothing else");
}

// "Today" follows the local calendar, so the roll happens at local midnight
// rather than lagging or leading it by the UTC offset.
{
  const at = (iso, offset) => localToday(new Date(iso), offset);
  assert.equal(at("2026-08-07T22:16:00Z", -120), "2026-08-08"); // UTC+2, past local midnight
  assert.equal(at("2026-08-08T01:30:00Z", 300), "2026-08-07"); // UTC-5, still yesterday
  assert.equal(at("2026-08-08T12:00:00Z", 0), "2026-08-08"); // UTC, unambiguous
  assert.equal(at("2026-08-07T14:45:00Z", -765), "2026-08-08"); // UTC+12:45, Chatham
  log("today follows the local calendar across the UTC-offset boundary");
}

// A worklog rolled from a machine one timezone ahead is the current log, not
// an error. A week ahead is a broken clock and still fails.
{
  const dirWith = (...days) => {
    const dir = mkdtempSync(join(tmpdir(), "worklog-"));
    for (const d of days) writeFileSync(join(dir, `${d}.md`), `# ${d} Work Log\n\n## To do\n\n- [ ] Open.\n`);
    return dir;
  };

  const ahead = carryForward(dirWith("2026-08-07", "2026-08-08"), "2026-08-07");
  assert.equal(ahead.status, "current");
  assert.ok(ahead.file.endsWith("2026-08-08.md"), "returned the stale day rather than the newest log");

  assert.throws(() => carryForward(dirWith("2026-08-14"), "2026-08-07"), /is 7 days after/);

  const rolled = carryForward(dirWith("2026-08-06"), "2026-08-07");
  assert.equal(rolled.status, "created");
  assert.equal(rolled.from, "2026-08-06");
  log("a log up to a day ahead is current; further ahead is a broken clock");
}

{
  const open = [
    "- [ ] Keep the chosen work tracked. `provenance:user`",
    "  > Status 2026-09-14: Owner adopted the agent-inferred item. Source: [request](https://example.test/request).",
  ].join("\n");
  const { text } = dropClosed(`${open}\n- [x] Finished candidate. \`provenance:inferred\`\n`);
  assert.equal(text.trim(), open);
  log("tracking provenance and its adoption history survive carry-forward");
}

console.log("all checks passed");
