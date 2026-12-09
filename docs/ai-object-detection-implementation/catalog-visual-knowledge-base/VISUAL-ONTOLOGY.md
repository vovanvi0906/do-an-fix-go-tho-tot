# Catalog visual ontology — RESEARCH_ONLY

70 UUID / 6 category IDs từ DB, 66 visual, 4 manual. 188 visual subtypes là metadata nghiên cứu, không tạo target DB.

Subtype và attribute là dấu hiệu thị giác, không khẳng định loại nhiên liệu, công nghệ bóng đèn, chức năng điện hoặc hư hỏng. Source label không thay thế review. Ưu tiên 15 target ở đầu. “Sofa” có thêm upholstered armchair vì DB có dịch vụ Vệ sinh ghế nệm; không bao gồm ghế nhựa/ghế gỗ không bọc nệm.

## Bếp gas / Bếp gas âm

UUID `863b2a1d-05f2-4792-beaa-4073e6197141`; Category ID `0666ad90-ac9d-4d34-b04a-8925e7d1605d` (thiet-bi); English: Gas stove / Built-in gas hob.

Synonyms: Bếp gas; Bếp gas âm; Gas stove; Built-in gas hob.

Visual subtypes: bep-gas-bep-gas-am::01 = freestanding gas range; bep-gas-bep-gas-am::02 = built-in gas hob; bep-gas-bep-gas-am::03 = portable gas burner; bep-gas-bep-gas-am::04 = gas hob (form factor unverified).

Attributes: visible burner cap; pot supports; gas control knobs.
Common confusing objects: electric coil stove; induction hob; charcoal barbecue.

Positive text prompts: a photo of a gas cooktop.
Contextual prompts: a gas cooktop in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Bóng đèn / Đèn LED

UUID `b45c19d2-93d2-43ac-8330-87d223d941b4`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Light bulb / LED light.

Synonyms: Bóng đèn; Đèn LED; Light bulb; LED light.

Visual subtypes: bong-den-den-led::01 = incandescent bulb; bong-den-den-led::02 = LED bulb; bong-den-den-led::03 = CFL tube bulb; bong-den-den-led::04 = LED tube; bong-den-den-led::05 = LED panel; bong-den-den-led::06 = household bulb (technology unverified).

Attributes: bulb envelope or luminous tube/panel; electrical base.
Common confusing objects: decorative chandelier; outdoor light; glass bottle.

Positive text prompts: a photo of a electric light source.
Contextual prompts: a electric light source in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Cây bóng mát / Cây lớn

UUID `e6e9a725-4058-4af4-83b7-a35fc91af354`; Category ID `ef9682ad-e5dc-494e-a22f-45df72b68f9e` (lam-vuon); English: Shade tree / Large tree.

Synonyms: Cây bóng mát; Cây lớn; Shade tree; Large tree.

Visual subtypes: cay-bong-mat-cay-lon::01 = broadleaf shade tree; cay-bong-mat-cay-lon::02 = palm tree; cay-bong-mat-cay-lon::03 = conifer tree.

Attributes: visible trunk with substantial crown and scale context.
Common confusing objects: potted plant; flower closeup; leaf closeup.

Positive text prompts: a photo of a large shade tree.
Contextual prompts: a large shade tree in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Cây cảnh / Chậu cây

UUID `fbcd5b31-5530-43ba-b35b-a32d25479477`; Category ID `ef9682ad-e5dc-494e-a22f-45df72b68f9e` (lam-vuon); English: Ornamental plant / Potted plant.

Synonyms: Cây cảnh; Chậu cây; Ornamental plant; Potted plant.

Visual subtypes: cay-canh-chau-cay::01 = potted foliage plant; cay-canh-chau-cay::02 = potted flowering plant; cay-canh-chau-cay::03 = potted bonsai.

Attributes: living plant visibly rooted in container or ornamental planter.
Common confusing objects: large landscape tree; artificial plant; empty flowerpot.

Positive text prompts: a photo of a potted ornamental plant.
Contextual prompts: a potted ornamental plant in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Công tắc điện

UUID `f2b5a73e-b1e3-45c2-97c1-a09015ad18b6`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Light switch.

Synonyms: Công tắc điện; Light switch.

Visual subtypes: cong-tac-dien::01 = rocker light switch; cong-tac-dien::02 = toggle light switch; cong-tac-dien::03 = push-button wall switch.

Attributes: wall faceplate with mechanical switch actuator.
Common confusing objects: doorbell; wall outlet; smart control panel.

Positive text prompts: a photo of a wall light switch.
Contextual prompts: a wall light switch in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Cửa kính / Cửa sổ / Ban công

UUID `8ea8b042-3418-4ec9-8cd7-5c71b899a183`; Category ID `76c09b08-3231-4abd-be79-c2da76e06495` (giup-viec); English: Glass door / Window / Balcony.

Synonyms: Cửa kính; Cửa sổ; Ban công; Glass door; Window; Balcony.

Visual subtypes: cua-kinh-cua-so-ban-cong::01 = house window; cua-kinh-cua-so-ban-cong::02 = glass door; cua-kinh-cua-so-ban-cong::03 = balcony glazing.

Attributes: architectural glass panes in fixed frames or balcony railing.
Common confusing objects: car window; doorway without glass; curtain.

Positive text prompts: a photo of a household glazing.
Contextual prompts: a household glazing in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Dây điện / Cáp điện

UUID `36d41107-3c4a-4a4e-9aa1-22cba07aed57`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Electrical wire / Power cable.

Synonyms: Dây điện; Cáp điện; Electrical wire; Power cable.

Visual subtypes: day-dien-cap-dien::01 = insulated single-core wire; day-dien-cap-dien::02 = multicore cable; day-dien-cap-dien::03 = exposed cable bundle.

Attributes: flexible insulated conductors; cut copper ends or spooled cable.
Common confusing objects: water hose; pipe; network cable.

Positive text prompts: a photo of a electrical cable.
Contextual prompts: a electrical cable in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Đường ống cấp / thoát nước

UUID `f27226de-570a-4c1e-84b5-dc419fe9c32e`; Category ID `2a367f64-e8b2-4b94-8227-f5058c842af8` (sua-nuoc); English: Water supply pipe / Drain pipe.

Synonyms: Đường ống cấp; thoát nước; Water supply pipe; Drain pipe.

Visual subtypes: duong-ong-cap-thoat-nuoc::01 = PVC drain pipe; duong-ong-cap-thoat-nuoc::02 = metal water supply pipe; duong-ong-cap-thoat-nuoc::03 = exposed plumbing fittings.

