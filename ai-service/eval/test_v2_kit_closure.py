"""Isolated dependency-closure regression tests for V2 Colab GPU Kit and operating_metrics patch."""
import json, subprocess, sys, tempfile, unittest, zipfile
from pathlib import Path

from training.detection.v2_colab_package import DET_DIR, KIT_MODULES, build_v2_kit, verify_kit_closure

V2_KIT = Path(".detector-data/multiclass-v2-research/fixgo-v2-gpu-kit-research.zip")
PATCH_ZIP = Path(".detector-data/multiclass-v2-research/fixgo-v2-gpu-kit-patch-operating-metrics.zip")
YOLO_META = Path(".detector-data/multiclass-v2-research/yolo/dataset-manifest.json")
MAP_PATH = Path("docs/ai-object-detection-implementation/recovery/multiclass-class-mapping.json")


class V2KitClosureTests(unittest.TestCase):
    def _isolated_import_check(self, extracted_dir: Path):
        code = (
            "import sys; sys.path = [r'" + str(extracted_dir.resolve()) + "'] + "
            "[p for p in sys.path if 'site-packages' in p or 'lib/python' in p or 'lib-dynload' in p]; "
            "import colab_integrity, colab_training, operating_metrics; "
            "from colab_export import validate, export_run; "
            "res = operating_metrics.summarize([{'id':'1','negative':False,"
            "'truth':[{'className':'sink','xywh':[0.5,0.5,0.4,0.4]}],"
            "'boxes':[[0.3,0.3,0.7,0.7]],'scores':[0.9],'classes':['sink'],'latencyMs':5.0}], 0.35, 'sink'); "
            "assert res['precision'] == 1.0 and res['recall'] == 1.0"
        )
        proc = subprocess.run([sys.executable, "-c", code], cwd=extracted_dir, capture_output=True, text=True)
        self.assertEqual(proc.returncode, 0, msg=proc.stderr)

    def test_verify_kit_closure_rejects_missing_operating_metrics(self):
        with self.assertRaisesRegex(ValueError, r"MISSING_KIT_DEPENDENCY:colab_export\.py:operating_metrics"):
            verify_kit_closure(DET_DIR, ("colab_integrity.py", "colab_training.py", "colab_export.py"))

    def test_fixed_build_v2_kit_closure_and_isolated_imports(self):
        ds_meta = json.loads(YOLO_META.read_text())
        mapping = json.loads(MAP_PATH.read_text())
        with tempfile.TemporaryDirectory(dir=".detector-data") as td:
            tmp = Path(td)
            kit_zip, _ = build_v2_kit(ds_meta, mapping, out_dir=tmp / "out", cfg_dir=tmp / "cfg")
            with zipfile.ZipFile(kit_zip) as zf:
                names = set(zf.namelist())
                self.assertTrue(set(KIT_MODULES).issubset(names))
                zf.extractall(tmp / "extracted")
            self._isolated_import_check(tmp / "extracted")

    def test_patch_zip_recovers_shipped_v2_kit_in_isolation(self):
        with zipfile.ZipFile(PATCH_ZIP) as pz:
            self.assertEqual(pz.namelist(), ["operating_metrics.py"])
        with tempfile.TemporaryDirectory(dir=".detector-data") as td:
            ext = Path(td) / "fixgo-gpu-kit"
            with zipfile.ZipFile(V2_KIT) as zf:
                zf.extractall(ext)
            with zipfile.ZipFile(PATCH_ZIP) as pz:
                pz.extractall(ext)
            self._isolated_import_check(ext)

    def test_shipped_v2_kit_has_direct_closure_without_patch_and_export_skips_epochs(self):
        with tempfile.TemporaryDirectory(dir=".detector-data") as td:
            root = Path(td)
            ext = root / "kit"
            with zipfile.ZipFile(V2_KIT) as zf:
                zf.extractall(ext)
            self._isolated_import_check(ext)
            run, pkg = root / "run", root / "pkg"
            (run / "weights").mkdir(parents=True)
            pkg.mkdir()
            for fn in ("gpu-config.json", "class-mapping.json", "dataset-manifest.json", "provenance.json"):
                (pkg / fn).write_text(json.dumps({"scope": "RESEARCH_ONLY"}))
            for fn in ("weights/best.pt", "weights/last.pt", "weights/epoch0.pt", "weights/last.pt.partial", "args.yaml"):
                (run / fn).write_bytes(b"fixture")
            (run / "results.csv").write_text("epoch,fitness\n1,0.5\n")
            (run / "runtime.json").write_text(json.dumps({"gpu": "Tesla T4"}))
            (run / "validation-policy.json").write_text(json.dumps({"approved": False}))
            sys.path.insert(0, str(ext.resolve()))
            try:
                from colab_export import export_run
                arc = Path(export_run(run, pkg, root / "out"))
            finally:
                sys.path.pop(0)
            with zipfile.ZipFile(arc) as zf:
                names = set(zf.namelist())
                self.assertNotIn("run/weights/epoch0.pt", names)
                self.assertNotIn("run/weights/last.pt.partial", names)
                self.assertIn("run/provenance.json", names)
                self.assertIn("run/weights/best.pt", names)


if __name__ == "__main__":
    unittest.main()
