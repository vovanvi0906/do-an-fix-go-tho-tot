"""Unit and regression tests for multi-class dataset expansion & fail-closed pipeline (FT-048)."""
import json
import tempfile
import unittest
from pathlib import Path
from training.detection.mc_validate import normalize_boxes
from training.detection.mc_prepare import build_ontology, partition_disjoint
from training.detection.mc_export_meta import build_mapping
from training.detection.records import digest, version
from recommendation.detector.manifest import validate_manifest


class MulticlassPipelineTest(unittest.TestCase):
    def test_normalize_boxes_clips_dedups_and_rejects_tiny(self):
        boxes = [{"className": "sink", "xywh": [0.5, 0.5, 0.2, 0.2]},
                 {"className": "sink", "xywh": [0.51, 0.5, 0.2, 0.2]},
                 {"className": "faucet", "xywh": [0.0245, 0.5, 0.05, 0.1]}]
        cleaned, fixed, errs = normalize_boxes(boxes, {"sink", "faucet"})
        self.assertEqual(errs, [])
        self.assertEqual(len(cleaned), 2)
        self.assertEqual(fixed, 2)
        _, _, bad = normalize_boxes([{"className": "sink", "xywh": [0.5, 0.5, 0.002, 0.1]}], {"sink"})
        self.assertEqual(bad, ["BOX_OUT_OF_BOUNDS_OR_TINY"])

    def test_ontology_mapping_fixes_ac_and_outlet_targets(self):
        ont_path = Path(__file__).resolve().parents[2] / "docs/ai-object-detection-implementation/detector-ontology.json"
        ont = build_ontology(ont_path, {"air_conditioner", "power_outlet", "sink"})
        by_cls = {c["name"]: c for c in ont["classes"]}
        self.assertEqual([t["slug"] for t in by_cls["air_conditioner"]["relatedTargets"]], ["may-lanh-dieu-hoa"])
        self.assertEqual([t["slug"] for t in by_cls["power_outlet"]["relatedTargets"]], ["o-cam-dien"])
        mapping = build_mapping(ont, ["air_conditioner", "power_outlet", "sink"])
        self.assertEqual([c["classId"] for c in mapping["classes"]], [0, 1, 2])
        self.assertTrue(mapping["noFaultInference"])

    def test_partition_disjoint_honors_ood_and_exclude_from_test(self):
        recs = [{"id": f"r{i}", "sha256": f"s{i}" * 16, "leakageGroup": f"g{i}", "sourceId": "coco-lvis-2017",
                 "negative": i >= 12, "oodCandidate": i >= 16, "excludeFromTest": i == 0,
                 "boxes": [] if i >= 12 else [{"className": "sink", "xywh": [0.5, 0.5, 0.2, 0.2]}]}
                for i in range(20)]
        split = partition_disjoint(recs, seed=42)
        ood_ids = {r["id"] for r in split if r["split"] == "ood"}
        self.assertEqual(ood_ids, {"r16", "r17", "r18", "r19"})
        r0 = next(r for r in split if r["id"] == "r0")
        self.assertIn(r0["split"], {"train", "val"})

    def test_manifest_fail_closed_rejects_failed_evaluation(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            w = root / "best.pt"
            w.write_bytes(b"weights")
            m = root / "manifest.json"
            m.write_text(json.dumps({
                "modelVersion": "fixgo-mc10-failed", "releaseStatus": "CANDIDATE",
                "task": "detect", "artifactPath": str(w), "artifactSha256": digest(w),
                "classes": [{"classId": 0, "className": "sink", "mappingReviewed": True, "targets": ["id1"]}],
                "evaluation": {"independentTest": True, "acceptancePassed": False},
                "inferenceThreshold": 0.35
            }))
            with self.assertRaises(ValueError):
                validate_manifest(m, "development")


if __name__ == "__main__":
    unittest.main()