Attributes: rigid cylindrical pipes; elbows and couplings.
Common confusing objects: electrical conduit; flexible cable; irrigation line.

Positive text prompts: a photo of a plumbing pipe.
Contextual prompts: a plumbing pipe in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Lò nướng / Nồi chiên không dầu

UUID `a289a9b0-6cb9-4d94-b3a3-3ff6dd55e1f7`; Category ID `0666ad90-ac9d-4d34-b04a-8925e7d1605d` (thiet-bi); English: Oven / Air fryer.

Synonyms: Lò nướng; Nồi chiên không dầu; Oven; Air fryer.

Visual subtypes: lo-nuong-noi-chien-khong-dau::01 = electric oven; lo-nuong-noi-chien-khong-dau::02 = toaster oven; lo-nuong-noi-chien-khong-dau::03 = basket air fryer; lo-nuong-noi-chien-khong-dau::04 = oven-style air fryer; lo-nuong-noi-chien-khong-dau::05 = domestic oven (fuel unverified).

Attributes: glazed oven door with cavity racks or enclosed air fryer basket.
Common confusing objects: microwave; wood-fired oven; fireplace; gas stove.

Positive text prompts: a photo of a electric oven appliance.
Contextual prompts: a electric oven appliance in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Máy hút bụi / Robot hút bụi

UUID `ac770808-e06b-4f11-8c0d-ea2c5ca4ab55`; Category ID `0666ad90-ac9d-4d34-b04a-8925e7d1605d` (thiet-bi); English: Vacuum cleaner / Robot vacuum.

Synonyms: Máy hút bụi; Robot hút bụi; Vacuum cleaner; Robot vacuum.

Visual subtypes: may-hut-bui-robot-hut-bui::01 = canister vacuum; may-hut-bui-robot-hut-bui::02 = upright vacuum; may-hut-bui-robot-hut-bui::03 = stick vacuum; may-hut-bui-robot-hut-bui::04 = robot vacuum; may-hut-bui-robot-hut-bui::05 = vacuum floor nozzle.

Attributes: suction nozzle; hose or floor robot disc.
Common confusing objects: floor polisher; steam mop; air purifier.

Positive text prompts: a photo of a vacuum cleaner.
Contextual prompts: a vacuum cleaner in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Máy pha cà phê / Ấm siêu tốc

UUID `f37e014f-c25d-4bcf-a5de-af804d32bd40`; Category ID `0666ad90-ac9d-4d34-b04a-8925e7d1605d` (thiet-bi); English: Coffee machine / Electric kettle.

Synonyms: Máy pha cà phê; Ấm siêu tốc; Coffee machine; Electric kettle.

Visual subtypes: may-pha-ca-phe-am-sieu-toc::01 = coffee machine; may-pha-ca-phe-am-sieu-toc::02 = electric kettle.

Attributes: coffee brewing body with carafe or kettle with powered base; handle and spout.
Common confusing objects: stovetop kettle; coffee cup; water dispenser.

Positive text prompts: a photo of a countertop beverage appliance.
Contextual prompts: a countertop beverage appliance in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Máy rửa chén / Máy rửa bát

UUID `44c6d84b-0c8c-44f0-855b-36aff9d8222a`; Category ID `0666ad90-ac9d-4d34-b04a-8925e7d1605d` (thiet-bi); English: Dishwasher.

Synonyms: Máy rửa chén; Máy rửa bát; Dishwasher.

Visual subtypes: may-rua-chen-may-rua-bat::01 = freestanding dishwasher; may-rua-chen-may-rua-bat::02 = integrated dishwasher; may-rua-chen-may-rua-bat::03 = countertop dishwasher; may-rua-chen-may-rua-bat::04 = dishwasher (installation unverified).

Attributes: front rectangular door; control strip; dish racks when open.
Common confusing objects: washing machine; oven; refrigerator.

Positive text prompts: a photo of a dishwasher.
Contextual prompts: a dishwasher in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Nồi cơm điện / Nồi áp suất điện

UUID `65f531cd-165d-4feb-b69f-922398fde6db`; Category ID `0666ad90-ac9d-4d34-b04a-8925e7d1605d` (thiet-bi); English: Rice cooker / Electric pressure cooker.

Synonyms: Nồi cơm điện; Nồi áp suất điện; Rice cooker; Electric pressure cooker.

Visual subtypes: noi-com-dien-noi-ap-suat-dien::01 = electric rice cooker; noi-com-dien-noi-ap-suat-dien::02 = electric pressure cooker.

Attributes: covered countertop pot; insulated shell; controls.
Common confusing objects: ordinary cooking pot; slow cooker.

Positive text prompts: a photo of a electric cooker.
Contextual prompts: a electric cooker in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Quạt điện / Quạt đứng / Quạt bàn

UUID `a9f91e3c-16d5-484d-92bf-68c526ac9606`; Category ID `0666ad90-ac9d-4d34-b04a-8925e7d1605d` (thiet-bi); English: Electric fan / Pedestal fan / Table fan.

Synonyms: Quạt điện; Quạt đứng; Quạt bàn; Electric fan; Pedestal fan; Table fan.

Visual subtypes: quat-dien-quat-dung-quat-ban::01 = pedestal fan; quat-dien-quat-dung-quat-ban::02 = table fan; quat-dien-quat-dung-quat-ban::03 = tower fan; quat-dien-quat-dung-quat-ban::04 = box fan.

Attributes: portable stand or base; blade guard or tall oscillating grille.
Common confusing objects: ceiling fan; extractor fan; air cooler.

Positive text prompts: a photo of a electric room fan.
Contextual prompts: a electric room fan in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Sofa / Nệm / Thảm / Rèm

UUID `2e1b524a-80c8-409d-aa30-e4c8ca71bfbd`; Category ID `76c09b08-3231-4abd-be79-c2da76e06495` (giup-viec); English: Sofa / Mattress / Carpet / Curtain.

Synonyms: Sofa; Nệm; Thảm; Rèm; Mattress; Carpet; Curtain.

Visual subtypes: sofa-nem-tham-rem::01 = sofa; sofa-nem-tham-rem::02 = mattress; sofa-nem-tham-rem::03 = carpet; sofa-nem-tham-rem::04 = curtain; sofa-nem-tham-rem::05 = upholstered armchair.

Attributes: upholstered seating; padded bed slab; textile floor covering or hanging fabric.
Common confusing objects: window; bed frame; wooden chair.

