# Blockers và open questions

Khảo sát 05/12/2026 Asia/Ho_Chi_Minh; working tree branch vanvi-update.

Trạng thái: VERIFIED_CODE=source; VERIFIED_DATABASE=DB; VERIFIED_RUNTIME=thực thi; VERIFIED_EXTERNAL=nguồn ngoài; INFERRED=suy luận; PROPOSED=đề xuất; UNKNOWN=chưa xác định; NOT_APPLICABLE. NOT VERIFIED=chưa kiểm.

## Verified blockers

1. VERIFIED_RUNTIME: synthetic classification data has210cross-split SHA256groups;not independent acceptance set.
2. VERIFIED_CODE/INFERRED:70business targets include groups/spaces/systems;66visual prompt candidates not66approved bbox classes. Need approved detector ontology/mapping.
3. VERIFIED_RUNTIME: `/home/vanvi/Work/datasetai` missing;referenced raw/source journal/label/license metadata unavailable.
4. VERIFIED_RUNTIME:local Roboflow SDK/key absent in checked sources;Universe shell403;auth/quota/download not tested.
5. VERIFIED_RUNTIME:torch CPU usable only,~4GiBavailable RAM/~16GiBdisk;training scale not benchmarked.
6. VERIFIED_CODE:active YOLO classifier6categories cannot become object detector by blind weight swap.

## UNKNOWN / NOT VERIFIED

- Independent per-object70target quality,multi-instance recall,OOD false acceptance,threshold calibration.
- Exact cached CLIP serialization/revision chosen by existing process;publisher checksum/chain of custody and local fine-tuning history.
- Per-image provenance/license,exhaustive bbox labels,original counts,near duplicates of missing raw packs.
- Roboflow account scopes/quota/authenticated download and exportability of all candidate versions;only AIRv1 advertises checked YOLOformats.
- Most targets lack verified dataset candidate;UNKNOWN does not prove no dataset exists.
- GPU driver version/dedicatedVRAM;CPU/cloud training speed/capacity/account/quota.
- Full DB migration drift beyond scoped catalog/analysis/symptom columns/constraints.
- Physical Android/iOS camera→storage→AI→ordercreation E2E;not executed to avoid writes.
- Full suite and line coverage,trial reproducibility/human label approval.

## Decisions before implementation — PROPOSED

Choose priority target classes,detection vs scene scope,subtypes and many-to-one visual→business mapping. Approve sources/rights/version/format,label review and per-class/OOD acceptance criteria;independent test set separate from prompt tuning. Choose compute/budget/disk,metadata file registry vs DB,promotion/rollback and whether box/multi-instance API/UI is in scope. No user password/API key required in discovery report. No proposed actions executed.
