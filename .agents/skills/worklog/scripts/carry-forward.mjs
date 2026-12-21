#!/usr/bin/env node
// Carry a worklog forward to today.
//
// Copies the newest daily file, retitles it, and drops every closed item
// along with its indented notes. A closed item belongs to the day it was
// closed; that day's file is its permanent record. Today's file carries
// only what is still open, plus whatever gets closed during today.
//
// Usage:
//   node carry-forward.mjs --dir worklog [--date YYYY-MM-DD] [--dry-run]
//
// Exit 0 and writes nothing when today's file already exists.

import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const DAY_FILE = /^(\d{4}-\d{2}-\d{2})\.md$/;
const CHECKED = /^(\s*)- \[[xX]\] /;
const BULLET = /^(\s*)- \[/;
const HEADING = /^(#{1,6})\s/;

const indentOf = (line) => line.match(/^\s*/)[0].length;

// A worklog day is a human day, so "today" is local. Shifting the instant by
// the offset and reading the UTC date avoids depending on ICU locale data,
// which a small-icu Node would silently answer in en-US format.
export const localToday = (d = new Date(), offsetMinutes = d.getTimezoneOffset()) =>
  new Date(d.getTime() - offsetMinutes * 60_000).toISOString().slice(0, 10);

// Item block: the bullet line plus every following line that is indented
// deeper than the bullet. Stops at a heading or a sibling bullet at the same
// or shallower indent. A blank line is not a boundary on its own, because
// markdown lets an item's continuation carry them; the next non-blank line
// decides. Ending the block at the blank would drop the bullet alone and
// leave its notes attached to the item above.
function blockEnd(lines, start) {
  const base = indentOf(lines[start]);
  let end = start;
  for (let i = start + 1; i < lines.length; i++) {
    const l = lines[i];
    if (/^\s*$/.test(l)) continue;
    if (HEADING.test(l)) break;
    if (indentOf(l) <= base) break;
    end = i;
  }
  return end;
}

export function dropClosed(text) {
  const lines = text.split("\n");
  const keep = new Array(lines.length).fill(true);
  let dropped = 0;

  for (let i = 0; i < lines.length; i++) {
    if (!CHECKED.test(lines[i])) continue;
    const end = blockEnd(lines, i);
    for (let j = i; j <= end; j++) keep[j] = false;
    dropped++;
    i = end;
  }

  // Drop headings whose section no longer holds any item. A heading is
  // empty when the next kept line at the same or shallower heading level
  // arrives before any kept bullet.
  const surviving = lines.map((l, i) => (keep[i] ? l : null));
  for (let i = 0; i < lines.length; i++) {
    if (!keep[i]) continue;
    const h = lines[i].match(HEADING);
    if (!h || h[1].length < 3) continue; // keep H1/H2 structure
    let hasItem = false;
    for (let j = i + 1; j < lines.length; j++) {
      if (surviving[j] === null) continue;
      const hh = surviving[j].match(HEADING);
      if (hh && hh[1].length <= h[1].length) break;
      if (BULLET.test(surviving[j])) {
        hasItem = true;
        break;
      }
    }
    if (!hasItem) keep[i] = false;
  }

  const out = [];
  for (let i = 0; i < lines.length; i++) {
    if (!keep[i]) continue;
    const blank = /^\s*$/.test(lines[i]);
    if (blank && /^\s*$/.test(out[out.length - 1] ?? "x")) continue;
    out.push(lines[i]);
  }
  while (out.length > 1 && /^\s*$/.test(out[out.length - 2])) out.splice(out.length - 2, 1);

  return { text: out.join("\n"), dropped };
}

export function retitle(text, date) {
  return text.replace(
    /^# .*$/m,
    `# ${date} Work Log (+ open items from previous days)`,
  );
}

export function carryForward(dir, today) {
  const days = readdirSync(dir)
    .map((f) => f.match(DAY_FILE))
    .filter(Boolean)
    .map((m) => m[1])
    .sort();
  if (days.length === 0) throw new Error(`no YYYY-MM-DD.md files in ${dir}`);

  const newest = days[days.length - 1];
  const target = join(dir, `${today}.md`);

  // The worklog owner's calendar and this machine's clock need not agree: a
  // roll done from UTC+2 lands a day ahead of a UTC box for two hours. That
  // file is already the current log. A larger gap is a broken clock.
  if (newest > today) {
    const daysAhead = (Date.parse(newest) - Date.parse(today)) / 86_400_000;
    if (daysAhead > 1) throw new Error(`newest worklog ${newest} is ${daysAhead} days after ${today}`);
    return { status: "current", file: join(dir, `${newest}.md`), dropped: 0 };
  }

  if (newest === today || existsSync(target)) {
    return { status: "current", file: target, dropped: 0 };
  }

  const source = readFileSync(join(dir, `${newest}.md`), "utf8");
  const { text, dropped } = dropClosed(retitle(source, today));
  return { status: "created", file: target, from: newest, dropped, text };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const arg = (name) => {
    const i = args.indexOf(name);
    return i === -1 ? undefined : args[i + 1];
  };
  const dir = arg("--dir");
  if (!dir) {
    console.error("usage: carry-forward.mjs --dir <worklog dir> [--date YYYY-MM-DD] [--dry-run]");
    process.exit(1);
  }
  const today = arg("--date") ?? localToday();
  const result = carryForward(dir, today);
  if (result.status === "current") {
    console.log(`${result.file} already exists; nothing to carry forward`);
  } else {
    const dry = args.includes("--dry-run");
    if (!dry) writeFileSync(result.file, result.text, "utf8");
    console.log(
      `${dry ? "would write" : "wrote"} ${result.file} from ${result.from}, dropping ${result.dropped} closed item(s)`,
    );
  }
}