Positive text prompts: a photo of a soft furnishing.
Contextual prompts: a soft furnishing in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Aptomat / CB / MCB

UUID `484e7b6f-469e-4b22-acd8-bae2b7ea60a1`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Circuit breaker / MCB.

Synonyms: Aptomat; CB; MCB; Circuit breaker.

Visual subtypes: aptomat-cb-mcb::01 = single pole MCB; aptomat-cb-mcb::02 = multi-pole breaker.

Attributes: DIN rail housing; toggle lever; terminal screws.
Common confusing objects: RCD; smart relay; wall switch.

Positive text prompts: a photo of a circuit breaker.
Contextual prompts: a circuit breaker in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Bàn ủi / Bàn là hơi nước

UUID `a265bdb4-3c9f-4d0a-bcba-1f0722c8b420`; Category ID `0666ad90-ac9d-4d34-b04a-8925e7d1605d` (thiet-bi); English: Steam iron / Clothes iron.

Synonyms: Bàn ủi; Bàn là hơi nước; Steam iron; Clothes iron.

Visual subtypes: ban-ui-ban-la-hoi-nuoc::01 = dry iron; ban-ui-ban-la-hoi-nuoc::02 = steam iron; ban-ui-ban-la-hoi-nuoc::03 = steam generator iron.

Attributes: pointed soleplate; handle and thermostat.
Common confusing objects: hair dryer; handheld vacuum.

Positive text prompts: a photo of a clothes iron.
Contextual prompts: a clothes iron in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Bể tự hoại / Hố ga / Cống thoát

UUID `d9924692-19d1-4185-9e35-b381953c42a3`; Category ID `2a367f64-e8b2-4b94-8227-f5058c842af8` (sua-nuoc); English: Septic tank / Manhole / Drainage sewer.

Synonyms: Bể tự hoại; Hố ga; Cống thoát; Septic tank; Manhole; Drainage sewer.

Visual subtypes: be-tu-hoai-ho-ga-cong-thoat::01 = septic tank access; be-tu-hoai-ho-ga-cong-thoat::02 = manhole; be-tu-hoai-ho-ga-cong-thoat::03 = sewer inlet.

Attributes: ground access cover; inspection opening or drain channel.
Common confusing objects: floor drain; water tank.

Positive text prompts: a photo of a drainage access.
Contextual prompts: a drainage access in a residential home.

