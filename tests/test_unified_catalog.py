"""Offline behavior of the unified reading index and its preserved inputs."""
import copy
import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("archive_catalog", ROOT / "scripts/build_catalog.py")
catalog = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(catalog)

UID = "arxiv:2504.16054"
PDF = b"%PDF-example"
DIGEST = hashlib.sha256(PDF).hexdigest()
WHEN = "2026-11-29T14:22:00+08:00"


def body():
    data = {"ai_analysis_status": "complete", "sections": {
        "problem": "question", "contributions": ["first", "second"], "method": "method",
        "experiments": "experiments", "results": "results", "limitations": "limitations"}}
    data.update({"ai_" + key: "text" for key in
                 ("relevance_reason", "topic_primary", "novelty_reason", "completeness_reason",
                  "reproducibility_reason", "recommendation", "summary_short")})
    data.update({"ai_" + key: ["evidence"] for key in
                 ("topics", "method_family", "task_types", "robot_platforms", "datasets", "baselines")})
    data.update({"ai_" + key: 1 for key in
                 ("relevance_score", "novelty_confidence", "completeness_confidence",
                  "reproducibility_confidence", "overall_score", "overall_confidence",
                  "novelty_score", "completeness_score", "reproducibility_score", "estimated_reading_priority")})
    data.update(ai_difficulty="medium", ai_math_level="medium", ai_code_level="low")
    return data


def packet(provider):
    return {"protocol": "paperflow.web-analysis.v1", "paper_uid": UID, "provider": provider,
            "model": "fixture-model", "producer": "gpt-pro", "analyzed_at": WHEN,
            "source_version": 1, "pdf_sha256": DIGEST, "prompt_version": "paper-analysis-v3",
            "analysis": body()}


