"""Reproduce the public ArXiv-data migration from its pinned Git tree."""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import os
import re
import subprocess
import tarfile
import tempfile
from collections import defaultdict
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
REPOSITORY = "threeyang3/ArXiv-data"
COMMIT = "2dd895b59f9d15084e83a02a7b097a2146fb5946"
SOURCE = {"repository": REPOSITORY, "commit": COMMIT}
PROVENANCE = Path("provenance/ArXiv-data")
NOTE = "notes/explainer.zh-CN.md"
SECTIONS = (
    ("problem", "研究问题"), ("contributions", "主要贡献"), ("method", "方法"),
    ("experiments", "实验"), ("results", "结果"), ("limitations", "局限性"),
)


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def read_source(checkout):
    # Using the committed tree avoids working-copy edits and CRLF conversions.
    archive = subprocess.run(
        ["git", "-C", str(checkout), "archive", "--format=tar", COMMIT],
        check=True, stdout=subprocess.PIPE,
    ).stdout
    with tarfile.open(fileobj=io.BytesIO(archive), mode="r:") as tar:
        blobs = {entry.name: tar.extractfile(entry).read() for entry in tar if entry.isfile()}
    checksum_path = "checksums/sha256.txt"
    expected = {}
    for line in blobs[checksum_path].decode().splitlines():
        digest, path = line.split("  ", 1)
        if path in expected or not re.fullmatch("[0-9a-f]{64}", digest):
            raise ValueError(f"Invalid checksum entry: {path}")
        expected[path] = digest
    if set(expected) != set(blobs) - {checksum_path}:
        raise ValueError("Checksum inventory differs from the committed tree")
    for path, digest in expected.items():
        if sha256(blobs[path]) != digest:
            raise ValueError(f"Source checksum mismatch: {path}")
    return blobs


def records_by_paper(blobs):
    groups = defaultdict(list)
    seen = set()
    manifests = [("raw", "manifests/papers.jsonl"), ("analysis", "manifests/analyses.jsonl")]
    manifests += [("community", k) for k in sorted(blobs) if k.startswith("manifests/community/")]
    for kind, manifest in manifests:
        for line in blobs[manifest].splitlines():
            row = json.loads(line)
            uid, path = row["paper_uid"], row["path"]
            if not re.fullmatch(r"arxiv:[0-9]{4}\.[0-9]{4,5}", uid):
                raise ValueError(f"Unexpected identifier: {uid}")
            suffix = PurePosixPath(path).relative_to(PurePosixPath("papers") / uid.replace(":", "_"))
            if ".." in suffix.parts or path in seen or sha256(blobs[path]) != row["sha256"]:
                raise ValueError(f"Invalid or duplicated manifest record: {path}")
            data = json.loads(blobs[path])
            if data["paper_uid"] != uid:
                raise ValueError(f"Manifest UID differs from the record in {path}")
            record = {"kind": kind, "path": "records/" + suffix.as_posix(),
                      "sha256": row["sha256"], "source_path": path}
            groups[uid].append((record, row, data))
            seen.add(path)
    if seen != {key for key in blobs if key.startswith("papers/")}:
        raise ValueError("Unaccounted paper files in the source")
    return groups


def paper_files(uid, records, blobs):
    (raw, raw_row, raw_data), = (item for item in records if item[0]["kind"] == "raw")
    (ai, ai_row, ai_data), = (item for item in records if item[0]["kind"] == "analysis")
    pdf = raw_row["pdf"]
    identity = ai_data["identity"]
    if (pdf["redistribute"] or pdf["expected_sha256"] != raw_data["pdf_sha256"]
            or pdf["arxiv_version"] != raw_data["source_version"]
            or ai_data["analysis_id"] != ai_row["analysis_id"]
            or any(ai_row[k] != identity[k] for k in ("provider", "model", "profile"))):
        raise ValueError(f"Source identity mismatch for {uid}")
    paper = raw_data["metadata"]
    analysis = ai_data["analysis"]
    metadata = {
        "id": uid, "title": paper["paper_title"], "authors": paper["paper_authors"],
        "year": raw_row["year"], "arxiv": raw_data["source_id"],
        "arxiv_version": "v" + str(raw_data["source_version"]), "paper_file": None,
        "source_pdf": pdf["source_url"], "source_pdf_sha256": pdf["expected_sha256"],
        "source_url": pdf["arxiv_abs_url"], "license": raw_data["source_license"] or None,
        "primary_category": "paperflow/arxiv", "tags": analysis.get("ai_topics") or [],
        "read_status": "historical-analysis-imported",
        "analysis_scope": f"Historical {identity['provider']}/{identity['model']} analysis dated {ai_data['analyzed_at'][:10]}.",
        "feed_source": SOURCE, "feed_records": [r for r, _, _ in records],
        "notes": [NOTE], "feed_reading_note": NOTE,
    }
    for old, new in (("paper_doi", "doi"), ("paper_project_url", "project_url"),
                     ("paper_code_url", "code_url"), ("paper_published_venue", "journal")):
        if paper.get(old):
            metadata[new] = paper[old]
    files = {r["path"]: blobs[r["source_path"]] for r, _, _ in records}
    files["metadata.json"] = (json.dumps(metadata, indent=2, ensure_ascii=False) + "\n").encode()
    sections = analysis["sections"]
    note = [f"# {metadata['title']}", "",
            f"历史分析由 {identity['provider']} / {identity['model']} 生成于 {ai_data['analyzed_at']}。"
            f"[原始分析](../{ai['path']}) · [论文]({metadata['source_url']})", ""]
    for key, heading in SECTIONS:
        value = sections[key]
        note.extend([f"## {heading}", ""])
        if isinstance(value, list):
            note.extend(f"- {item}" for item in value)
        else:
            note.append(value)
        note.append("")
    note.append(f"来源为 threeyang — ArXiv Data / PaperFlow。"
                f"[源版本](https://github.com/{REPOSITORY}/blob/{COMMIT}/{ai['source_path']}) · "
                f"[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)")
    files[NOTE] = ("\n".join(note) + "\n").encode()
    nav = [f"# {metadata['title']}", "",
           f"{uid} · {metadata['arxiv_version']} · {metadata['year']}", "",
           f"[中文分析]({NOTE}) · [论文]({metadata['source_url']}) · "
           f"[原文 PDF]({metadata['source_pdf']}) · [书目与来源](metadata.json)", "",
           f"- [原始书目]({raw['path']})", f"- [原始 AI 分析]({ai['path']})"]
    for r, _, body in records:
        if r["kind"] == "community":
            nav.append(f"- [公开批注 {body['contribution_id']}]({r['path']})")
    files["README.md"] = ("\n".join(nav) + "\n").encode()
    return files