Strategy: `scene_retrieval_then_scope_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Bếp từ / Bếp hồng ngoại

UUID `79d5736c-c8e1-4514-a9ce-e01899beffa9`; Category ID `0666ad90-ac9d-4d34-b04a-8925e7d1605d` (thiet-bi); English: Induction hob / Infrared cooktop.

Synonyms: Bếp từ; Bếp hồng ngoại; Induction hob; Infrared cooktop.

Visual subtypes: bep-tu-bep-hong-ngoai::01 = induction cooktop; bep-tu-bep-hong-ngoai::02 = infrared ceramic cooktop.

Attributes: flat glass surface; printed cooking rings; touch controls.
Common confusing objects: gas stove; ordinary hotplate.

Positive text prompts: a photo of a electric cooktop.
Contextual prompts: a electric cooktop in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Bình nóng lạnh điện

UUID `8c5b11b7-adfe-4c5d-a3b6-fd7afbf53636`; Category ID `0666ad90-ac9d-4d34-b04a-8925e7d1605d` (thiet-bi); English: Electric water heater.

Synonyms: Bình nóng lạnh điện; Electric water heater.

Visual subtypes: binh-nong-lanh-dien::01 = storage water heater; binh-nong-lanh-dien::02 = instant electric heater.

Attributes: insulated tank or wall box with water pipe connections.
Common confusing objects: water dispenser; gas heater.

Positive text prompts: a photo of a electric water heater.
Contextual prompts: a electric water heater in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Bộ sạc xe điện / Ổ cắm sạc

UUID `34f7d2f7-e63f-4081-b968-2b8275cab527`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: EV charger / Charging socket.

Synonyms: Bộ sạc xe điện; Ổ cắm sạc; EV charger; Charging socket.

Visual subtypes: bo-sac-xe-dien-o-cam-sac::01 = wallbox charger; bo-sac-xe-dien-o-cam-sac::02 = charging pedestal; bo-sac-xe-dien-o-cam-sac::03 = EV charging connector.

Attributes: thick charging cable and vehicle connector.
Common confusing objects: ordinary outlet; extension lead.

Positive text prompts: a photo of a EV charger.
Contextual prompts: a EV charger in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Bồn cầu / Két nước

UUID `78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3`; Category ID `2a367f64-e8b2-4b94-8227-f5058c842af8` (sua-nuoc); English: Toilet / Flush cistern.

Synonyms: Bồn cầu; Két nước; Toilet; Flush cistern.

Visual subtypes: bon-cau-ket-nuoc::01 = close-coupled toilet; bon-cau-ket-nuoc::02 = wall hung toilet; bon-cau-ket-nuoc::03 = flush cistern.

Attributes: ceramic bowl and seat or toilet water tank.
Common confusing objects: sink; bidet.

Positive text prompts: a photo of a toilet.
Contextual prompts: a toilet in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Bồn nước / Máy bơm / Phao nước

UUID `47c02e77-5604-49ae-8ca7-a38f619acd0d`; Category ID `2a367f64-e8b2-4b94-8227-f5058c842af8` (sua-nuoc); English: Water tank / Water pump / Float valve.

Synonyms: Bồn nước; Máy bơm; Phao nước; Water tank; Water pump; Float valve.

Visual subtypes: bon-nuoc-may-bom-phao-nuoc::01 = water tank; bon-nuoc-may-bom-phao-nuoc::02 = centrifugal water pump; bon-nuoc-may-bom-phao-nuoc::03 = float valve.

Attributes: large storage vessel; pump housing or tank float mechanism.
Common confusing objects: pump electrical parts; pressure vessel.

Positive text prompts: a photo of a water system component.
Contextual prompts: a water system component in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Cảm biến / Thiết bị tự động

UUID `56725529-2a0c-4bdf-a437-4f18d98b5939`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Sensor / Automation device.

Synonyms: Cảm biến; Thiết bị tự động; Sensor; Automation device.

Visual subtypes: cam-bien-thiet-bi-tu-dong::01 = motion sensor; cam-bien-thiet-bi-tu-dong::02 = photoelectric sensor; cam-bien-thiet-bi-tu-dong::03 = temperature sensor housing.

Attributes: small sensing dome; lens or probe.
Common confusing objects: security camera; smoke alarm.

Positive text prompts: a photo of a automation sensor.
Contextual prompts: a automation sensor in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Chuông cửa / Nút nhấn

UUID `b5e21dc2-ed41-4aaa-9f0f-8f5f5aaf025c`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Doorbell / Push button.

Synonyms: Chuông cửa; Nút nhấn; Doorbell; Push button.

Visual subtypes: chuong-cua-nut-nhan::01 = wired doorbell button; chuong-cua-nut-nhan::02 = wireless doorbell; chuong-cua-nut-nhan::03 = door chime.

Attributes: push-button wall plate or chime enclosure.
Common confusing objects: wall light switch; intercom.

Positive text prompts: a photo of a doorbell.
Contextual prompts: a doorbell in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Công tắc thông minh / Relay

UUID `1c1b61c3-be55-4d27-8a32-46410e2a2017`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Smart switch / Relay.

Synonyms: Công tắc thông minh; Relay; Smart switch.

Visual subtypes: cong-tac-thong-minh-relay::01 = smart wall switch; cong-tac-thong-minh-relay::02 = relay module.

Attributes: wall plate or relay enclosure; optional indicator.
Common confusing objects: ordinary wall switch; circuit breaker.

Positive text prompts: a photo of a smart switch.
Contextual prompts: a smart switch in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Visible appearance does not determine electrical function or service scope; ask customer

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Đèn ngoài trời / Sân vườn

UUID `2f246a0e-3617-4083-83da-2713460741cb`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Outdoor light / Garden light.

Synonyms: Đèn ngoài trời; Sân vườn; Outdoor light; Garden light.

Visual subtypes: den-ngoai-troi-san-vuon::01 = garden bollard; den-ngoai-troi-san-vuon::02 = outdoor wall lantern; den-ngoai-troi-san-vuon::03 = floodlight.

Attributes: weatherproof housing; mounting bracket or garden post.
Common confusing objects: light bulb; chandelier.

Positive text prompts: a photo of a outdoor light.
Contextual prompts: a outdoor light in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Đèn sự cố / Đèn thoát hiểm

UUID `8e1b308f-a8cd-4de8-9a30-6db52cfdb32c`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Emergency light / Exit sign.

Synonyms: Đèn sự cố; Đèn thoát hiểm; Emergency light; Exit sign.

Visual subtypes: den-su-co-den-thoat-hiem::01 = exit sign; den-su-co-den-thoat-hiem::02 = emergency twin-head lamp.

Attributes: exit pictogram or small battery-backed lamp housing.
Common confusing objects: advertising sign; ordinary LED fixture.

Positive text prompts: a photo of a emergency light.
Contextual prompts: a emergency light in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Đèn trang trí / Đèn chùm

UUID `667cd41a-d6ab-42fa-808c-08898ba947dc`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Decorative light / Chandelier.

Synonyms: Đèn trang trí; Đèn chùm; Decorative light; Chandelier.

Visual subtypes: den-trang-tri-den-chum::01 = chandelier; den-trang-tri-den-chum::02 = pendant light; den-trang-tri-den-chum::03 = decorative ceiling fixture.

Attributes: ornamental suspended frame; multiple lamp arms.
Common confusing objects: bare bulb; outdoor lantern.

Positive text prompts: a photo of a decorative light.
Contextual prompts: a decorative light in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Điện cửa cuốn / Cổng tự động

UUID `2fe406ed-6aae-4f00-b90f-b262e69645e5`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Roller shutter electrics / Automatic gate.

Synonyms: Điện cửa cuốn; Cổng tự động; Roller shutter electrics; Automatic gate.

Visual subtypes: dien-cua-cuon-cong-tu-dong::01 = roller shutter motor; dien-cua-cuon-cong-tu-dong::02 = automatic gate motor; dien-cua-cuon-cong-tu-dong::03 = powered gate assembly.

Attributes: gate/shutter together with drive motor or controller.
Common confusing objects: manual gate; garage door.

Positive text prompts: a photo of a automatic gate electrics.
Contextual prompts: a automatic gate electrics in a residential home.

Strategy: `scene_retrieval_then_scope_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Điện mặt trời / Inverter

UUID `72afafec-8d91-4ed9-b153-238d314ddfdf`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Solar power system / Inverter.

Synonyms: Điện mặt trời; Inverter; Solar power system.

Visual subtypes: dien-mat-troi-inverter::01 = rooftop photovoltaic array; dien-mat-troi-inverter::02 = solar inverter.

Attributes: rectangular panel array or wall-mounted inverter enclosure.
Common confusing objects: solar water heater; UPS.

Positive text prompts: a photo of a solar power system.
Contextual prompts: a solar power system in a residential home.

Strategy: `scene_retrieval_then_scope_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Hàng rào cây / Bồn hoa / Vườn rau

UUID `059da690-c6be-46a8-83d5-d96e250cbe4f`; Category ID `ef9682ad-e5dc-494e-a22f-45df72b68f9e` (lam-vuon); English: Hedge / Flower bed / Vegetable garden.

Synonyms: Hàng rào cây; Bồn hoa; Vườn rau; Hedge; Flower bed; Vegetable garden.

Visual subtypes: hang-rao-cay-bon-hoa-vuon-rau::01 = hedge; hang-rao-cay-bon-hoa-vuon-rau::02 = flower bed; hang-rao-cay-bon-hoa-vuon-rau::03 = vegetable patch.

Attributes: continuous planting bed or trimmed rows of plants.
Common confusing objects: potted plant; shade tree.

Positive text prompts: a photo of a garden hedge.
Contextual prompts: a garden hedge in a residential home.

Strategy: `scene_retrieval_then_scope_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Hệ thống điện phòng

UUID `cc357a32-647e-4598-9c0c-86c6d62f2427`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Room electrical system.

Synonyms: Hệ thống điện phòng; Room electrical system.

Visual subtypes: Không — tác vụ phi thị giác.

Attributes: Không đủ bằng ảnh.
Common confusing objects: whole-house electrical system.

Positive text prompts: .
Contextual prompts: .

Strategy: `manual_only`. Visible appearance does not determine electrical function or service scope; ask customer

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Hệ thống điện toàn nhà

UUID `481e60aa-a20b-466e-8ae0-c581284e67ee`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Whole-house electrical system.

Synonyms: Hệ thống điện toàn nhà; Whole-house electrical system.

Visual subtypes: Không — tác vụ phi thị giác.

