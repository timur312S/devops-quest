#!/usr/bin/env python3
"""Rebuild derived learning overlays from authored translations; never translate by guessing.

Run from any directory after all 90 chapters-en files have been authored. The
manual screen-text.en.json dictionary and chapter translations are inputs only.
All inputs are validated before generated scenario copy or SVG files are written.
Commands, JSON configurations, checker conditions and source illustrations are
never modified. English scenario copy follows the same diagnostic paragraphs as
its Russian source, including the stated limits of external evidence.
"""
import html
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent.parent
CYRILLIC = re.compile(r"[А-Яа-яЁё]")


def read(path):
    return json.loads((ROOT / path).read_text())


phases = read("docs/curriculum/90-day-blueprint.json")["phases"]
russian = {}
english = {}
for phase in phases:
    for target, folder in [(russian, "chapters"), (english, "chapters-en")]:
        for lesson in read(f"src/week/{folder}/{phase['id']}.json"):
            if lesson["day"] in target:
                raise ValueError(f"Duplicate translated lesson: {lesson['day']}")
            target[lesson["day"]] = lesson
if set(russian) != set(range(1, 91)) or set(english) != set(russian):
    raise ValueError("All 90 Russian and English lessons are required; no files updated")

overrides = read("src/learning/scenario-overrides.en.json")
copies = {}
for source in read("src/curriculum/scenarios.json"):
    day = source["day"]
    ru = russian[day]["sections"][2]["body"]
    en = english[day]["sections"][2]["body"]
    override = overrides.get(str(day))
    if override:
        if override["sourceReason"] != source["reason"] or override["sourceEvidence"] != source["evidence"]:
            raise ValueError(f"Day {day}: manual source mapping changed; review translation")
        reason, evidence = override["reason"], override["evidence"]
    else:
        if ru[0] != source["reason"] or not ru[1].startswith(source["evidence"]):
            raise ValueError(f"Day {day}: diagnostic paragraph mapping changed; review manually")
        reason, evidence = en[:2]
    if not reason.strip() or not evidence.strip() or CYRILLIC.search(reason + evidence):
        raise ValueError(f"Day {day}: complete English diagnostic copy is required")
    copies[str(day)] = {"reason": reason, "evidence": evidence}
if len(copies) != 72:
    raise ValueError("Expected exactly 72 configuration scenarios")

outputs = {
    ROOT / "src/learning/scenario-copy.en.json": json.dumps(copies, ensure_ascii=False, indent=2) + "\n"
}
dictionary = read("src/learning/screen-text.en.json")
for source in sorted((ROOT / "public/illustrations").glob("*.svg")):
    def translate_text(match):
        text = html.unescape(match[2])
        if CYRILLIC.search(text) and text not in dictionary:
            raise ValueError(f"Missing illustration translation in {source.name}: {text}")
        return match[1] + html.escape(dictionary.get(text, text), quote=False) + match[3]

    translated = re.sub(r"(<text\b[^>]*>)(.*?)(</text>)", translate_text, source.read_text())
    if CYRILLIC.search(translated):
        raise ValueError(f"Untranslated SVG content in {source.name}")
    outputs[ROOT / "public/illustrations-en" / source.name] = translated

for path, text in outputs.items():
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text)
print(f"Built {len(copies)} English scenario overlays and {len(outputs) - 1} English SVG illustrations")
