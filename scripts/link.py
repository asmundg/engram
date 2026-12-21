#!/usr/bin/env python3
"""Point a bot's data paths at the copies the engram tracks.

A bot here is any project process that reads and writes its own data files, such
as a scheduled job keeping a JSONL store.

The bot knows nothing about the engram: it opens a path and gets bytes. Keeping
those paths symlinks into the engram is the engram's job, so whatever starts the
bot runs this first rather than waiting for something to notice a broken link.

  link.py --store DIR --live DIR NAME...           ensure the links
  link.py --store DIR --live DIR NAME... --check   report only, change nothing

Each NAME is a file or a directory, whichever exists under --store. Link
directories where agents edit files: the file tools refuse to write through a
symlinked file but work fine inside a symlinked directory.

The one case it refuses is a real path whose content differs from the engram's copy.
That means the bot ran standalone and the histories diverged, and picking a
winner is a judgement call, not a script's.
"""

import argparse
import filecmp
import shutil
import sys
from pathlib import Path


def same(a: Path, b: Path) -> bool:
    if a.is_dir() != b.is_dir():
        return False
    if a.is_file():
        return filecmp.cmp(a, b, shallow=False)
    names = {p.name for p in a.iterdir()}
    if names != {p.name for p in b.iterdir()}:
        return False
    return all(same(a / n, b / n) for n in names)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--store", type=Path, required=True, help="the engram's copy")
    ap.add_argument("--live", type=Path, required=True, help="the bot's data directory")
    ap.add_argument("--check", action="store_true", help="report only, change nothing")
    ap.add_argument("names", nargs="+")
    args = ap.parse_args()
    # A relative target would make each link relative to the live directory.
    args.store = args.store.resolve()
    failed = False

    for name in args.names:
        target, link = args.store / name, args.live / name
        if not target.exists():
            print(f"FAIL: {target} is missing; the engram has no copy to link to.", file=sys.stderr)
            failed = True
            continue

        if link.is_symlink() and link.resolve() == target.resolve():
            print(f"ok: {name}")
            continue

        if link.exists() and not link.is_symlink():
            if not same(link, target):
                print(
                    f"FAIL: {link} is real and differs from the engram's copy.\n"
                    f"      The bot ran standalone and the histories diverged.\n"
                    f"      Diff them, decide which to keep, then rerun.",
                    file=sys.stderr,
                )
                failed = True
                continue
            verb = "replace identical copy"
        elif link.is_symlink():
            verb = "repoint"
        else:
            verb = "create"

        if args.check:
            print(f"FAIL: {name}: would {verb}.", file=sys.stderr)
            failed = True
            continue

        args.live.mkdir(parents=True, exist_ok=True)
        if link.is_symlink() or link.is_file():
            link.unlink()
        elif link.is_dir():
            shutil.rmtree(link)
        link.symlink_to(target)
        print(f"{verb}: {name} -> {target}")

    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