Attributes: Không đủ bằng ảnh.
Common confusing objects: room electrical system.

Positive text prompts: .
Contextual prompts: .

Strategy: `manual_only`. Visible appearance does not determine electrical function or service scope; ask customer

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Hệ thống tưới / Sân vườn tổng thể

UUID `cc0ab115-0758-4fd3-a4ad-b10a68cd0cdb`; Category ID `ef9682ad-e5dc-494e-a22f-45df72b68f9e` (lam-vuon); English: Irrigation system / Overall garden.

Synonyms: Hệ thống tưới; Sân vườn tổng thể; Irrigation system; Overall garden.

Visual subtypes: he-thong-tuoi-san-vuon-tong-the::01 = drip irrigation line; he-thong-tuoi-san-vuon-tong-the::02 = sprinkler network; he-thong-tuoi-san-vuon-tong-the::03 = garden landscape.

Attributes: watering lines; emitters or sprinklers in garden.
Common confusing objects: water supply pipe; lawn only.

Positive text prompts: a photo of a irrigation installation.
Contextual prompts: a irrigation installation in a residential home.

Strategy: `scene_retrieval_then_scope_confirmation`. Visible appearance does not determine electrical function or service scope; ask customer

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Hộp nối điện / Hộp kỹ thuật

UUID `56d03ad1-b3a0-469a-bf79-ec9e83d23e08`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Electrical junction box / Technical enclosure.

Synonyms: Hộp nối điện; Hộp kỹ thuật; Electrical junction box; Technical enclosure.

Visual subtypes: hop-noi-dien-hop-ky-thuat::01 = surface junction box; hop-noi-dien-hop-ky-thuat::02 = recessed electrical box.

Attributes: enclosure with cable entries and wire terminals.
Common confusing objects: distribution panel; network box.

Positive text prompts: a photo of a junction box.
Contextual prompts: a junction box in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Khu vực bếp / Thiết bị bếp bên ngoài

UUID `07174301-9fd2-4a3e-b3da-2b43303663e6`; Category ID `76c09b08-3231-4abd-be79-c2da76e06495` (giup-viec); English: Kitchen area / Kitchen exteriors.

Synonyms: Khu vực bếp; Thiết bị bếp bên ngoài; Kitchen area; Kitchen exteriors.

Visual subtypes: khu-vuc-bep-thiet-bi-bep-ben-ngoai::01 = home kitchen; khu-vuc-bep-thiet-bi-bep-ben-ngoai::02 = external kitchen surfaces.

Attributes: countertops; cabinets and cooking area.
Common confusing objects: individual gas stove; bathroom interior.

Positive text prompts: a photo of a kitchen interior.
Contextual prompts: a kitchen interior in a residential home.

