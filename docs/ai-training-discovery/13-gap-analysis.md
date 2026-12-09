# Gap analysis

Khảo sát 05/12/2026 Asia/Ho_Chi_Minh; working tree branch vanvi-update.

Trạng thái: VERIFIED_CODE=source; VERIFIED_DATABASE=DB; VERIFIED_RUNTIME=thực thi; VERIFIED_EXTERNAL=nguồn ngoài; INFERRED=suy luận; PROPOSED=đề xuất; UNKNOWN=chưa xác định; NOT_APPLICABLE. NOT VERIFIED=chưa kiểm.

## Twelve target stages — present status VERIFIED_CODE/RUNTIME; new work PROPOSED

| Work | Current status | Reusable | Build/extend | Dependency | Blocker |
|---|---|---|---|---|---|
| 1Read DB objects | IMPLEMENTED catalog/Prisma | UUID/slug/category/aiPrompts | freeze snapshot+ontology | DB read | group/scene taxonomy |
| 2Search dataset | official CLI available/local absent | web metadata research | candidate scoring/review job | SDK/auth/network | Universe shell403 |
| 3Download | ingest/prepare toolkit;download NOT VERIFIED | source profiles/import validation | version-pin/checksum downloader | key/quota/license | SDK/key absent |
| 4Normalize/merge | AI01 exporters/YOLO checks exist | normalization pipeline | general target ontology | review mapping | grouped targets |
| 5Dedup | exact/pixel/phash/group code;local leak | existing validators | integrate all sources before split | source/group IDs | 210cross-split hashgroups |
| 6Negatives | synthetic other_unclear/trial gates | negative annotation gates | real OOD/negative coverage | complete labels | independent OOD absent |
| 7Split | existing splits leak;group split code | frozen group hash split | clean train/val/test | dedup/provenance | external root absent |
| 8Train | classification history+detection trial scripts | Ultralytics isolated runner | object model config/trial | clean data/local base weights | CPU/RAM/disk+data |
| 9Evaluate | CSV/observer eval files | eval scripts | independent per-object metrics | expert test set | history not quality guarantee |
| 10Version | manifest/release/checksums | artifact patterns | unified registry/promotion/rollback | storage/policy | no unified lifecycle |
| 11Integrate | CLIP object contract/manual service flow | DB validation/app | detector loader/class adapter | mapped ontology | cannot blind swap weights |
| 12Customer test | component tests/navigation | existing UI/booking | physical-device E2E | auth/storage/test env | not run mutation flow |

## Recommended scope — PROPOSED

Reuse catalog/active relationship validation/prices/manual service flow,Customer camera/library/focus/manual selection/booking,AI01 source profile/journal/dedup/YOLO export validations. Extend AI with detector loader+versioned class→target adapter+independent evaluation. Replace synthetic/leaked data as acceptance benchmark with reviewed real/group-disjoint data. Do not automatically delete historical artifacts or override deployed weights.

Automation candidates: snapshotDB,metadata search,approved-version download,format/box sanity/hash/phash/grouping/splits/train/eval/contract checks. Human decisions: target/class boundaries,scene vs object,source/rights,exhaustive labels,acceptance metrics and release approval. Migration only if registry/schema design needs it;not inherent requirement for file manifest. Keep Worker FaceID/account/order workflow outside object detector scope.

Risks: subtype ambiguity,many-to-one targets,false diagnosis from identity,augmented leakage,uncalibratedOOD,stale fallback/non-durable catalog sync,mobile vs backend timeout overlap,missing external roots,CPU/RAM/disk pressure.
