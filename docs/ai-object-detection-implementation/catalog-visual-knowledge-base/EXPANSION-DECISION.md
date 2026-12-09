# Expansion decision — no production activation

Evidence supports continuing **short English + subtype prompt ensembles** and a larger reviewed image bank. On the current eight-target test, image/subtype retrieval and calibrated fusion are promising but not uniformly better across precision, coverage and unknowns. No method has demonstrated reliable support for all 15 priority targets or 66 visual targets. Do not train YOLO V3, auto-expand serving coverage, or call references independent test evidence.

Data/index delivered: 129 references, 13/15 target UUIDs, 27 observed subtype IDs. Three targets meet 20–30 references, seven priority targets have no new positive test. No known image rights → quarantine; no good semantic source → explicit gap. Additional subtype generic entries keep fuel/technology/installation unverified instead of inventing facts.

44 untrained physical targets: use subtype identity prompts and reference candidates with a manual picker. Start with the 8 tested targets; complete each target's missing subtype/reference/calibration/test before considering support. Remaining physical targets are ontology-only or reference-only; no blind transitive accuracy claim. Classification training is a **conditional next experiment** only after prompt/reference failure persists on sufficient valid focused images; detection training only if localization in multi-object scenes is needed and user-focused crops/pretrained proposals fail. Current run proves neither is mandatory for every target.

12 context targets: keep separate scene strategy (house, room, office/shop, garden and technical installations). Use whole-scene reference embeddings, scene-level calibration and scope questions; a visible kitchen does not determine a repair or cleaning service. User selects scope and existing DB target/services. Do not mix room scene prototypes with crop object prototypes and assume comparable thresholds.

4 non-visual targets: whole-house electrics, room electrics, fixed-equipment supply circuit, electrical survey stay manual. Their services remain available from DB; no image diagnosis. For visually ambiguous functional classes (smart vs ordinary switch, RCD vs MCB, plumbing pump vs electrical pump parts), require customer scope/type confirmation even if image identity is plausible.

Next bounded batch: first fill wire/pipe semantic gaps and untested appliance subtypes with original rights records; add minimum per-target test evidence and in-catalog non-reference challengers, plus visually close OOD (ordinary pots, gas/electric hob confusions, empty pots and synthetic plants). New camera/photo instances separated across pools; do not tune the now disclosed 66-image test or old V3/V4. Use a new versioned run and freeze ontology/index/calibration before testing. Avoid thousands of images or automatic box labeling.

Suggested future research gate remains the previous roadmap proposal: raw/gated metric meanings declared; Top-1≥85%, Top-3 availability≥95%, accepted precision≥95%, positive coverage≥70%, OOD FPR≤5% with CI, mapping100%, representative ≥30 positives/target and ≥100 OOD/hard negatives. This proposal is not a changed detection acceptance gate or an approval request. This run is insufficient: precision/coverage/sample size do not satisfy that combined evidence. Preview not integrated.

Full catalog decision matrix (no target silently dropped):

