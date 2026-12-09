# Evidence index

All prior full-catalog, KB and V2 artifacts remain immutable;350 inputs/protected files checked against input-lock. Results concern local noncommercial research.

- [adapter-tests-final.log](evidence/adapter-tests-final.log)
- [backend-tests.log](evidence/backend-tests.log)
- [business-metrics.json](evidence/business-metrics.json)
- [candidate-lock.json](evidence/candidate-lock.json)
- [customer-tests-final.log](evidence/customer-tests-final.log)
- [customer-tests.log](evidence/customer-tests.log)
- [development-experiment.json](evidence/development-experiment.json)
- [development.log](evidence/development.log)
- [diff-check.json](evidence/diff-check.json)
- [failure-analysis.json](evidence/failure-analysis.json)
- [input-lock.json](evidence/input-lock.json)
- [missing-19.json](evidence/missing-19.json)
- [python-tests-final.log](evidence/python-tests-final.log)
- [python-tests-rerun.log](evidence/python-tests-rerun.log)
- [python-tests.log](evidence/python-tests.log)
- [real-cli-contract.json](evidence/real-cli-contract.json)
- [reference-supplement.json](evidence/reference-supplement.json)
- [results-summary.json](evidence/results-summary.json)
- [serving-health.json](evidence/serving-health.json)
- [source-bon-nuoc-may-bom-phao-nuoc.json](evidence/source-bon-nuoc-may-bom-phao-nuoc.json)
- [source-check.log](evidence/source-check.log)
- [source-may-lanh-dieu-hoa.json](evidence/source-may-lanh-dieu-hoa.json)
- [source-tu-dong-tu-mat.json](evidence/source-tu-dong-tu-mat.json)
- [supplement.log](evidence/supplement.log)
- [target-decisions.json](evidence/target-decisions.json)
- [targeted-source-check.json](evidence/targeted-source-check.json)
- [typecheck-final.log](evidence/typecheck-final.log)
- [typecheck.log](evidence/typecheck.log)
- [verification.json](evidence/verification.json)
- [verification.log](evidence/verification.log)

[Evidence SHA256](evidence/artifact-hashes.json). New reference pixels remain under .detector-data/targeted-ai-readiness; source/rights/review/SHA stored in reference-supplement. Software tests are not phone or production acceptance.

Reproduce offline audit: `python3 audit.py`, `python3 report.py`. Real calibration ablation: `ai-service/.venv-detector/bin/python <this-folder>/development.py`; no test access. Verify: same interpreter with `verify.py`. Collection scripts are optional network steps and must not overwrite approved supplement records; not needed to reproduce audit.
