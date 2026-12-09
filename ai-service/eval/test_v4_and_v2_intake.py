"""Verification suite for locked Fresh Holdout V4, V2 GPU export intake, and V2 val benchmark selection."""
import json, sys, tempfile, unittest
from pathlib import Path
from unittest.mock import patch
import yaml

sys.path.insert(0, str(Path("ai-service/training/detection").resolve()))
from colab_export import export_run
from training.detection.holdout_overlap_audit import photo_ids
from training.detection.records import digest
from training.detection.v2_business_comparison import validation_v2_rows
from training.detection.v2_gpu_intake import import_v2_export
from training.detection.v2_quality_groups import recompute_groups
from training.detection.v4_holdout_lock import load_approved_v4

REC = Path("docs/ai-object-detection-implementation/recovery")
V4_LOCK = Path(".detector-data/fresh-independent-v4-locked.json")
V4_RIGHTS = Path(".detector-data/fresh-v4-holdout/v4-per-image-rights-manifest.json")
V4_SUM = REC / "codex-evidence/fresh-v4-holdout-summary.json"
V3_LOCK = Path(".detector-data/fresh-independent-v3-locked.json")
V2_YOLO = Path(".detector-data/multiclass-v2-research/yolo")


class V4AndV2IntakeTests(unittest.TestCase):
    def _v2_fixture_archive(self, root: Path, final_open=False, bad_cfg=False):
        pkg, run = root / "pkg", root / "run"
        pkg.mkdir(parents=True)
        (run / "weights").mkdir(parents=True)
        cfg = json.loads((REC / "v2-gpu-train-config.json").read_text())
        ds = json.loads((V2_YOLO / "dataset-manifest.json").read_text())
        mp = json.loads((REC / "multiclass-class-mapping.json").read_text())
        prov = {"scope": "RESEARCH_ONLY", "datasetVersion": ds["version"], "mappingVersion": mp["version"]}
        for fn, body in [("gpu-config.json", {} if bad_cfg else cfg), ("dataset-manifest.json", ds),
                         ("class-mapping.json", mp), ("provenance.json", prov)]:
            (pkg / fn).write_text(json.dumps(body))
        (run / "provenance.json").write_text(json.dumps(prov))
        (run / "weights/best.pt").write_bytes(b"v2-best-fixture")
        (run / "weights/last.pt").write_bytes(b"v2-last-fixture")
        (run / "args.yaml").write_text(yaml.safe_dump(dict(cfg, device=0)))
        (run / "runtime.json").write_text(json.dumps({"gpu": "Tesla T4", "cuda": "12.1", "mode": "TRUE_RESUME"}))
        (run / "results.csv").write_text("epoch,fitness\n1,0.4\n2,0.5\n")
        per_c = {c: {"precision": 0.8, "recall": 0.75, "f1": 0.77} for c in ds["classes"]}
        pol = {"selectionSplit": "val", "modelSha256": digest(run / "weights/best.pt"),
               "finalEvaluationPerformed": final_open, "approved": False, "imageSize": 640, "nmsIou": 0.6,
               "matchingIou": 0.5, "macroAP50": 0.75, "macroAP5095": 0.5,
               "selected": {"threshold": 0.35, "perClass": per_c}}
        (run / "validation-policy.json").write_text(json.dumps(pol))
        return Path(export_run(run, pkg, root / "export"))

    def test_v4_locked_holdout_counts_rights_and_zero_overlap(self):
        v4 = json.loads(V4_LOCK.read_text())
        rights = json.loads(V4_RIGHTS.read_text())
        summary = json.loads(V4_SUM.read_text())
        self.assertEqual(v4["status"], "LOCKED")
        self.assertTrue(v4["independentTestLocked"])
        self.assertFalse(v4["modelInferencePerformed"])
        self.assertEqual(summary["scope"], "RESEARCH_ONLY")
        self.assertEqual(rights["count"], len(v4["records"]))
        self.assertEqual(summary["manifestSha256"], digest(V4_LOCK))
        for cls in v4["classes"]:
            cnt = sum(any(b["className"] == cls for b in r["boxes"]) for r in v4["records"])
            self.assertGreaterEqual(cnt, 50, msg=f"class {cls} below 50")
        self.assertGreaterEqual(sum(1 for r in v4["records"] if r["negative"]), 50)
        self.assertTrue(all(not r["boxes"] for r in v4["records"] if r["negative"]))
        v3 = json.loads(V3_LOCK.read_text())["records"]
        acc_p = json.loads((REC / "codex-evidence/v2-final-acceptance-summary.json").read_text())["acceptedManifest"]
        v2_acc = json.loads(Path(acc_p).read_text())["records"]
        checked = recompute_groups(v4["records"], v3 + v2_acc)
        old_pids = set().union(*(photo_ids(r) for r in v3 + v2_acc))
        self.assertFalse(any(r["protectedV3Overlap"] or r["priorReferenceOverlap"] for r in checked))
        self.assertFalse(any(photo_ids(r) & old_pids for r in v4["records"]))

    def test_v4_loader_rejects_inference_or_invalid_negative(self):
        with tempfile.TemporaryDirectory() as td:
            b = Path(td) / "V4-B99"
            b.mkdir()
            bad = [{"id": "x", "reviewStatus": "APPROVED_ALL_CLASSES", "negative": True,
                    "boxes": [{"className": "sink", "xywh": [0.5, 0.5, 0.2, 0.2]}], "modelInferencePerformed": True}]
            (b / "decisions.json").write_text(json.dumps({"records": bad}))
            with self.assertRaisesRegex(ValueError, "INVALID_V4_RECORD"):
                load_approved_v4(Path(td), ["sink"])

    def test_v2_gpu_intake_verifies_and_blocks_tampering(self):
        with tempfile.TemporaryDirectory(dir=".detector-data") as td:
            root = Path(td)
            arc = self._v2_fixture_archive(root / "ok")
            with patch("training.detection.v2_gpu_intake.inspect_checkpoint", return_value={"ok": True}):
                rep = import_v2_export(arc, root / "imp", digest(arc))
            self.assertEqual(rep["status"], "VERIFIED_V2_EXPERIMENTAL_IMPORT")
            self.assertFalse(rep["activated"])
            self.assertFalse(rep["finalEvaluationPerformed"])
            with self.assertRaisesRegex(ValueError, "EXPORT_SHA_MISMATCH"):
                import_v2_export(arc, root / "imp2", "0" * 64)
            bad_cfg = self._v2_fixture_archive(root / "bad_cfg", bad_cfg=True)
            with self.assertRaisesRegex(ValueError, "V2_TRAINING_CONFIG_CHANGED"):
                import_v2_export(bad_cfg, root / "imp3")
            bad_test = self._v2_fixture_archive(root / "bad_test", final_open=True)
            with self.assertRaisesRegex(ValueError, "FINAL_TEST_MUST_NOT_OPEN"):
                import_v2_export(bad_test, root / "imp4")

    def test_v2_val_benchmark_rows_exclude_test_and_cover_all_classes(self):
        acc_p = json.loads((REC / "codex-evidence/v2-final-acceptance-summary.json").read_text())["acceptedManifest"]
        acc = json.loads(Path(acc_p).read_text())
        rows = validation_v2_rows(acc["records"], acc["classes"], per_cls=5)
        self.assertTrue(rows)
        self.assertTrue(all(r["split"] == "val" for r in rows))
        self.assertEqual(rows, validation_v2_rows(acc["records"], acc["classes"], per_cls=5))
        for cls in acc["classes"]:
            self.assertTrue(any(not r["negative"] and any(b["className"] == cls for b in r["boxes"]) for r in rows))
        self.assertGreater(sum(1 for r in rows if r["negative"]), 0)


if __name__ == "__main__":
    unittest.main()