| Target UUID | Target | Strategy decision | Ref / Test | Basis |
| --- | --- | --- | --- | --- |
| 043e30bc-6493-4f96-82b6-e6a2f26e4bf2 | Máy nước uống nóng lạnh | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| 059da690-c6be-46a8-83d5-d96e250cbe4f | Hàng rào cây / Bồn hoa / Vườn rau | SCENE_STRATEGY_PENDING_VALID_DATA | 0 / 0 | Scene-level reference/prompt pilot + scope confirmation; no context test in this run |
| 07174301-9fd2-4a3e-b3da-2b43303663e6 | Khu vực bếp / Thiết bị bếp bên ngoài | SCENE_STRATEGY_PENDING_VALID_DATA | 0 / 0 | Scene-level reference/prompt pilot + scope confirmation; no context test in this run |
| 1746c918-2fb7-41ac-a111-5c3e807616bf | Máy sấy quần áo | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| 199c79fa-7e5d-424f-bb45-f2fd9242024f | Nguồn điện / Adapter / Bộ nguồn | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| 1c1b61c3-be55-4d27-8a32-46410e2a2017 | Công tắc thông minh / Relay | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| 215bc4ef-6d9d-49ec-841f-4a9fb91868f5 | Ổ cắm thông minh / Hẹn giờ | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| 2e1b524a-80c8-409d-aa30-e4c8ca71bfbd | Sofa / Nệm / Thảm / Rèm | PROMPT_AND_REFERENCE_PILOT_ONLY | 29 / 4 | 4 independent positive test image(s); too small for support/training verdict |
| 2f246a0e-3617-4083-83da-2713460741cb | Đèn ngoài trời / Sân vườn | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| 2fe406ed-6aae-4f00-b90f-b262e69645e5 | Điện cửa cuốn / Cổng tự động | SCENE_STRATEGY_PENDING_VALID_DATA | 0 / 0 | Scene-level reference/prompt pilot + scope confirmation; no context test in this run |
| 31a46f93-b19d-46e0-89ec-de97705944e4 | Máy lọc không khí / Máy hút ẩm | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| 32acffd8-6255-49b1-8035-eb34a5dff180 | Thảm cỏ / Bãi cỏ | SCENE_STRATEGY_PENDING_VALID_DATA | 0 / 0 | Scene-level reference/prompt pilot + scope confirmation; no context test in this run |
| 349b1f3b-5664-4ba4-a3c4-567c16c58ca0 | Văn phòng / Cửa hàng | SCENE_STRATEGY_PENDING_VALID_DATA | 0 / 0 | Scene-level reference/prompt pilot + scope confirmation; no context test in this run |
| 34f7d2f7-e63f-4081-b968-2b8275cab527 | Bộ sạc xe điện / Ổ cắm sạc | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| 36d41107-3c4a-4a4e-9aa1-22cba07aed57 | Dây điện / Cáp điện | SOURCE_OR_SEMANTIC_MAPPING_GAP | 0 / 0 | No suitable reviewed image in bounded sources; no forced near-object mapping |
| 3a9061ae-55b0-4130-b48c-7b6f1c281247 | Phễu thoát sàn / Khu vực phòng tắm | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| 3d946ff9-d116-4d07-9f38-c175669f74ed | Máy lạnh / Điều hòa | KEEP_EXISTING_RESEARCH_PREVIEW | 0 / 0 | Existing detector quality gate unchanged; subtype coverage not assumed |
| 42c03e7a-0da1-446a-ae1e-db7783716016 | Máy hút mùi | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| 44c6d84b-0c8c-44f0-855b-36aff9d8222a | Máy rửa chén / Máy rửa bát | REFERENCE_AVAILABLE_NO_INDEPENDENT_TEST | 5 / 0 | 5 reviewed reference(s); no target accuracy claim |
| 470acb27-41b1-4d36-9ee3-84b9bbc857de | Tủ điện / Bảng điện | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| 47c02e77-5604-49ae-8ca7-a38f619acd0d | Bồn nước / Máy bơm / Phao nước | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| 481e60aa-a20b-466e-8ae0-c581284e67ee | Hệ thống điện toàn nhà | MANUAL_ONLY | 0 / 0 | Non-visual work/scope; do not encode task as object |
| 484e7b6f-469e-4b22-acd8-bae2b7ea60a1 | Aptomat / CB / MCB | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| 492a7d40-96f6-4b1a-8146-34956f8a95f8 | Quạt trần / Quạt treo tường | KEEP_EXISTING_RESEARCH_PREVIEW | 0 / 0 | Existing detector quality gate unchanged; subtype coverage not assumed |
| 4f2dd034-f575-49b6-a913-cea3a620b618 | Lavabo / Chậu rửa / Bồn rửa | KEEP_EXISTING_RESEARCH_PREVIEW | 0 / 0 | Existing detector quality gate unchanged; subtype coverage not assumed |
| 520cae18-9d24-4109-850f-1752f26f05ee | Vòi nước / Vòi sen | KEEP_EXISTING_RESEARCH_PREVIEW | 0 / 0 | Existing detector quality gate unchanged; subtype coverage not assumed |
| 521d7ce8-9e72-492e-b0cd-4eb88508f58d | Tủ lạnh / Tủ lạnh side-by-side | KEEP_EXISTING_RESEARCH_PREVIEW | 0 / 0 | Existing detector quality gate unchanged; subtype coverage not assumed |
| 53a59ef2-9ffe-4206-940f-bc364951b917 | Kiểm tra / Khảo sát sự cố điện | MANUAL_ONLY | 0 / 0 | Non-visual work/scope; do not encode task as object |
| 56725529-2a0c-4bdf-a437-4f18d98b5939 | Cảm biến / Thiết bị tự động | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| 56d03ad1-b3a0-469a-bf79-ec9e83d23e08 | Hộp nối điện / Hộp kỹ thuật | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| 5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea | Tủ đông / Tủ mát | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| 5ef7b978-d4dc-4287-b119-19926b473bac | Nhà vệ sinh / Phòng tắm | SCENE_STRATEGY_PENDING_VALID_DATA | 0 / 0 | Scene-level reference/prompt pilot + scope confirmation; no context test in this run |
| 65f531cd-165d-4feb-b69f-922398fde6db | Nồi cơm điện / Nồi áp suất điện | REFERENCE_AVAILABLE_NO_INDEPENDENT_TEST | 1 / 0 | 1 reviewed reference(s); no target accuracy claim |
| 667cd41a-d6ab-42fa-808c-08898ba947dc | Đèn trang trí / Đèn chùm | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| 72afafec-8d91-4ed9-b153-238d314ddfdf | Điện mặt trời / Inverter | SCENE_STRATEGY_PENDING_VALID_DATA | 0 / 0 | Scene-level reference/prompt pilot + scope confirmation; no context test in this run |
| 78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3 | Bồn cầu / Két nước | KEEP_EXISTING_RESEARCH_PREVIEW | 0 / 0 | Existing detector quality gate unchanged; subtype coverage not assumed |
| 79d5736c-c8e1-4514-a9ce-e01899beffa9 | Bếp từ / Bếp hồng ngoại | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| 812864e5-2682-4d13-bbd4-5c22aba656cd | Máy xay / Máy ép / Máy đánh trứng | KEEP_EXISTING_RESEARCH_PREVIEW | 0 / 0 | Existing detector quality gate unchanged; subtype coverage not assumed |
| 82430f58-a332-4d4f-aa99-5c27f888a0e7 | Máy lọc nước RO / Nano | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| 863b2a1d-05f2-4792-beaa-4073e6197141 | Bếp gas / Bếp gas âm | PROMPT_AND_REFERENCE_PILOT_ONLY | 8 / 3 | 3 independent positive test image(s); too small for support/training verdict |
| 8c5b11b7-adfe-4c5d-a3b6-fd7afbf53636 | Bình nóng lạnh điện | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| 8e1a07e4-134d-4214-8841-ad2969a584fa | Máy làm mát / Quạt điều hòa | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| 8e1b308f-a8cd-4de8-9a30-6db52cfdb32c | Đèn sự cố / Đèn thoát hiểm | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| 8ea8b042-3418-4ec9-8cd7-5c71b899a183 | Cửa kính / Cửa sổ / Ban công | PROMPT_AND_REFERENCE_PILOT_ONLY | 20 / 3 | 3 independent positive test image(s); too small for support/training verdict |
| 93797cd8-e539-456e-a38f-f76316e84107 | Thiết bị đo điện / Công tơ điện | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| 9a3f2d63-e61b-4d6c-8ff0-15e179c15d02 | Thiết bị chống rò / Chống giật | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| 9b5276c6-9692-46be-a8ad-f3e1afdac569 | Quạt thông gió / Quạt hút | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| 9e70ad4f-39e3-44f9-90d6-cb70c8ce9fbe | Nguồn cấp cho thiết bị cố định | MANUAL_ONLY | 0 / 0 | Non-visual work/scope; do not encode task as object |
| a265bdb4-3c9f-4d0a-bcba-1f0722c8b420 | Bàn ủi / Bàn là hơi nước | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| a289a9b0-6cb9-4d94-b3a3-3ff6dd55e1f7 | Lò nướng / Nồi chiên không dầu | PROMPT_AND_REFERENCE_PILOT_ONLY | 7 / 2 | 2 independent positive test image(s); too small for support/training verdict |
| a9f91e3c-16d5-484d-92bf-68c526ac9606 | Quạt điện / Quạt đứng / Quạt bàn | REFERENCE_AVAILABLE_NO_INDEPENDENT_TEST | 1 / 0 | 1 reviewed reference(s); no target accuracy claim |
| aa15b0ce-a9e6-4faf-9c87-1d5102d339f5 | Tiếp địa / Chống sét | SCENE_STRATEGY_PENDING_VALID_DATA | 0 / 0 | Scene-level reference/prompt pilot + scope confirmation; no context test in this run |
| ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 | Máy hút bụi / Robot hút bụi | REFERENCE_AVAILABLE_NO_INDEPENDENT_TEST | 2 / 0 | 2 reviewed reference(s); no target accuracy claim |
| b45c19d2-93d2-43ac-8330-87d223d941b4 | Bóng đèn / Đèn LED | PROMPT_AND_REFERENCE_PILOT_ONLY | 9 / 4 | 4 independent positive test image(s); too small for support/training verdict |
| b5e21dc2-ed41-4aaa-9f0f-8f5f5aaf025c | Chuông cửa / Nút nhấn | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| bc70283c-4093-4574-aa3f-f5ef1fcdb353 | Máy bơm nước – Phần điện | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| c3e13154-aeb8-4c3f-a6d3-6fa4f20566df | Lò vi sóng | KEEP_EXISTING_RESEARCH_PREVIEW | 0 / 0 | Existing detector quality gate unchanged; subtype coverage not assumed |
| ca1e389e-6302-4a19-a086-5c815a836473 | Ổ cắm điện | KEEP_EXISTING_RESEARCH_PREVIEW | 0 / 0 | Existing detector quality gate unchanged; subtype coverage not assumed |
| cc0ab115-0758-4fd3-a4ad-b10a68cd0cdb | Hệ thống tưới / Sân vườn tổng thể | SCENE_STRATEGY_PENDING_VALID_DATA | 0 / 0 | Scene-level reference/prompt pilot + scope confirmation; no context test in this run |
| cc357a32-647e-4598-9c0c-86c6d62f2427 | Hệ thống điện phòng | MANUAL_ONLY | 0 / 0 | Non-visual work/scope; do not encode task as object |
| cf864eb2-ba2a-4dd8-8b8f-d13602981783 | Nhà ở / Căn hộ | SCENE_STRATEGY_PENDING_VALID_DATA | 0 / 0 | Scene-level reference/prompt pilot + scope confirmation; no context test in this run |
| d9924692-19d1-4185-9e35-b381953c42a3 | Bể tự hoại / Hố ga / Cống thoát | SCENE_STRATEGY_PENDING_VALID_DATA | 0 / 0 | Scene-level reference/prompt pilot + scope confirmation; no context test in this run |
| e6e9a725-4058-4af4-83b7-a35fc91af354 | Cây bóng mát / Cây lớn | PROMPT_AND_REFERENCE_PILOT_ONLY | 11 / 1 | 1 independent positive test image(s); too small for support/training verdict |
| eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Máy giặt / Máy giặt sấy | KEEP_EXISTING_RESEARCH_PREVIEW | 0 / 0 | Existing detector quality gate unchanged; subtype coverage not assumed |
| ec503642-d273-4742-bf35-e8b3d509e7e5 | Ổn áp / UPS / Bộ lưu điện | ONTOLOGY_ONLY_NOT_EVALUATED | 0 / 0 | Expand after representative reference/calibration/test; pretrained feasibility unproven |
| ee850727-ccde-4173-8b16-41e7be8065ca | Sàn nhà / Tường / Trần / Nội thất | SCENE_STRATEGY_PENDING_VALID_DATA | 0 / 0 | Scene-level reference/prompt pilot + scope confirmation; no context test in this run |
| f27226de-570a-4c1e-84b5-dc419fe9c32e | Đường ống cấp / thoát nước | SOURCE_OR_SEMANTIC_MAPPING_GAP | 0 / 0 | No suitable reviewed image in bounded sources; no forced near-object mapping |
| f2b5a73e-b1e3-45c2-97c1-a09015ad18b6 | Công tắc điện | REFERENCE_AVAILABLE_NO_INDEPENDENT_TEST | 2 / 0 | 2 reviewed reference(s); no target accuracy claim |
| f37e014f-c25d-4bcf-a5de-af804d32bd40 | Máy pha cà phê / Ấm siêu tốc | PROMPT_AND_REFERENCE_PILOT_ONLY | 12 / 4 | 4 independent positive test image(s); too small for support/training verdict |
| fbcd5b31-5530-43ba-b35b-a32d25479477 | Cây cảnh / Chậu cây | PROMPT_AND_REFERENCE_PILOT_ONLY | 22 / 2 | 2 independent positive test image(s); too small for support/training verdict |

