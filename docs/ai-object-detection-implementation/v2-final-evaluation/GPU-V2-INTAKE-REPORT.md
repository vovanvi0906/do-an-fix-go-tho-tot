# GPU V2 Intake & Provenance Verification Report (`RESEARCH_ONLY`)

## 1. Archive & Stream Integrity
- **Archive**: `/home/vanvi/Downloads/fixgo-mc10-gpu-export-20261206T203036228690Z.zip` (`1,767,217,690` bytes)
- **Archive SHA-256**: `8d7b1aea43555eee58c68965973bc2f8c41ae0c67dc739213426e9db96e46156`
- **ZIP CRC check (`testzip`)**: Passed (`0` errors)
- **Inventory verification**: `104/104` non-directory files matched `export-manifest.json` with `0` SHA-256 mismatches via streaming verification (`verify_inventory`).
- **Selective Extraction**: Skipped `60` intermediate checkpoints (`run/weights/epoch0.pt`..`epoch59.pt`, `1,818.81 MB` uncompressed) to preserve disk budget (`7.8 GiB` free on `/`, mandatory `>= 6.0 GiB` reserve). Only `23.77 MB` (`24M` on disk) of operational weights, metadata, curves, and plots were unpacked to `.detector-data/gpu-imports-v2/8d7b1aea43555eee58c68965973bc2f8c41ae0c67dc739213426e9db96e46156/`.

## 2. Emergency Backup Cross-Check
Verified independently against `/home/vanvi/Downloads/fixgo-v2-emergency-backup.zip` (`SHA-256: 1b8242b99a14f29ec0a206617cd8b9fa250a954adb2164bae175fe9caebfecf6`):
- `best.pt`: `2dc3ea187ea1f0acdca7c362eb2e2c8c8f4954f3b5ec7d9776f9a85ec8506ead` (**EXACT MATCH**)
- `last.pt`: `7b9be40b50af7bad396b54d9f3f0733076dd9f675954d8c00bee11a0f2fa06ba` (**EXACT MATCH**)
- `results.csv`: `b9f964253ade56459da835c7b2873355afaa22ef7a07c157762c9ea564f6ef01` (**EXACT MATCH**)
- `args.yaml`: `9e1cb1331ab5e4158ac5a2a7dcd573cd7090c86e3de7df86d0cd86309f09c553` (**EXACT MATCH**)

## 3. Provenance, Runtime & Checkpoint Verification
- **Dataset Pin**: Matches V2 YAML manifest (`904f5df1492170a2b7c9fd7fb4ce048d1eef1e60bc8438e1dd5a7d74f1e26806`: `1,179 train / 227 val / 237 test`).
- **Class Mapping Pin**: Exact match (`fde477cd51a6ee92072b5c5f82b3f0fcc33d77d39563bfb4e74143a53e283269`).
- **Training Config Pin**: Exact match with `v2-gpu-train-config.json` (`epochs=60, patience=20, imgsz=640, batch=16, optimizer=AdamW, lr0=0.0005, freeze=0, seed=42`).
- **Recovered Metadata Audit**: `provenance.json` (`391B`) and `run/provenance.json` (`390B`) parse identically (`1` trailing newline difference). `run/runtime.json` reports `Tesla T4`, `CUDA 13.0`, `PyTorch 2.14.1+cu130`, `Ultralytics 8.4.188`, `Python 3.13.16`. Local `.venv-detector` uses matching `torch 2.14.1+cu130` & `ultralytics 8.4.188` on CPU (`Python 3.14.4`).
- **Checkpoint Security**: `inspect_checkpoint` safe-globals check passed against Stage-2 baseline (`c5b84289...`); `task='detect'`, `nc=10`, classes exact. Both finalized `best.pt` and `last.pt` have `epoch=-1, optimizerPresent=false` (normal Ultralytics finalized state after 60/60 epochs).
- **Seal Integrity**: `finalTestPerformed=false`, `approved=false`, `activated=false`.

## 4. Lineage & License Constraints
- Pretrained base: Ultralytics `yolov8n.pt` (`AGPL-3.0`) -> Stage 2 (`c5b84289...`) -> V2 (`2dc3ea18...`).
- Dataset V2 (`1,643` images): `CC BY 2.0` (`1,486`), `CC BY-NC-SA 2.0` (`83`), `CC BY-SA 2.0` (`40`), `CC BY-NC 2.0` (`33`), `CC0 1.0` (`1`).
- **Conclusion**: Strictly `RESEARCH_ONLY`; cannot be released/distributed commercially as proprietary weights.
