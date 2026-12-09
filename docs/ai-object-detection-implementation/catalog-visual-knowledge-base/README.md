# FixGo Catalog Visual Knowledge Base — RESEARCH_ONLY

Continues [catalog-expansion](../catalog-expansion/IMPLEMENTATION-ROADMAP.md), preserving its frozen results. New artifacts never replace serving models, Customer App code, database catalog, FaceID/PAD or payment/order flows.

Delivered: **70-target ontology**, 15-target pilot library with **129 reviewed references across 13 targets / 27 subtype IDs**, versioned NumPy CLIP index, calibration-only prompt/fusion selection, and one frozen comparison on **23 positive + 43 OOD** new test images. Reference 129, calibration 71, test 66, total 266 retained from 487 bounded candidates. Goal 20–30 reference images achieved for 3/15 targets; no inflated full-catalog coverage claim.

On this same new test, full66 prompt-ensemble raw Top-1 is 78.26% vs baseline 60.87%; Top-3 95.65% vs 86.96%. Fusion gated Top-1 69.57%, accepted precision 88.89%, OOD FPR 2/43. Retrieval comparisons use a smaller 13-target vocabulary; do not credit that vocabulary advantage solely to image references. Evidence is promising for the next research batch, insufficient for app integration or official support.

- [Visual ontology, all 70](VISUAL-ONTOLOGY.md) · [machine-readable ontology](visual-ontology.json)
- [Reference library, rights and coverage gaps](REFERENCE-LIBRARY.md)
- [Versioned embedding index, cache/update checks](EMBEDDING-INDEX.md)
- [Prompt calibration experiments](PROMPT-EXPERIMENTS.md)
- [Controlled comparison, definitions and uncertainty](CONTROLLED-COMPARISON.md)
- [All-target expansion decisions](EXPANSION-DECISION.md)
- [Customer App preview readiness](CUSTOMER-APP-PREVIEW.md)
- [Checklist](TASK-CHECKLIST.md) · [checkpoint](checkpoint.json)

Inspect current evidence without model inference or writes to DB:

```bash
ai-service/.venv-detector/bin/python docs/ai-object-detection-implementation/catalog-visual-knowledge-base/validate_run.py
```

Research image/cache/index files: `.detector-data/catalog-visual-knowledge-base/`. Each file's provenance is linked from the manifest. No paid cloud, new model weights, extra dependency installs or training. Minimum 6 GiB disk reserve is checked during acquisition. Do not rerun acquisition/review/prompt selection over this disclosed test; scripts protect the frozen run. Future work belongs in a new versioned research run.