class UnifiedCatalogTests(unittest.TestCase):
    def setUp(self):
        scratch = tempfile.TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.root = Path(scratch.name)
        self.folder = self.root / "papers/robotics/example"
        self.folder.mkdir(parents=True)
        self.metadata = {"id": UID, "title": "Fixture", "paper_file": None, "arxiv_version": "v1"}

    def put(self, name, value):
        path = self.folder / name
        path.parent.mkdir(parents=True, exist_ok=True)
        if isinstance(value, dict):
            value = json.dumps(value, ensure_ascii=False).encode()
        path.write_bytes(value)
        return hashlib.sha256(value).hexdigest()

    def build(self):
        self.put("metadata.json", self.metadata)
        papers, index = catalog.build_indexes(self.root)
        return papers["papers"][0], index["entries"]

    def test_unpublished_and_url_papers_keep_their_id_in_the_reading_index(self):
        for uid in ("local:ed9754c0-8116-4d14-89a3-911fb9da645e", "url:0123456789abcdef"):
            with self.subTest(uid=uid):
                self.metadata.update(id=uid, arxiv_version=None, paper_file="paper.pdf")
                self.put("paper.pdf", PDF)
                self.put("notes/dialogue.md", b"Discussion")
                web = packet("gemini-web")
                web["paper_uid"] = uid
                self.put("notes/paperflow/gemini-web.json", web)
                paper, entries = self.build()
                self.assertEqual(paper["paper_uid"], uid)
                self.assertEqual({entry["paper_uid"] for entry in entries}, {uid})
                web["pdf_sha256"] = "0" * 64
                self.put("notes/paperflow/gemini-web.json", web)
                with self.assertRaisesRegex(ValueError, "PDF hash"):
                    self.build()

    def feed(self, records):
        self.metadata["feed_records"] = [
            {"kind": kind, "path": "records/" + name, "source_path": "papers/example/" + name,
             "sha256": self.put("records/" + name, value)} for kind, name, value in records]

    def test_all_real_notes_with_stable_hashes_and_one_entry_per_source(self):
        self.metadata.update(notes=["notes/dialogue.md"], feed_reading_note="notes/feed.md")
        payload = b"# Real note\n\nOriginal words.\n"
        self.put("notes/more/reproduction.md", payload.replace(b"\n", b"\r\n"))
        self.put("notes/dialogue.md", b"Original discussion\n")
        self.put("notes/feed.md", b"Derived reading view")
        paper, entries = self.build()
        self.assertEqual(3, len(paper["notes"]))
        self.assertEqual(["discussion", "reading-note"], [e["kind"] for e in entries])
        entry = entries[1]
        self.assertEqual(payload.decode(), entry["sections"][0]["text"])
        self.assertEqual(hashlib.sha256(payload).hexdigest(), entry["sha256"])
        for key in ("model", "provider", "analyzed_at", "source_version", "pdf_sha256"):
            self.assertIsNone(entry[key])
        self.put("notes/more/reproduction.md", payload)
        self.assertEqual(entries, self.build()[1])

    def test_feed_hash_binding_and_revisions(self):
        raw = {"paper_uid": UID, "source_version": 1, "pdf_sha256": DIGEST}
        analysis = {"paper_uid": UID, "analysis_id": "first", "identity": {"provider": "codex",
                    "model": "example", "source_content_hash": DIGEST}, "analysis": body(), "analyzed_at": WHEN}
        historical = copy.deepcopy(analysis)
        historical.update(analysis_id="earlier")
        historical["identity"] = {"model": "unknown", "source_content_hash": "f" * 64}
        community = {"paper_uid": UID, "body": "public comment", "kind": "passage-comment",
                     "anchor": {"pdf_version": 1, "pdf_sha256": DIGEST}, "created_at": WHEN}
        self.feed([("raw", "raw/v1.json", raw), ("analysis", "ai/first.json", analysis),
                   ("analysis", "ai/earlier.json", historical), ("community", "community/r1.json", community)])
        paper, (first, old, contribution) = self.build()
        self.assertEqual("link-only", paper["pdf_state"])
        self.assertEqual(("codex", "example", WHEN, 1, DIGEST),
                         tuple(first[k] for k in ("provider", "model", "analyzed_at", "source_version", "pdf_sha256")))
        self.assertEqual("- first\n- second", first["sections"][1]["text"])
        self.assertIsNone(old["model"])
        self.assertIsNone(old["source_version"])
        self.assertIsNone(old["pdf_sha256"])
        self.assertEqual("public comment", contribution["sections"][0]["text"])
        self.assertEqual(DIGEST, contribution["pdf_sha256"])
        self.put("records/raw/v1.json", {**raw, "source_version": 2})
        with self.assertRaisesRegex(ValueError, "checksum mismatch"):
            self.build()

    def test_web_packets_require_observed_identity_and_complete_body(self):
        self.metadata.update(paper_file="paper.pdf")
        self.put("paper.pdf", PDF)
        for provider in ("gemini-web", "deepseek-web", "chatgpt-web"):
            self.put(f"notes/paperflow/{provider}.json", packet(provider))
        _, entries = self.build()
        self.assertEqual(3, len(entries))
        for entry in entries:
            self.assertEqual("web-analysis", entry["kind"])
            self.assertEqual((UID, 1, DIGEST), (entry["paper_uid"], entry["source_version"], entry["pdf_sha256"]))
            self.assertEqual(6, len(entry["sections"]))
        name = "notes/paperflow/chatgpt-web.json"
        for override in ({"model": "unknown"}, {"pdf_sha256": "f"*64}, {"paper_uid": "arxiv:other"},
                         {"provider": "gemini-web"}, {"analyzed_at": "2026-11-29T12:00:00"},
                         {"source_version": True}, {"analysis": {"ai_analysis_status": "complete"}},
                         {"analysis": {**body(), "ai_novelty_score": 6}}, {"unexpected_field": True}):
            with self.subTest(field=next(iter(override))):
                self.put(name, {**packet("chatgpt-web"), **override})
                with self.assertRaises(ValueError):
                    self.build()

    def test_declared_notes_must_be_confined_and_exist(self):
        for name in ("notes/gone.md", "../secret.md", "README.md"):
            self.metadata.update(notes=[name])
            with self.subTest(name=name), self.assertRaises(ValueError):
                self.build()

    def test_check_detects_drift_and_write_is_idempotent(self):
        self.put("metadata.json", self.metadata)
        self.put("notes/explainer.zh-CN.md", b"Initial")
        def cli(flag):
            with patch.object(catalog, "ROOT", self.root), patch("sys.argv", ["build_catalog.py", flag]):
                return catalog.main()
        self.assertEqual(0, cli("--write"))
        output = self.root / "analysis-index.json"
        previous = output.stat().st_mtime_ns
        self.assertEqual(0, cli("--write"))
        self.assertEqual(previous, output.stat().st_mtime_ns)
        self.assertEqual(0, cli("--check"))
        self.put("notes/explainer.zh-CN.md", b"Revised")
        self.assertEqual(1, cli("--check"))
        self.assertEqual(previous, output.stat().st_mtime_ns)


if __name__ == "__main__":
    unittest.main()
