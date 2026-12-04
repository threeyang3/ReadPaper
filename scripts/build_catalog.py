#!/usr/bin/env python3
"""Build the paper catalog and a common reading view without modifying source records."""
from __future__ import annotations

import argparse
from datetime import datetime
import hashlib
import json
import math
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
SECTION_NAMES = ("problem", "contributions", "method", "experiments", "results", "limitations")
PORTABLE_UID_RE = re.compile(r"(?:url:[0-9a-f]{16}|local:[0-9a-f]{8}-[0-9a-f]{4}-[45][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})")
WEB_PROVIDERS = {"chatgpt-web", "gemini-web", "deepseek-web"}


def _relative_file(base: Path, value: str) -> Path:
    if (not isinstance(value, str) or not value or "\\" in value or ":" in value
            or any(part in ("", ".", "..") for part in value.split("/"))):
        raise ValueError(f"Unsafe relative archive path: {value!r}")
    path = (base / value).resolve()
    path.relative_to(base.resolve())
    return path


def _object(path: Path) -> dict:
    value = json.loads(path.read_text(encoding="utf-8-sig"))
    if not isinstance(value, dict):
        raise ValueError(f"Expected a JSON object: {path}")
    return value


def _hash(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _pdf_hash(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        if stream.read(5) != b"%PDF-":
            raise ValueError(f"Corrupt PDF: {path}")
        stream.seek(0)
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def _valid_hash(value) -> bool:
    return isinstance(value, str) and re.fullmatch("[0-9a-f]{64}", value) is not None


def _version(value) -> int | None:
    if type(value) is int and value > 0:
        return value
    if isinstance(value, str) and re.fullmatch(r"v?[1-9]\d*", value):
        return int(value.removeprefix("v"))
    return None


def _timestamp(value) -> bool:
    if not isinstance(value, str) or "T" not in value.upper():
        return False
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00")).utcoffset() is not None
    except ValueError:
        return False


def _historical_name(value):
    if not isinstance(value, str) or value.strip().casefold() in {"", "unknown", "未知"}:
        return None
    return value


def _entry(root, path, uid, kind, digest, sections, *, provider=None, model=None,
           analyzed_at=None, source_version=None, pdf_sha256=None):
    return {
        "paper_uid": uid, "kind": kind, "path": path.relative_to(root).as_posix(),
        "sha256": digest, "provider": provider, "model": model,
        "analyzed_at": analyzed_at, "source_version": source_version,
        "pdf_sha256": pdf_sha256, "sections": sections,
    }


def _sections(value: dict) -> list[dict]:
    if not isinstance(value, dict) or set(value) != set(SECTION_NAMES):
        raise ValueError("Expected the six PaperFlow analysis sections")
    result = []
    for name in SECTION_NAMES:
        body = value[name]
        if name == "contributions":
            if not isinstance(body, list) or any(not isinstance(x, str) for x in body):
                raise ValueError("Expected a list of contributions")
            body = "\n".join(f"- {line}" for line in body)
        if not isinstance(body, str):
            raise ValueError(f"Invalid section text: {name}")
        result.append({"heading": name, "text": body})
    return result


def _validate_web_body(body: dict) -> list[dict]:
    # Field and range contract of PaperFlow's paper-analysis-v3 structured reply.
    if not isinstance(body, dict) or body.get("ai_analysis_status") != "complete":
        raise ValueError("Expected a complete web analysis")
    strings = ("relevance_reason", "topic_primary", "novelty_reason", "completeness_reason",
               "reproducibility_reason", "recommendation", "summary_short")
    lists = ("topics", "method_family", "task_types", "robot_platforms", "datasets", "baselines")
    ranges = {"relevance_score": (0, 5), "novelty_confidence": (0, 1),
              "completeness_confidence": (0, 1), "reproducibility_confidence": (0, 1),
              "overall_score": (None, None), "overall_confidence": (0, 1)}
    integers = {"novelty_score": (1, 5), "completeness_score": (1, 5),
                "reproducibility_score": (1, 5), "estimated_reading_priority": (0, 5)}
    enums = {"difficulty": ("easy", "medium", "hard"), "math_level": ("low", "medium", "high"),
             "code_level": ("low", "medium", "high")}
    fields = {*strings, *lists, *ranges, *integers, *enums, "analysis_status"}
    if set(body) != {"sections", *("ai_" + name for name in fields)}:
        raise ValueError("Unexpected or missing web analysis fields")
    for name in strings:
        if not isinstance(body["ai_" + name], str):
            raise ValueError(f"Expected text for {name}")
    for name in lists:
        values = body["ai_" + name]
        if not isinstance(values, list) or any(not isinstance(x, str) for x in values):
            raise ValueError(f"Expected a text list for {name}")
    for name, (low, high) in {**ranges, **integers}.items():
        value = body["ai_" + name]
        if (type(value) not in (int, float) or not math.isfinite(value)
                or (name in integers and int(value) != value)
                or (low is not None and not low <= value <= high)):
            raise ValueError(f"Invalid score for {name}")
    for name, choices in enums.items():
        if body["ai_" + name] not in choices:
            raise ValueError(f"Invalid {name}")
    return _sections(body["sections"])


def _web_entry(root, path, paper, declared_hash):
    packet = _object(path)
    fields = {"protocol", "paper_uid", "source_version", "pdf_sha256", "prompt_version",
              "provider", "model", "producer", "analyzed_at", "analysis"}
    if set(packet) != fields or packet.get("protocol") != "paperflow.web-analysis.v1":
        raise ValueError(f"Invalid web analysis envelope: {path}")
    provider, model = packet["provider"], packet["model"]
    if (packet["paper_uid"] != paper["paper_uid"] or provider not in WEB_PROVIDERS
            or path.stem != provider or packet["prompt_version"] != "paper-analysis-v3"
            or packet["producer"] not in ("gpt-pro", "web-session")
            or type(packet["source_version"]) is not int or packet["source_version"] < 1
            or not _valid_hash(packet["pdf_sha256"]) or not _timestamp(packet["analyzed_at"])
            or not isinstance(model, str) or not 1 <= len(model.strip()) <= 200
            or not model.strip().isprintable()
            or model.strip().casefold() in {"unknown", "未知", "latest", "最新", "auto", "自动"}):
        raise ValueError(f"Web analysis has an invalid identity: {path}")
    # An earlier paper version can have a genuine historical analysis. A packet
    # claiming the local archived version must identify those exact PDF bytes.
    known_hash = paper["pdf_sha256"] or declared_hash
    version = _version(paper["arxiv_version"])
    if paper["arxiv_version"] is None and PORTABLE_UID_RE.fullmatch(paper["paper_uid"]):
        version = 1
    if (_valid_hash(known_hash) and version == packet["source_version"]
            and packet["pdf_sha256"] != known_hash):
        raise ValueError(f"Web analysis PDF hash disagrees with the archived version: {path}")
    return _entry(root, path, paper["paper_uid"], "web-analysis",
                  _hash(path.read_bytes().replace(b"\r\n", b"\n")), _validate_web_body(packet["analysis"]),
                  provider=provider, model=model.strip(), analyzed_at=packet["analyzed_at"],
                  source_version=packet["source_version"], pdf_sha256=packet["pdf_sha256"])


def _feed_entries(root, folder, uid, metadata):
    records = metadata.get("feed_records", [])
    if not isinstance(records, list):
        raise ValueError(f"Invalid feed_records for {uid}")
    raw, items, seen = [], [], set()
    for ref in records:
        path = _relative_file(folder, ref["path"])
        kind = ref["kind"]
        if (kind not in {"raw", "analysis", "community"} or path.suffix != ".json"
                or not path.is_relative_to(folder / "records") or path in seen):
            raise ValueError(f"Invalid or duplicate feed record: {path}")
        seen.add(path)
        digest = _hash(path.read_bytes())
        if digest != ref["sha256"]:
            raise ValueError(f"Feed record checksum mismatch: {path}")
        data = _object(path)
        if data.get("paper_uid") != uid:
            raise ValueError(f"Feed record UID mismatch: {path}")
        if kind == "raw":
            raw.append(data)
        else:
            items.append((path, digest, kind, data))
    entries = []
    for path, digest, kind, data in items:
        if kind == "community":
            anchor = data.get("anchor") or {}
            if not isinstance(data.get("body"), str):
                raise ValueError(f"Invalid community record: {path}")
            entries.append(_entry(root, path, uid, "community", digest,
                                  [{"heading": data["kind"], "text": data["body"]}],
                                  analyzed_at=data["created_at"] if _timestamp(data.get("created_at")) else None,
                                  source_version=_version(anchor.get("pdf_version")),
                                  pdf_sha256=anchor.get("pdf_sha256") if _valid_hash(anchor.get("pdf_sha256")) else None))
            continue
        identity = data["identity"]
        content_hash = identity.get("source_content_hash")
        matches = {(r.get("source_version"), r.get("pdf_sha256") or None) for r in raw
                   if _valid_hash(content_hash)
                   and content_hash in (r.get("pdf_sha256"), r.get("extracted_text_sha256"))}
        version, pdf_hash = next(iter(matches)) if len(matches) == 1 else (None, None)
        entries.append(_entry(root, path, uid, "feed-analysis", digest, _sections(data["analysis"]["sections"]),
                              provider=_historical_name(identity.get("provider")),
                              model=_historical_name(identity.get("model")),
                              analyzed_at=data["analyzed_at"] if _timestamp(data.get("analyzed_at")) else None,
                              source_version=_version(version), pdf_sha256=pdf_hash if _valid_hash(pdf_hash) else None))
    return entries


def build_indexes(root: Path = ROOT) -> tuple[dict, dict]:
    root = root.resolve()
    papers, entries, seen = [], [], set()
    for metadata_path in sorted((root / "papers").rglob("metadata.json"), key=Path.as_posix):
        folder = metadata_path.parent.resolve()
        metadata_path.resolve().relative_to(root / "papers")
        data = _object(metadata_path)
        uid = str(data.get("id") or "").strip().casefold()
        if not (uid.startswith(("arxiv:", "doi:")) or PORTABLE_UID_RE.fullmatch(uid)) or uid in seen:
            raise ValueError(f"Missing or duplicate paper ID: {metadata_path}")
        seen.add(uid)
        file_name = data.get("paper_file")
        pdf = _relative_file(folder, file_name) if file_name is not None else None
        if pdf is not None and pdf.is_file():
            pdf_hash = _pdf_hash(pdf)
            pdf_state = "archived"
        else:
            pdf_hash = None
            pdf_state = "missing" if pdf is not None else "link-only"
        notes_dir = folder / "notes"
        explicit = data.get("notes")
        if explicit is None:
            explicit = [name for name in ("notes/explainer.zh-CN.md", "notes/dialogue.md")
                        if (folder / name).is_file()]
        if not isinstance(explicit, list):
            raise ValueError(f"Notes must be a list: {metadata_path}")
        extras = sorted(p.relative_to(folder).as_posix() for p in notes_dir.rglob("*.md"))
        derived = data.get("feed_reading_notes", [])
        if not isinstance(derived, list):
            raise ValueError(f"feed_reading_notes must be a list: {metadata_path}")
        derived = list(derived)
        if data.get("feed_reading_note"):
            derived.append(data["feed_reading_note"])
        note_paths = []
        for name in dict.fromkeys([*explicit, *extras, *derived]):
            path = _relative_file(folder, name)
            if not path.is_relative_to(notes_dir) or path.suffix != ".md" or not path.is_file():
                raise ValueError(f"Expected an existing Markdown note: {path}")
            note_paths.append(path.relative_to(root).as_posix())
            if name in derived:
                continue
            text = path.read_bytes().replace(b"\r\n", b"\n")
            kind = "discussion" if path.name == "dialogue.md" else "reading-note"
            entries.append(_entry(root, path, uid, kind, _hash(text),
                                  [{"heading": path.stem, "text": text.decode("utf-8-sig")}]))
        paper = {
            "paper_uid": uid, "title": str(data.get("title") or ""),
            "title_zh": str(data.get("title_zh") or ""), "authors": data.get("authors") or [],
            "year": data.get("year"), "category": data.get("primary_category") or "/".join(
                part for part in (data.get("primary_domain"), data.get("topic")) if part),
            "tags": data.get("tags") or [],
            "first_read": data.get("date_first_read") or data.get("first_read") or None,
            "metadata_path": metadata_path.relative_to(root).as_posix(),
            "pdf_path": pdf.relative_to(root).as_posix() if pdf_state == "archived" else None,
            "pdf_state": pdf_state, "pdf_sha256": pdf_hash,
            "source_pdf": data.get("source_pdf") or data.get("pdf_source_url"),
            "source_url": data.get("source_url") or data.get("url"),
            "arxiv_version": data.get("arxiv_version"),
            "analysis_scope": data.get("analysis_scope") or data.get("notes_status"),
            "notes": note_paths,
        }
        papers.append(paper)
        entries.extend(_feed_entries(root, folder, uid, data))
        for web_file in sorted((notes_dir / "paperflow").glob("*.json"), key=Path.as_posix):
            path = _relative_file(folder, web_file.relative_to(folder).as_posix())
            entries.append(_web_entry(root, path, paper, data.get("source_pdf_sha256")))
    return {"schema_version": 1, "papers": papers}, {"schema_version": 1, "entries": entries}


def build_catalog(root: Path = ROOT) -> dict:
    return build_indexes(root)[0]


def main() -> int:
    parser = argparse.ArgumentParser()
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--write", action="store_true")
    group.add_argument("--check", action="store_true")
    args = parser.parse_args()
    catalog, analyses = build_indexes(ROOT)
    stale = []
    for name, value in (("catalog.json", catalog), ("analysis-index.json", analyses)):
        dest = ROOT / name
        rendered = json.dumps(value, ensure_ascii=False, indent=2, allow_nan=False) + "\n"
        if not dest.is_file() or dest.read_text(encoding="utf-8") != rendered:
            stale.append(name)
            if args.write:
                dest.write_bytes(rendered.encode("utf-8"))
    if stale and not args.write:
        print(f"Stale {', '.join(stale)}; run python scripts/build_catalog.py --write")
        return 1
    print(f"Verified {len(catalog['papers'])} papers and {len(analyses['entries'])} reading records")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