def build_plan(blobs, root):
    known = {}
    for p in (root / "papers").rglob("metadata.json"):
        uid = json.loads(p.read_bytes())["id"].casefold()
        if uid in known:
            raise ValueError(f"Duplicate paper UID already in the archive: {uid}")
        known[uid] = p.parent
    plan = {}
    groups = records_by_paper(blobs)
    for uid, records in groups.items():
        base = known.get(uid, root / "papers/paperflow/arxiv" / uid.replace(":", "-"))
        for path, content in paper_files(uid, records, blobs).items():
            plan[base / path] = content
    for path in blobs:
        if path in {"LICENSE-DATA.md", "feed.yaml", "checksums/sha256.txt"} or path.startswith("manifests/"):
            plan[root / PROVENANCE / path] = blobs[path]
    provenance = (
        "# ArXiv-data 历史来源\n\n"
        f"迁移使用 [threeyang3/ArXiv-data 的固定版本](https://github.com/{REPOSITORY}/tree/{COMMIT})。"
        "这里保留其清单、原始校验和及授权。清单中的路径指向来源仓库。"
        "各论文的 metadata.json 记录旧路径、档案内路径及内容 SHA-256。\n\n"
        "原始书目、AI 分析和自愿公开的社区记录保留原始字节。中文阅读页使用原始分析中的六个章节，"
        "分析日期、模型名称和当时的判断均以原始记录为准。论文 PDF 保留链接和预期 SHA-256。\n\n"
        "原数据署名为 **threeyang — ArXiv Data / PaperFlow**。数据按来源声明使用 CC BY 4.0，"
        "论文和其他第三方资料沿用各自许可。[原数据许可证](LICENSE-DATA.md)\n"
    )
    plan[root / PROVENANCE / "README.md"] = provenance.encode()
    return plan


def apply_plan(plan, root, write):
    missing = []
    for path, content in plan.items():
        if not path.resolve().is_relative_to(root.resolve()):
            raise ValueError(f"Destination leaves the archive: {path}")
        if not path.exists():
            missing.append(path)
            continue
        existing = path.read_bytes()
        # Reading notes and metadata can have platform-specific line endings.
        immutable = "records" in path.relative_to(root).parts or path.is_relative_to(root / PROVENANCE)
        if existing != content and (immutable or existing.replace(b"\r\n", b"\n") != content):
            raise ValueError(f"Existing file differs; left the archive unchanged: {path}")
    if not write:
        return len(missing)
    created = 0
    for path in missing:
        path.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as temp:
            staged = Path(temp.name)
        try:
            staged.write_bytes(plan[path])
            # Link the complete file atomically, preserving an existing destination.
            try:
                os.link(staged, path)
                created += 1
            except FileExistsError:
                if path.read_bytes() != plan[path]:
                    raise ValueError(f"File changed during import: {path}") from None
        finally:
            staged.unlink()
    return created


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", required=True, type=Path, help="Local ArXiv-data Git checkout")
    parser.add_argument("--write", action="store_true", help="Create missing archive files")
    args = parser.parse_args()
    plan = build_plan(read_source(args.source), ROOT)
    missing = apply_plan(plan, ROOT, args.write)
    print(f"{missing} files {'created' if args.write else 'to create'}; {len(plan) - missing} already present")


if __name__ == "__main__":
    main()
