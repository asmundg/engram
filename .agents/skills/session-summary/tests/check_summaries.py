import datetime
import pathlib
import re
import sys

import yaml


HEADINGS = [
    "Problems we tried to solve",
    "Decisions made",
    "Changes made",
    "New insights",
    "Open threads",
    "Patterns worth noting",
]
FIELDS = {
    "problem", "task_types", "topics", "mode", "session_id", "skills",
    "automation", "host", "timestamp", "satisfaction", "feedback", "feedback_note",
}
TOPICS_DIR = pathlib.Path(__file__).resolve().parents[4] / "topics"


def check(path):
    text = path.read_text(encoding="utf-8-sig")
    match = re.fullmatch(r"---\n(.*?)\n---\n(.*)", text, re.DOTALL)
    assert match, f"{path}: missing frontmatter"
    data = yaml.safe_load(match[1])
    assert isinstance(data, dict) and set(data) == FIELDS, f"{path}: wrong frontmatter fields"
    assert len(yaml.compose(match[1]).value) == len(FIELDS), f"{path}: duplicate frontmatter fields"
    for field in ("problem", "mode", "session_id", "host", "timestamp", "satisfaction", "feedback_note"):
        assert isinstance(data[field], str) and data[field].strip(), f"{path}: {field} must be a nonempty string"
    for field in ("task_types", "topics", "skills", "feedback"):
        assert isinstance(data[field], list), f"{path}: {field} must be a list"
        assert all(isinstance(value, str) and value.strip() for value in data[field]), f"{path}: invalid {field}"
    assert len(data["feedback"]) <= 5, f"{path}: more than five feedback excerpts"
    assert data["mode"] in {"interactive", "scheduled", "subagent", "unknown"}, f"{path}: invalid mode"
    assert data["satisfaction"] in {"positive", "neutral", "negative"}, f"{path}: invalid satisfaction"
    automation = data["automation"]
    assert automation is None or isinstance(automation, str) and automation.strip(), f"{path}: invalid automation"
    assert data["mode"] != "scheduled" or automation is not None, f"{path}: scheduled run needs automation provenance"
    if data["timestamp"] != "unknown":
        assert data["timestamp"].endswith("Z"), f"{path}: timestamp must end in Z"
        stamp = datetime.datetime.fromisoformat(data["timestamp"].replace("Z", "+00:00"))
        assert stamp.utcoffset() == datetime.timedelta(0), f"{path}: timestamp must be UTC"
    body = match[2].strip()
    headings = re.findall(r"^## (.+)$", body, re.MULTILINE)
    assert headings == HEADINGS, f"{path}: wrong section headings or order"
    blocks = re.split(r"^## .+$", body, flags=re.MULTILINE)
    assert all(block.strip() for block in blocks[1:]), f"{path}: empty section"
    provenance = " ".join(line.removeprefix("> ").strip() for line in blocks[0].strip().splitlines())
    skills = ", ".join(f"`{skill}`" for skill in data["skills"]) or "`none`"
    source = f"`{automation}` / {skills}" if automation is not None else skills
    expected = f"Run: {data['mode']} {source} on {data['host']} at {data['timestamp']}."
    assert body.startswith("> Run: "), f"{path}: provenance must open the body"
    assert provenance == expected, f"{path}: frontmatter and provenance disagree"
    missing = [topic for topic in data["topics"] if not (TOPICS_DIR / topic).is_dir()]
    assert not missing, f"{path}: no topics/ folder for {missing}"
    print(f"PASS {path.name}")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        raise SystemExit("Usage: python check_summaries.py <summary.md> [<summary.md> ...]")
    for argument in sys.argv[1:]:
        check(pathlib.Path(argument))