Strategy: `scene_retrieval_then_scope_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Kiểm tra / Khảo sát sự cố điện

UUID `53a59ef2-9ffe-4206-940f-bc364951b917`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Electrical inspection / Fault survey.

Synonyms: Kiểm tra; Khảo sát sự cố điện; Electrical inspection; Fault survey.

Visual subtypes: Không — tác vụ phi thị giác.

Attributes: Không đủ bằng ảnh.
Common confusing objects: electrical equipment.

Positive text prompts: .
Contextual prompts: .

Strategy: `manual_only`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Lavabo / Chậu rửa / Bồn rửa

UUID `4f2dd034-f575-49b6-a913-cea3a620b618`; Category ID `2a367f64-e8b2-4b94-8227-f5058c842af8` (sua-nuoc); English: Sink / Washbasin.

Synonyms: Lavabo; Chậu rửa; Bồn rửa; Sink; Washbasin.

Visual subtypes: lavabo-chau-rua-bon-rua::01 = bathroom washbasin; lavabo-chau-rua-bon-rua::02 = kitchen sink; lavabo-chau-rua-bon-rua::03 = pedestal basin.

Attributes: open bowl with drain and rim.
Common confusing objects: bathtub; toilet.

Positive text prompts: a photo of a sink.
Contextual prompts: a sink in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Lò vi sóng

UUID `c3e13154-aeb8-4c3f-a6d3-6fa4f20566df`; Category ID `0666ad90-ac9d-4d34-b04a-8925e7d1605d` (thiet-bi); English: Microwave oven.

Synonyms: Lò vi sóng; Microwave oven.

Visual subtypes: lo-vi-song::01 = countertop microwave; lo-vi-song::02 = built-in microwave.

Attributes: front glass door; control keypad and enclosed metal cabinet.
Common confusing objects: electric oven; toaster oven.

Positive text prompts: a photo of a microwave oven.
Contextual prompts: a microwave oven in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Máy bơm nước – Phần điện

UUID `bc70283c-4093-4574-aa3f-f5ef1fcdb353`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Water pump electrical parts.

Synonyms: Máy bơm nước – Phần điện; Water pump electrical parts.

Visual subtypes: may-bom-nuoc-phan-dien::01 = pump motor housing; may-bom-nuoc-phan-dien::02 = pump electrical terminal box.

Attributes: motor casing or wiring box on water pump.
Common confusing objects: water pump plumbing assembly; fan motor.

Positive text prompts: a photo of a water pump electrical component.
Contextual prompts: a water pump electrical component in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Visible appearance does not determine electrical function or service scope; ask customer

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Máy giặt / Máy giặt sấy

UUID `eaa18ae1-41b8-4588-bcdb-96192e5a2da8`; Category ID `8ba77998-c7aa-4b53-875f-b14b8fba78f7` (dien-lanh); English: Washing machine / Washer dryer.

Synonyms: Máy giặt; Máy giặt sấy; Washing machine; Washer dryer.

Visual subtypes: may-giat-may-giat-say::01 = front-loading washer; may-giat-may-giat-say::02 = top-loading washer; may-giat-may-giat-say::03 = washer dryer.

Attributes: wash drum; loading lid or front porthole and controls.
Common confusing objects: dryer; dishwasher.

Positive text prompts: a photo of a washing machine.
Contextual prompts: a washing machine in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Máy hút mùi

UUID `42c03e7a-0da1-446a-ae1e-db7783716016`; Category ID `0666ad90-ac9d-4d34-b04a-8925e7d1605d` (thiet-bi); English: Range hood / Cooker hood.

Synonyms: Máy hút mùi; Range hood; Cooker hood.

Visual subtypes: may-hut-mui::01 = chimney hood; may-hut-mui::02 = under-cabinet hood; may-hut-mui::03 = island hood.

Attributes: wide extractor canopy; filter underside; above cooktop.
Common confusing objects: microwave; wall cabinet.

Positive text prompts: a photo of a range hood.
Contextual prompts: a range hood in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Máy làm mát / Quạt điều hòa

UUID `8e1a07e4-134d-4214-8841-ad2969a584fa`; Category ID `8ba77998-c7aa-4b53-875f-b14b8fba78f7` (dien-lanh); English: Evaporative air cooler / Cooling fan.

Synonyms: Máy làm mát; Quạt điều hòa; Evaporative air cooler; Cooling fan.

Visual subtypes: may-lam-mat-quat-dieu-hoa::01 = portable evaporative cooler; may-lam-mat-quat-dieu-hoa::02 = tower air cooler.

Attributes: large louvered air grille; water tank housing.
Common confusing objects: portable air conditioner; electric fan.

Positive text prompts: a photo of a evaporative air cooler.
Contextual prompts: a evaporative air cooler in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Máy lạnh / Điều hòa

UUID `3d946ff9-d116-4d07-9f38-c175669f74ed`; Category ID `8ba77998-c7aa-4b53-875f-b14b8fba78f7` (dien-lanh); English: Air conditioner.

Synonyms: Máy lạnh; Điều hòa; Air conditioner.

Visual subtypes: may-lanh-dieu-hoa::01 = wall split indoor unit; may-lanh-dieu-hoa::02 = outdoor condenser; may-lanh-dieu-hoa::03 = ceiling cassette.

Attributes: horizontal vents or condenser fan grille.
Common confusing objects: air cooler; ventilation fan.

Positive text prompts: a photo of a air conditioner.
Contextual prompts: a air conditioner in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Máy lọc không khí / Máy hút ẩm

UUID `31a46f93-b19d-46e0-89ec-de97705944e4`; Category ID `0666ad90-ac9d-4d34-b04a-8925e7d1605d` (thiet-bi); English: Air purifier / Dehumidifier.

Synonyms: Máy lọc không khí; Máy hút ẩm; Air purifier; Dehumidifier.

Visual subtypes: may-loc-khong-khi-may-hut-am::01 = tower air purifier; may-loc-khong-khi-may-hut-am::02 = box air purifier; may-loc-khong-khi-may-hut-am::03 = dehumidifier.

Attributes: air intake grille; control panel; enclosed floor cabinet.
Common confusing objects: air cooler; portable air conditioner.

Positive text prompts: a photo of a air purifier.
Contextual prompts: a air purifier in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Máy lọc nước RO / Nano

UUID `82430f58-a332-4d4f-aa99-5c27f888a0e7`; Category ID `0666ad90-ac9d-4d34-b04a-8925e7d1605d` (thiet-bi); English: RO water purifier / Nano water filter.

Synonyms: Máy lọc nước RO; Nano; RO water purifier; Nano water filter.

Visual subtypes: may-loc-nuoc-ro-nano::01 = under-sink RO filter; may-loc-nuoc-ro-nano::02 = countertop water purifier.

Attributes: filter cartridges; tubing or dedicated purifier cabinet.
Common confusing objects: water dispenser; air purifier.

Positive text prompts: a photo of a water purifier.
Contextual prompts: a water purifier in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Máy nước uống nóng lạnh

UUID `043e30bc-6493-4f96-82b6-e6a2f26e4bf2`; Category ID `8ba77998-c7aa-4b53-875f-b14b8fba78f7` (dien-lanh); English: Water dispenser.

Synonyms: Máy nước uống nóng lạnh; Water dispenser.

Visual subtypes: may-nuoc-uong-nong-lanh::01 = bottle-fed dispenser; may-nuoc-uong-nong-lanh::02 = bottom-loading dispenser; may-nuoc-uong-nong-lanh::03 = countertop dispenser.

Attributes: tall cabinet; dispensing taps; bottle or drip tray.
Common confusing objects: water purifier; refrigerator.

Positive text prompts: a photo of a water dispenser.
Contextual prompts: a water dispenser in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Máy sấy quần áo

UUID `1746c918-2fb7-41ac-a111-5c3e807616bf`; Category ID `8ba77998-c7aa-4b53-875f-b14b8fba78f7` (dien-lanh); English: Clothes dryer.

Synonyms: Máy sấy quần áo; Clothes dryer.

Visual subtypes: may-say-quan-ao::01 = front-loading tumble dryer; may-say-quan-ao::02 = vented dryer.

Attributes: drum door; control panel; no visible wash tub.
Common confusing objects: washing machine; dishwasher.

Positive text prompts: a photo of a clothes dryer.
Contextual prompts: a clothes dryer in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Máy xay / Máy ép / Máy đánh trứng

UUID `812864e5-2682-4d13-bbd4-5c22aba656cd`; Category ID `0666ad90-ac9d-4d34-b04a-8925e7d1605d` (thiet-bi); English: Blender / Juicer / Mixer.

Synonyms: Máy xay; Máy ép; Máy đánh trứng; Blender; Juicer; Mixer.

Visual subtypes: may-xay-may-ep-may-danh-trung::01 = blender; may-xay-may-ep-may-danh-trung::02 = juicer; may-xay-may-ep-may-danh-trung::03 = stand mixer; may-xay-may-ep-may-danh-trung::04 = hand mixer.

Attributes: motor base with jar; fruit feed chute or beaters.
Common confusing objects: coffee machine; food processor.

Positive text prompts: a photo of a food preparation appliance.
Contextual prompts: a food preparation appliance in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Nguồn cấp cho thiết bị cố định

UUID `9e70ad4f-39e3-44f9-90d6-cb70c8ce9fbe`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Power supply circuit for fixed equipment.

Synonyms: Nguồn cấp cho thiết bị cố định; Power supply circuit for fixed equipment.

Visual subtypes: Không — tác vụ phi thị giác.

Attributes: Không đủ bằng ảnh.
Common confusing objects: power adapter.

Positive text prompts: .
Contextual prompts: .

Strategy: `manual_only`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Nguồn điện / Adapter / Bộ nguồn

UUID `199c79fa-7e5d-424f-bb45-f2fd9242024f`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Power adapter / Power supply.

Synonyms: Nguồn điện; Adapter; Bộ nguồn; Power adapter; Power supply.

Visual subtypes: nguon-dien-adapter-bo-nguon::01 = wall adapter; nguon-dien-adapter-bo-nguon::02 = AC DC power brick; nguon-dien-adapter-bo-nguon::03 = open frame supply.

Attributes: plug pins or insulated brick; output cable.
Common confusing objects: UPS; phone charger; smart plug.

Positive text prompts: a photo of a power adapter.
Contextual prompts: a power adapter in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Nhà ở / Căn hộ

UUID `cf864eb2-ba2a-4dd8-8b8f-d13602981783`; Category ID `76c09b08-3231-4abd-be79-c2da76e06495` (giup-viec); English: House / Apartment.

Synonyms: Nhà ở; Căn hộ; House; Apartment.

Visual subtypes: nha-o-can-ho::01 = apartment living room; nha-o-can-ho::02 = bedroom; nha-o-can-ho::03 = house interior.

Attributes: furniture arrangement and enclosing residential space.
Common confusing objects: office; shop.

Positive text prompts: a photo of a home interior.
Contextual prompts: a home interior in a residential home.

Strategy: `scene_retrieval_then_scope_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Nhà vệ sinh / Phòng tắm

