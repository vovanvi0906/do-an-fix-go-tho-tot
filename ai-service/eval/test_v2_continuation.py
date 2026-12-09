"""Regression tests for FT-015 adjudication, overlap checks, V2 recovery, and GPU validation analysis."""
import unittest
from training.detection.fresh_holdout_lock import blockers
from training.detection.fresh_holdout_curate import make_verified, to_xywh
from training.detection.fresh_holdout_screen import audit_clean
from training.detection.gpu_val_quality_analysis import analyze_errors, classify_fn, scale_bucket
from training.detection.mc_v2_adjudicate import adjudicate_row
from training.detection.mc_v2_overlay_build import apply_v2_overlay, check_split_leakage
from training.detection.mc_v2_rights_adjudicate import classify_v1_row
from training.detection.v2_dataset_recover import assign_group_safe_splits
from training.detection.v2_recover_helpers import BAD_V2_HARD_NEG_IDS
from training.detection.v2_recover_sources import locked_v3_blocklists, target_v1_resolution_order


class ContinuationV2Tests(unittest.TestCase):
    def test_ft015_adjudication_retains_verified_subset_without_mutating_record(self):
        rec = {
            "id": "oi-train-fix", "sourceId": "openimages-v7-train", "split": "train", "sha256": "abc",
            "boxes": [{"className": "power_outlet", "xywh": [0.5, 0.5, 0.2, 0.2]},
                      {"className": "power_outlet", "xywh": [0.2, 0.2, 0.1, 0.1]}],
        }
        dmap = {
            "keepBoxIndices": {"oi-train-fix": {"classification": "CONFIRMED_ERROR", "indices": [0], "reason": "Drop plug"}},
            "correctIds": {}, "incorrectNegativeIds": {}, "ambiguousExcludeIds": {},
        }
        out = adjudicate_row({"id": "oi-train-fix"}, rec, dmap)
        self.assertEqual(out["decision"], "RETAIN_VERIFIED_SUBSET_BOXES")
        self.assertEqual(len(out["correctedBoxes"]), 1)
        self.assertEqual(len(rec["boxes"]), 2)

    def test_fresh_audit_ignores_empty_id_and_catches_creator_alias(self):
        prev = [{"id": "old-1", "imageId": "", "author": "Alice Smith", "authorUrl": "", "sha256": "s1", "dhash": 0}]
        fresh_ok = {"id": "commons-9", "imageId": "", "author": "Bob Zero", "authorUrl": "", "sha256": "s2", "pixelSha256": "p2", "dhash": 2**63 - 1}
        fresh_alias = {"id": "oi-2", "imageId": "img2", "author": "alice smith ", "authorUrl": "", "sha256": "s3", "pixelSha256": "p3", "dhash": 2**62}
        clean, quar = audit_clean(prev, {"img1"}, {"https://ex/u"}, {"alice smith"}, [fresh_ok, fresh_alias])
        self.assertEqual([r["id"] for r in clean], ["commons-9"])
        self.assertEqual([r["id"] for r in quar], ["oi-2"])
        self.assertIn("id_or_author", quar[0]["quarantineReasons"])

    def test_rights_overlay_separates_nc_nd_and_attribution_missing(self):
        nd = classify_v1_row({"id": "c1", "sourceId": "coco-lvis-2017", "declaredLicense": "CC BY 4.0",
                              "resolvedLicense": {"name": "Attribution-NonCommercial-NoDerivs License"},
                              "status": "QUARANTINE_LICENSE_RESTRICTION_SCOPE_REVIEW_REQUIRED", "author": "A"}, set())
        nc = classify_v1_row({"id": "c2", "sourceId": "coco-lvis-2017", "declaredLicense": "CC BY 4.0",
                              "resolvedLicense": {"name": "Attribution-NonCommercial-ShareAlike License"},
                              "status": "QUARANTINE_LICENSE_RESTRICTION_SCOPE_REVIEW_REQUIRED", "author": "B"}, {"c2"})
        miss = classify_v1_row({"id": "c3", "sourceId": "coco-lvis-2017", "declaredLicense": "CC BY 4.0",
                                "resolvedLicense": {"name": "Attribution License"},
                                "status": "QUARANTINE_ATTRIBUTION_OR_LICENSE_REVIEW_REQUIRED"}, set())
        self.assertEqual(nd["rightsClass"], "QUARANTINE_NODERIVS_RESTRICTED")
        self.assertEqual(nc["rightsClass"], "ACADEMIC_NONCOMMERCIAL_ATTRIBUTION_VERIFIED")
        self.assertTrue(nc["excludedInV2Overlay"])
        self.assertEqual(miss["rightsClass"], "QUARANTINE_ATTRIBUTION_MISSING_HISTORICAL_PERMISSIVE")

    def test_v2_overlay_builds_non_mutating_cleaned_set_with_zero_split_leakage(self):
        manifest = {"records": [
            {"id": "r1", "split": "train", "sha256": "s1", "leakageGroup": "g1", "boxes": [{"className": "power_outlet", "xywh": [0.5, 0.5, 0.2, 0.2]}]},
            {"id": "r2", "split": "val", "sha256": "s2", "leakageGroup": "g2", "boxes": [{"className": "toilet", "xywh": [0.5, 0.5, 0.3, 0.3]}]},
        ]}
        overlay = {"repairedAnnotations": {"r1": [{"className": "power_outlet", "xywh": [0.4, 0.4, 0.1, 0.1]}]}, "excludedIds": ["r2"]}
        rights = {"v1Records": [{"id": "r1", "rightsClass": "COMMERCIAL_AND_ACADEMIC_VERIFIED", "commercialEligible": True, "academicNcEligible": True}]}
        kept, excl = apply_v2_overlay(manifest, overlay, rights)
        self.assertEqual((len(kept), len(excl)), (1, 1))
        self.assertTrue(kept[0]["annotationRepaired"])
        self.assertTrue(check_split_leakage(kept)["passed"])

    def test_fresh_holdout_curation_converts_boxes_and_fails_closed_below_50(self):
        boxes = to_xywh([["air_conditioner", 0.25, 0.25, 0.75, 0.75]], {"air_conditioner"})
        self.assertEqual(boxes, [{"className": "air_conditioner", "xywh": [0.5, 0.5, 0.5, 0.5]}])
        rec = make_verified({"id": "ov-1", "sha256": "h1", "dhash": 0, "author": "A"}, boxes, False)
        issues = blockers({"records": [rec], "modelInferencePerformed": False}, [], {"air_conditioner"})
        self.assertTrue(any(x["reason"] == "BELOW_50_REVIEWED_POSITIVE_IMAGES" for x in issues))
        self.assertTrue(any(x["reason"] == "BELOW_20_REVIEWED_NEGATIVES" for x in issues))

    def test_gpu_val_quality_analysis_buckets_and_fn_causes(self):
        self.assertEqual(scale_bucket([0.5, 0.5, 0.1, 0.1]), "small")
        self.assertEqual(scale_bucket([0.5, 0.5, 0.2, 0.2]), "medium")
        self.assertEqual(scale_bucket([0.5, 0.5, 0.4, 0.4]), "large")
        t_box = [0.2, 0.2, 0.4, 0.4]
        self.assertEqual(classify_fn(t_box, "faucet", [{"box": t_box, "score": 0.2, "cls": "faucet"}], 0.35), "below_threshold_confidence")
        self.assertEqual(classify_fn(t_box, "faucet", [{"box": t_box, "score": 0.8, "cls": "sink"}], 0.35), "confused_with:sink")
        res = analyze_errors([{"id": "i1", "boxes": [t_box], "scores": [0.8], "classes": ["sink"],
                               "truth": [{"className": "faucet", "xywh": [0.3, 0.3, 0.2, 0.2]}]}],
                             {"i1": {"sourceId": "coco-lvis-2017"}}, 0.35)
        self.assertEqual(res["weakFnRootCauses"]["faucet:confused_with:sink"], 1)

    def test_v2_recovery_blocklists_priority_order_and_group_safe_splits(self):
        _, ids, _, a_names = locked_v3_blocklists([{"id": "coco-999", "imageId": "999", "author": "Test User"}])
        self.assertIn("999", ids)
        self.assertIn("test user", a_names)
        self.assertGreaterEqual(len(BAD_V2_HARD_NEG_IDS), 20)
        order = target_v1_resolution_order(
            {"records": [{"id": "s1", "boxes": [{"className": "sink"}]}, {"id": "a1", "boxes": [{"className": "air_conditioner"}]}]},
            {"v1Records": [{"id": "s1", "commercialEligible": False, "academicNcEligible": False, "rightsClass": "QUARANTINE_ATTRIBUTION_MISSING_HISTORICAL_PERMISSIVE"},
                           {"id": "a1", "commercialEligible": False, "academicNcEligible": False, "rightsClass": "QUARANTINE_ATTRIBUTION_MISSING_NONCOMMERCIAL"}]})
        self.assertEqual(order, ["a1", "s1"])
        kept = [{"id": "k1", "split": "test", "sha256": "a", "dhash": 0}, {"id": "k2", "split": "train", "sha256": "b", "dhash": 0xFFFFFFFFFFFFFFFF}]
        safe = assign_group_safe_splits(kept, [
            {"id": "n-test", "sha256": "a2", "dhash": 0, "boxes": [], "negative": True},
            {"id": "n-fresh", "sha256": "z", "dhash": 0x0F0F0F0F0F0F0F0F, "boxes": [], "negative": True},
        ])
        self.assertEqual([r["id"] for r in safe], ["n-fresh"])
        self.assertIn(safe[0]["split"], ("train", "val"))


if __name__ == "__main__":
    unittest.main()
