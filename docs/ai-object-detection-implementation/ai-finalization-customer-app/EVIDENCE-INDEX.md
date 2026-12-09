# Evidence index

Read raw logs with their stated scope. No software test is a phone user-flow verification. Test logs retain their original formatting; whitespace checks cover source/docs/JSON.

- [ai-tests.log](evidence/ai-tests.log)
- [backend-tests.log](evidence/backend-tests.log)
- [catalog-after-readonly.json](evidence/catalog-after-readonly.json)
- [catalog-readonly.json](evidence/catalog-readonly.json)
- [customer-first.log](evidence/customer-first.log)
- [customer-tests-final.log](evidence/customer-tests-final.log)
- [customer-tests.log](evidence/customer-tests.log)
- [feedback-tests.log](evidence/feedback-tests.log)
- [final-verification.log](evidence/final-verification.log)
- [input-lock.json](evidence/input-lock.json)
- [live-catalog-contract.json](evidence/live-catalog-contract.json)
- [live-catalog-contract.log](evidence/live-catalog-contract.log)
- [live-inference.json](evidence/live-inference.json)
- [live-inference.log](evidence/live-inference.log)
- [model-registry.json](evidence/model-registry.json)
- [results-summary.json](evidence/results-summary.json)
- [runtime-checks.json](evidence/runtime-checks.json)
- [typecheck-final.log](evidence/typecheck-final.log)
- [typecheck-first.log](evidence/typecheck-first.log)
- [ui-recheck.log](evidence/ui-recheck.log)

[SHA256 evidence ledger](evidence/artifact-hashes.json). Research/protected457 inputs and model/config69 hashes verified unchanged. Catalog before/after same version in read-only transactions.

Reproduce local checks: `python3 <this-folder>/verify_final.py`; report generation: `python3 <this-folder>/model_registry.py`, `python3 <this-folder>/thesis_package.py`. Live contract: `ai-service/.venv-detector/bin/python <this-folder>/live_inference.py`, then `node <this-folder>/live_catalog_contract.cjs`. Live script only uses calibration/synthetic input; no final-test pixels. Do not rerun historical final evaluation to tune.