UUID `5ef7b978-d4dc-4287-b119-19926b473bac`; Category ID `76c09b08-3231-4abd-be79-c2da76e06495` (giup-viec); English: Toilet room / Bathroom.

Synonyms: Nhà vệ sinh; Phòng tắm; Toilet room; Bathroom.

Visual subtypes: nha-ve-sinh-phong-tam::01 = toilet room; nha-ve-sinh-phong-tam::02 = shower room.

Attributes: tiled floor and walls; sanitary fixtures.
Common confusing objects: individual sink; kitchen interior.

Positive text prompts: a photo of a bathroom interior.
Contextual prompts: a bathroom interior in a residential home.

Strategy: `scene_retrieval_then_scope_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Ổ cắm điện

UUID `ca1e389e-6302-4a19-a086-5c815a836473`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Electrical socket / Power outlet.

Synonyms: Ổ cắm điện; Electrical socket; Power outlet.

Visual subtypes: o-cam-dien::01 = wall outlet; o-cam-dien::02 = surface mounted socket; o-cam-dien::03 = multi-gang wall outlet.

Attributes: plug-pin openings in wall faceplate.
Common confusing objects: light switch; smart plug.

Positive text prompts: a photo of a power outlet.
Contextual prompts: a power outlet in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Ổ cắm thông minh / Hẹn giờ

UUID `215bc4ef-6d9d-49ec-841f-4a9fb91868f5`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Smart plug / Timer socket.

Synonyms: Ổ cắm thông minh; Hẹn giờ; Smart plug; Timer socket.

Visual subtypes: o-cam-thong-minh-hen-gio::01 = plug-in smart socket; o-cam-thong-minh-hen-gio::02 = mechanical timer socket; o-cam-thong-minh-hen-gio::03 = digital timer socket.

Attributes: plug pins; receptacle; timer ring or display.
Common confusing objects: wall socket; power adapter.

Positive text prompts: a photo of a smart plug.
Contextual prompts: a smart plug in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Visible appearance does not determine electrical function or service scope; ask customer

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Ổn áp / UPS / Bộ lưu điện

UUID `ec503642-d273-4742-bf35-e8b3d509e7e5`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Voltage stabilizer / UPS.

Synonyms: Ổn áp; UPS; Bộ lưu điện; Voltage stabilizer.

Visual subtypes: on-ap-ups-bo-luu-dien::01 = UPS; on-ap-ups-bo-luu-dien::02 = voltage stabilizer.

Attributes: power electronics enclosure; display or battery backup outlets.
Common confusing objects: PC case; power adapter.

Positive text prompts: a photo of a power backup.
Contextual prompts: a power backup in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Phễu thoát sàn / Khu vực phòng tắm

UUID `3a9061ae-55b0-4130-b48c-7b6f1c281247`; Category ID `2a367f64-e8b2-4b94-8227-f5058c842af8` (sua-nuoc); English: Floor drain / Bathroom area.

Synonyms: Phễu thoát sàn; Khu vực phòng tắm; Floor drain; Bathroom area.

Visual subtypes: pheu-thoat-san-khu-vuc-phong-tam::01 = square floor drain; pheu-thoat-san-khu-vuc-phong-tam::02 = round floor drain.

Attributes: grated drainage opening flush with floor.
Common confusing objects: shower head; vent grille.

Positive text prompts: a photo of a floor drain.
Contextual prompts: a floor drain in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Quạt thông gió / Quạt hút

UUID `9b5276c6-9692-46be-a8ad-f3e1afdac569`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Ventilation fan / Extractor fan.

Synonyms: Quạt thông gió; Quạt hút; Ventilation fan; Extractor fan.

Visual subtypes: quat-thong-gio-quat-hut::01 = bathroom extractor fan; quat-thong-gio-quat-hut::02 = wall ventilation fan.

Attributes: fan blades behind wall or ceiling grille.
Common confusing objects: ceiling fan; air conditioner.

Positive text prompts: a photo of a extractor fan.
Contextual prompts: a extractor fan in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Quạt trần / Quạt treo tường

UUID `492a7d40-96f6-4b1a-8146-34956f8a95f8`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Ceiling fan / Wall fan.

Synonyms: Quạt trần; Quạt treo tường; Ceiling fan; Wall fan.

Visual subtypes: quat-tran-quat-treo-tuong::01 = ceiling fan; quat-tran-quat-treo-tuong::02 = wall-mounted fan.

Attributes: ceiling-mounted blades or wall bracket and guard.
Common confusing objects: pedestal fan; extractor fan.

Positive text prompts: a photo of a ceiling or wall fan.
Contextual prompts: a ceiling or wall fan in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Sàn nhà / Tường / Trần / Nội thất

UUID `ee850727-ccde-4173-8b16-41e7be8065ca`; Category ID `76c09b08-3231-4abd-be79-c2da76e06495` (giup-viec); English: Floor / Wall / Ceiling / Furniture.

Synonyms: Sàn nhà; Tường; Trần; Nội thất; Floor; Wall; Ceiling; Furniture.

Visual subtypes: san-nha-tuong-tran-noi-that::01 = floor; san-nha-tuong-tran-noi-that::02 = wall; san-nha-tuong-tran-noi-that::03 = ceiling; san-nha-tuong-tran-noi-that::04 = furniture surfaces.

Attributes: continuous tile; timber; plaster or furniture surface.
Common confusing objects: whole-room scene; isolated appliance.

Positive text prompts: a photo of a interior surfaces.
Contextual prompts: a interior surfaces in a residential home.

Strategy: `scene_retrieval_then_scope_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Thảm cỏ / Bãi cỏ

