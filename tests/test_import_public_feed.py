import json
import tempfile
import unittest
from pathlib import Path

from scripts import import_public_feed as migrate


class HistoricalFeedTests(unittest.TestCase):
    def test_archive_contains_all_original_manifest_records(self):
        root = migrate.ROOT
        source = root / migrate.PROVENANCE
        checksums = dict(
            (path, digest) for digest, path in (
                line.split("  ", 1) for line in (source / "checksums/sha256.txt").read_text().splitlines()
            )
        )
        expected = {}
        for path in sorted((source / "manifests").rglob("*.jsonl")):
            rows = [json.loads(line) for line in path.read_bytes().splitlines()]
            for row in rows:
                self.assertEqual(row["sha256"], checksums[row["path"]])
                expected[row["path"]] = (row["paper_uid"], row["sha256"])
        actual = {}
        for path in sorted((root / "papers").rglob("metadata.json")):
            meta = json.loads(path.read_bytes())
            if meta.get("feed_source") != migrate.SOURCE:
                continue
            for record in meta["feed_records"]:
                blob = (path.parent / record["path"]).read_bytes()
                self.assertNotIn(record["source_path"], actual)
                actual[record["source_path"]] = (meta["id"], migrate.sha256(blob))
                self.assertEqual(record["sha256"], migrate.sha256(blob))
                if record["kind"] == "analysis":
                    note = (path.parent / meta["feed_reading_note"]).read_text(encoding="utf-8")
                    fields = json.loads(blob)["analysis"]["sections"]
                    for key, name in migrate.SECTIONS:
                        content = fields[key]
                        if isinstance(content, list):
                            content = "\n".join("- " + s for s in content)
                        self.assertIn(f"## {name}\n\n{content}\n", note)
                if record["kind"] == "raw":
                    self.assertEqual(meta["source_pdf_sha256"], json.loads(blob)["pdf_sha256"])
        self.assertEqual(actual, expected)
        self.assertEqual(len({uid for uid, _ in actual.values()}), 37)

    def test_preview_replay_and_conflict_before_writes(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            new = root / "notes/new.md"
            old = root / "other/notes/explainer.zh-CN.md"
            plan = {new: b"new\n", old: b"old\n"}
            self.assertEqual(migrate.apply_plan(plan, root, False), 2)
            self.assertFalse(new.exists())
            self.assertEqual(migrate.apply_plan(plan, root, True), 2)
            self.assertEqual(migrate.apply_plan(plan, root, True), 0)
            new.unlink()
            old.write_bytes(b"edited by a reader\n")
            with self.assertRaisesRegex(ValueError, "Existing file differs"):
                migrate.apply_plan(plan, root, True)
            self.assertFalse(new.exists())
            self.assertEqual(old.read_bytes(), b"edited by a reader\n")


if __name__ == "__main__":
    unittest.main()
