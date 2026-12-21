#!/usr/bin/env python3
"""Self-check for link.py. Run it directly: python3 scripts/test_link.py

The branches that matter are the diverged ones: replacing a real file or
directory holding data the engram has never seen would destroy the only copy.
"""

import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

LINK = Path(__file__).resolve().parent / "link.py"
NAMES = ("store.jsonl", "analysis")


def run(root: Path, *args: str) -> subprocess.CompletedProcess:
    return subprocess.run(
        [sys.executable, str(LINK), "--store", str(root / "engram"), "--live", str(root / "bot"),
         *args, *NAMES],
        capture_output=True, text=True,
    )


def fresh(root: Path) -> tuple[Path, Path]:
    for d in ("engram", "bot", "stale"):
        shutil.rmtree(root / d, ignore_errors=True)
    engram, bot = root / "engram", root / "bot"
    (engram / "analysis").mkdir(parents=True)
    bot.mkdir()
    (engram / "store.jsonl").write_text("canonical\n")
    (engram / "analysis" / "a.json").write_text("{}\n")
    return engram, bot


def linked(bot: Path, engram: Path, name: str) -> bool:
    return (bot / name).is_symlink() and (bot / name).resolve() == (engram / name).resolve()


with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)

    engram, bot = fresh(root)
    assert run(root).returncode == 0
    assert all(linked(bot, engram, n) for n in NAMES)
    assert run(root).returncode == 0, "not idempotent"
    assert run(root, "--check").returncode == 0

    # Identical real copies are safe to replace, but --check must not touch them.
    engram, bot = fresh(root)
    (bot / "store.jsonl").write_text("canonical\n")
    shutil.copytree(engram / "analysis", bot / "analysis")
    assert run(root, "--check").returncode == 1
    assert not (bot / "store.jsonl").is_symlink() and not (bot / "analysis").is_symlink()
    assert run(root).returncode == 0
    assert all(linked(bot, engram, n) for n in NAMES)

    # A diverged file survives untouched.
    engram, bot = fresh(root)
    (bot / "store.jsonl").write_text("canonical\nrow the engram has never seen\n")
    result = run(root)
    assert result.returncode == 1 and "diverged" in result.stderr
    assert (bot / "store.jsonl").read_text().endswith("never seen\n")

    # A diverged directory survives untouched, whether it gained a file or changed one.
    for mutate in (lambda d: (d / "b.json").write_text("new\n"),
                   lambda d: (d / "a.json").write_text("edited\n")):
        engram, bot = fresh(root)
        shutil.copytree(engram / "analysis", bot / "analysis")
        mutate(bot / "analysis")
        assert run(root).returncode == 1
        assert not (bot / "analysis").is_symlink(), "diverged directory was replaced"

    # A link left pointing at a removed worktree gets repointed.
    engram, bot = fresh(root)
    (bot / "store.jsonl").symlink_to(root / "stale" / "store.jsonl")
    assert run(root).returncode == 0
    assert linked(bot, engram, "store.jsonl")

    # A relative --store still yields links that resolve from the live directory.
    engram, bot = fresh(root)
    rel = subprocess.run(
        [sys.executable, str(LINK), "--store", "engram", "--live", str(bot), *NAMES],
        capture_output=True, text=True, cwd=root,
    )
    assert rel.returncode == 0, rel.stderr
    assert all(linked(bot, engram, n) and (bot / n).exists() for n in NAMES), "relative links dangle"

    # No copy in the engram is a failure, not a silent skip.
    engram, bot = fresh(root)
    (engram / "store.jsonl").unlink()
    assert run(root).returncode == 1

print("PASS test_link.py")