UUID `32acffd8-6255-49b1-8035-eb34a5dff180`; Category ID `ef9682ad-e5dc-494e-a22f-45df72b68f9e` (lam-vuon); English: Lawn / Grass area.

Synonyms: Thảm cỏ; Bãi cỏ; Lawn; Grass area.

Visual subtypes: tham-co-bai-co::01 = residential lawn; tham-co-bai-co::02 = grass patch.

Attributes: continuous short grass covering ground.
Common confusing objects: crop field; artificial green carpet.

Positive text prompts: a photo of a lawn.
Contextual prompts: a lawn in a residential home.

Strategy: `scene_retrieval_then_scope_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Thiết bị chống rò / Chống giật

UUID `9a3f2d63-e61b-4d6c-8ff0-15e179c15d02`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Residual current device / RCD.

Synonyms: Thiết bị chống rò; Chống giật; Residual current device; RCD.

Visual subtypes: thiet-bi-chong-ro-chong-giat::01 = RCD; thiet-bi-chong-ro-chong-giat::02 = RCBO.

Attributes: DIN housing; test button and switch.
Common confusing objects: MCB; ordinary wall switch.

Positive text prompts: a photo of a residual current device.
Contextual prompts: a residual current device in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Visible appearance does not determine electrical function or service scope; ask customer

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Thiết bị đo điện / Công tơ điện

UUID `93797cd8-e539-456e-a38f-f76316e84107`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Electrical meter / Electricity meter.

Synonyms: Thiết bị đo điện; Công tơ điện; Electrical meter; Electricity meter.

Visual subtypes: thiet-bi-do-dien-cong-to-dien::01 = analog electricity meter; thiet-bi-do-dien-cong-to-dien::02 = digital electricity meter; thiet-bi-do-dien-cong-to-dien::03 = handheld electrical meter.

Attributes: numeric display or metering dial; terminals.
Common confusing objects: thermostat; timer socket.

Positive text prompts: a photo of a electrical meter.
Contextual prompts: a electrical meter in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Tiếp địa / Chống sét

UUID `aa15b0ce-a9e6-4faf-9c87-1d5102d339f5`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Earthing / Lightning protection.

Synonyms: Tiếp địa; Chống sét; Earthing; Lightning protection.

Visual subtypes: tiep-dia-chong-set::01 = ground rod connection; tiep-dia-chong-set::02 = lightning rod; tiep-dia-chong-set::03 = earthing conductor.

Attributes: metal grounding rod; roof air terminal or ground conductor.
Common confusing objects: water pipe; ordinary cable.

Positive text prompts: a photo of a earthing and lightning protection.
Contextual prompts: a earthing and lightning protection in a residential home.

Strategy: `scene_retrieval_then_scope_confirmation`. Visible appearance does not determine electrical function or service scope; ask customer

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Tủ điện / Bảng điện

UUID `470acb27-41b1-4d36-9ee3-84b9bbc857de`; Category ID `4d397d29-ec22-4eae-88ea-8e411e04bdb3` (sua-dien); English: Electrical panel / Distribution board.

Synonyms: Tủ điện; Bảng điện; Electrical panel; Distribution board.

Visual subtypes: tu-dien-bang-dien::01 = enclosed breaker panel; tu-dien-bang-dien::02 = open distribution board.

Attributes: cabinet with organized breaker rows and wiring.
Common confusing objects: single circuit breaker; server rack.

Positive text prompts: a photo of a electrical distribution panel.
Contextual prompts: a electrical distribution panel in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Tủ đông / Tủ mát

UUID `5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea`; Category ID `8ba77998-c7aa-4b53-875f-b14b8fba78f7` (dien-lanh); English: Freezer / Chiller.

Synonyms: Tủ đông; Tủ mát; Freezer; Chiller.

Visual subtypes: tu-dong-tu-mat::01 = chest freezer; tu-dong-tu-mat::02 = upright freezer; tu-dong-tu-mat::03 = display chiller.

Attributes: insulated cabinet; lid or transparent refrigerated display.
Common confusing objects: refrigerator; storage cabinet.

Positive text prompts: a photo of a freezer or chiller.
Contextual prompts: a freezer or chiller in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Tủ lạnh / Tủ lạnh side-by-side

UUID `521d7ce8-9e72-492e-b0cd-4eb88508f58d`; Category ID `8ba77998-c7aa-4b53-875f-b14b8fba78f7` (dien-lanh); English: Refrigerator / Side-by-side fridge.

Synonyms: Tủ lạnh; Tủ lạnh side-by-side; Refrigerator; Side-by-side fridge.

Visual subtypes: tu-lanh-tu-lanh-side-by-side::01 = top-freezer fridge; tu-lanh-tu-lanh-side-by-side::02 = side-by-side fridge; tu-lanh-tu-lanh-side-by-side::03 = French-door fridge.

Attributes: tall insulated cabinet with food storage doors.
Common confusing objects: freezer; wardrobe.

Positive text prompts: a photo of a refrigerator.
Contextual prompts: a refrigerator in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Văn phòng / Cửa hàng

UUID `349b1f3b-5664-4ba4-a3c4-567c16c58ca0`; Category ID `76c09b08-3231-4abd-be79-c2da76e06495` (giup-viec); English: Office / Shop.

Synonyms: Văn phòng; Cửa hàng; Office; Shop.

Visual subtypes: van-phong-cua-hang::01 = office workspace; van-phong-cua-hang::02 = retail shop.

Attributes: desks and office chairs or merchandise shelves.
Common confusing objects: living room; warehouse.

Positive text prompts: a photo of a office or shop interior.
Contextual prompts: a office or shop interior in a residential home.

Strategy: `scene_retrieval_then_scope_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.

## Vòi nước / Vòi sen

UUID `520cae18-9d24-4109-850f-1752f26f05ee`; Category ID `2a367f64-e8b2-4b94-8227-f5058c842af8` (sua-nuoc); English: Faucet / Shower.

Synonyms: Vòi nước; Vòi sen; Faucet; Shower.

Visual subtypes: voi-nuoc-voi-sen::01 = sink faucet; voi-nuoc-voi-sen::02 = shower head; voi-nuoc-voi-sen::03 = shower mixer.

Attributes: metal spout; control handle or perforated shower head.
Common confusing objects: floor drain; water valve.

Positive text prompts: a photo of a faucet or shower.
Contextual prompts: a faucet or shower in a residential home.

Strategy: `object_text_and_subtype_retrieval_then_confirmation`. Recognize visible identity only; customer selects target and real services from DB

Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.
