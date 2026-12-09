"""Generate all 70 audit rows from a live read-only catalog snapshot."""
import json,sys,collections
from pathlib import Path
OUT=Path(__file__).resolve().parent
ROOT=OUT.parents[2]
sys.path.insert(0,str(ROOT/'ai-service'))
from recommendation.object_prompts import NON_VISUAL,prompts_for

# Reviewed English translations; these are research aliases, not DB edits.
ENGLISH='''Water dispenser
Hedge / Flower bed / Vegetable garden
Kitchen area / Kitchen exteriors
Clothes dryer
Power adapter / Power supply
Smart switch / Relay
Smart plug / Timer socket
Sofa / Mattress / Carpet / Curtain
Outdoor light / Garden light
Roller shutter electrics / Automatic gate
Air purifier / Dehumidifier
Lawn / Grass area
Office / Shop
EV charger / Charging socket
Electrical wire / Power cable
Floor drain / Bathroom area
Air conditioner
Range hood / Cooker hood
Dishwasher
Electrical panel / Distribution board
Water tank / Water pump / Float valve
Whole-house electrical system
Circuit breaker / MCB
Ceiling fan / Wall fan
Sink / Washbasin
Faucet / Shower
Refrigerator / Side-by-side fridge
Electrical inspection / Fault survey
Sensor / Automation device
Electrical junction box / Technical enclosure
Freezer / Chiller
Toilet room / Bathroom
Rice cooker / Electric pressure cooker
Decorative light / Chandelier
Solar power system / Inverter
Toilet / Flush cistern
Induction hob / Infrared cooktop
Blender / Juicer / Mixer
RO water purifier / Nano water filter
Gas stove / Built-in gas hob
Electric water heater
Evaporative air cooler / Cooling fan
Emergency light / Exit sign
Glass door / Window / Balcony
Electrical meter / Electricity meter
Residual current device / RCD
Ventilation fan / Extractor fan
Power supply circuit for fixed equipment
Steam iron / Clothes iron
Oven / Air fryer
Electric fan / Pedestal fan / Table fan
Earthing / Lightning protection
Vacuum cleaner / Robot vacuum
Light bulb / LED light
Doorbell / Push button
Water pump electrical parts
Microwave oven
Electrical socket / Power outlet
Irrigation system / Overall garden
Room electrical system
House / Apartment
Septic tank / Manhole / Drainage sewer
Shade tree / Large tree
Washing machine / Washer dryer
Voltage stabilizer / UPS
Floor / Wall / Ceiling / Furniture
Water supply pipe / Drain pipe
Light switch
Coffee machine / Electric kettle
Ornamental plant / Potted plant'''.splitlines()

SCENES={'hang-rao-cay-bon-hoa-vuon-rau','khu-vuc-bep-thiet-bi-bep-ben-ngoai','dien-cua-cuon-cong-tu-dong',
 'tham-co-bai-co','van-phong-cua-hang','dien-mat-troi-inverter','tiep-dia-chong-set',
 'he-thong-tuoi-san-vuon-tong-the','nha-o-can-ho','san-nha-tuong-tran-noi-that',
 'nha-ve-sinh-phong-tam','be-tu-hoai-ho-ga-cong-thoat'}
PRIORITY={
 'may-pha-ca-phe-am-sieu-toc':('OI human boxes: coffee machine subtype','Tách ấm siêu tốc khỏi máy pha cà phê khi thu ảnh tham chiếu'),
 'bep-gas-bep-gas-am':('OI human boxes: gas stove','Nhầm bếp từ; cần negative bếp điện'),
 'lo-nuong-noi-chien-khong-dau':('OI human boxes: oven subtype','Chưa phủ nồi chiên không dầu'),
 'bong-den-den-led':('OI human boxes: light bulb subtype','LED panel khác bóng rời'),
 'cong-tac-dien':('OI human boxes: switch','Phân biệt ổ cắm và công tắc thông minh'),
 'cay-canh-chau-cay':('OI human boxes: houseplant subtype','Chậu cây/cây lớn có ranh giới mờ'),
 'cua-kinh-cua-so-ban-cong':('OI human boxes: window subtype','Chưa phủ toàn bộ ban công và cửa kính'),
 'cay-bong-mat-cay-lon':('OI human boxes: tree','Phân biệt cây cảnh và hàng rào cây'),
 'sofa-nem-tham-rem':('OI human boxes: curtain subtype','Phải có reference riêng cho sofa/nệm/thảm'),
 'may-rua-chen-may-rua-bat':('OI ontology; 3 boxes before exclusion','Dễ nhầm máy giặt/lò; PoC có thể thiếu ảnh hợp lệ'),
 'may-hut-bui-robot-hut-bui':('Household source metadata; images not verified','Hình dạng robot khác máy hút bụi cầm tay'),
 'quat-dien-quat-dung-quat-ban':('Existing CLIP visual concept; no independent set yet','Khác quạt trần đã train'),
 'noi-com-dien-noi-ap-suat-dien':('Existing CLIP visual concept; no independent set yet','Thiết bị phổ biến theo giả thuyết nghiệp vụ'),
 'day-dien-cap-dien':('Existing identity prompts; no independent set yet','Dịch vụ nhiều; không suy diễn loại điện từ ảnh'),
 'duong-ong-cap-thoat-nuoc':('Existing identity prompts; no independent set yet','Dịch vụ nhiều; phân biệt dây điện/ống; chọn phạm vi thủ công')}

def main():
 snap=json.loads((OUT/'evidence/catalog-readonly.json').read_text());p=snap['payload']
 assert len(p['targets'])==len(ENGLISH)==70
 cats={c['id']:c for c in p['categories']}
 prior=json.loads((ROOT/'docs/ai-object-detection-implementation/v2-final-evaluation/catalog-mapping-audit.json').read_text())
 trained={r['targetSlug']:r['className'] for r in prior['yoloCoverage']['classToTargetServices']}
 rows=[]
 for t,en in zip(p['targets'],ENGLISH):
  slug=t['slug'];services=[s for s in p['services'] if s['targetId']==t['id']]
  group='NON_VISUAL' if slug in NON_VISUAL else 'YOLO_TRAINED' if slug in trained else 'CONTEXT' if slug in SCENES else 'UNTRAINED_OBJECT'
  method={'NON_VISUAL':'Chọn thủ công; hỏi phạm vi công việc',
   'YOLO_TRAINED':'V1/V2 RESEARCH_ONLY + CLIP crop xác minh + khách xác nhận; chưa đạt gate',
   'CONTEXT':'CLIP scene retrieval + hỏi phạm vi; chọn thủ công khi mơ hồ',
   'UNTRAINED_OBJECT':'CLIP text → reference retrieval; classification chỉ sau benchmark; detection nếu cần định vị'}[group]
  if slug in {'may-bom-nuoc-phan-dien','cong-tac-thong-minh-relay','o-cam-thong-minh-hen-gio','thiet-bi-chong-ro-chong-giat'}:
   method+='; cần xác nhận loại/chức năng, hình dáng không đủ'
  # Ordinal research estimates, NOT demand analytics or measured accuracy.
  distinct=0 if group=='NON_VISUAL' else 1 if group=='CONTEXT' else 3 if slug in PRIORITY else 2
  pretrained=3 if slug in PRIORITY and PRIORITY[slug][0].startswith('OI human') else 2 if group=='YOLO_TRAINED' else 1
  data=3 if slug in PRIORITY and PRIORITY[slug][0].startswith('OI human') else 2 if group=='YOLO_TRAINED' else 0
  score=round(.35*min(len(services)/20,1)+.25*distinct/3+.2*pretrained/3+.2*data/3,4)
  rows.append({'targetId':t['id'],'slug':slug,'nameVi':t['name'],'nameEn':en,
   'synonyms':list(dict.fromkeys([x.strip() for x in t['name'].split('/')]+[x.strip() for x in en.split('/')])),
   'category':cats[t['categoryId']]['name'],'categorySlug':cats[t['categoryId']]['slug'],
   'serviceCount':len(services),'popularServiceCount':sum(s['isPopular'] for s in services),
   'classification':group,'trainedClass':trained.get(slug),'recommendedMethod':method,
   'priority':'P1 expansion' if slug in PRIORITY else 'P0 existing remediation' if group=='YOLO_TRAINED' else 'Manual' if group=='NON_VISUAL' else 'P2 investigate',
   'priorityScore':score,'priorityComponents':{'services':len(services),'visualOrdinal':distinct,'pretrainedOrdinal':pretrained,'dataOrdinal':data},
   'dataEvidence':PRIORITY.get(slug,('Chưa kiểm chứng dữ liệu độc lập cho target này',''))[0],
   'caveat':PRIORITY.get(slug,('','Cần dữ liệu độc lập trước mọi quyết định hỗ trợ'))[1],
   'identityPrompts':prompts_for(slug,dict(t,category=cats[t['categoryId']]['slug'])) if group!='NON_VISUAL' else []})
 assert sum(r['serviceCount'] for r in rows)==693
 save=lambda name,data:(OUT/'evidence'/name).write_text(json.dumps(data,ensure_ascii=False,indent=2))
 save('catalog-audit.json',{'catalogVersion':snap['version'],'groups':dict(collections.Counter(r['classification'] for r in rows)),'targets':rows})
 def table(headers,data):return '| '+' | '.join(headers)+' |\n| '+' | '.join(['---']*len(headers))+' |\n'+''.join('| '+' | '.join(str(x).replace('|','/') for x in row)+' |\n' for row in data)
 intro=f'''# Full Catalog Audit — RESEARCH_ONLY

Ngày nghiên cứu: 07/12/2026 (Asia/Ho_Chi_Minh). Snapshot `{snap['version']}`; thời điểm UTC `{snap['capturedAt']}`.
Truy vấn bằng `server/scripts/snapshot-detector-catalog.cjs`, transaction PostgreSQL `READ ONLY`, kiểm chứng `transaction_read_only=on`.
6 danh mục active, 70 target active, 66 visual, 4 non-visual, 693 dịch vụ active. Tổng liên kết dịch vụ qua targetId = 693.
10 class YOLO ánh xạ 10 target, 119 dịch vụ; 56 visual target còn lại chưa có detector chuyên biệt. Có tên trong prompt CLIP không đồng nghĩa đã nhận diện đạt chất lượng.

Tên Việt, ID, danh mục và số dịch vụ lấy từ DB. Tên Anh và synonyms là đề xuất dịch thuật/alias nghiên cứu, không phải cột dữ liệu đã lưu vào DB. `/` trong target biểu thị nhóm đối tượng: đã train một subtype không chứng minh phủ cả nhóm (blender ≠ mọi juicer/mixer; ceiling fan ≠ mọi wall fan).

Nhóm phân loại: {dict(collections.Counter(r['classification'] for r in rows))}. CONTEXT bao gồm không gian và hệ thống có thành phần nhìn thấy, nhưng cần khách chọn phạm vi; không suy diễn chức năng ẩn/hư hỏng.

P1 là shortlist mở rộng; P0 là sửa chất lượng 10 class hiện có, không mở huấn luyện trong task này. Điểm ưu tiên = 0.35×min(số dịch vụ/20,1) + 0.25×visual/3 + 0.20×pretrained/3 + 0.20×data/3. Các ordinal 0–3 là đánh giá kỹ thuật sơ bộ ghi trong JSON; không phải xác suất. Không có thống kê số đơn/frequency trong audit: mức phổ biến chưa đo; `isPopular` của dịch vụ chỉ là merchandising, không thay số đơn.

'''
 (OUT/'FULL-CATALOG-AUDIT.md').write_text(intro+table(['Target ID','Tên Việt','Tên Anh','Synonyms (đề xuất)','Danh mục','Dịch vụ','Phân loại','Ưu tiên','Phương pháp'],[(r['targetId'],r['nameVi'],r['nameEn'],'; '.join(r['synonyms']),r['category'],r['serviceCount'],r['classification'],r['priority'],r['recommendedMethod']) for r in rows]))
 matrix='''# Target Coverage Matrix — RESEARCH_ONLY

Toàn bộ 70 target nằm trong bảng. `Prompt` nghĩa là có mô tả văn bản; chưa chứng minh chất lượng. Tham chiếu hợp lệ/PoC lấy từ manifest mới sau loại trùng; các cột kết quả cập nhật ở EXPANSION-EXPERIMENTS.md. Mọi target vẫn cần khách xác nhận trước truy vấn dịch vụ DB. Mỗi target cần tách subtype trong reference bank rồi gộp lại đúng UUID DB.

'''
 manifest=json.loads((OUT/'evidence/poc-manifest.json').read_text()) if (OUT/'evidence/poc-manifest.json').exists() else {'records':[]}
 (OUT/'TARGET-COVERAGE-MATRIX.md').write_text(matrix+table(['ID','Target','Nhóm','YOLO class','CLIP prompt','Reference / calibration / eval','Dịch vụ','Ưu tiên','Rủi ro / bước tiếp'],[(r['targetId'],r['nameVi'],r['classification'],r['trainedClass'] or '—','Có' if r['identityPrompts'] else 'Không',' / '.join(str(sum(x['targetSlug']==r['slug'] and x['role']==role for x in manifest['records'])) for role in ['reference','calibration','evaluation']),r['serviceCount'],r['priority'],r['caveat']) for r in rows]))
 shortlist=sorted([r for r in rows if r['slug'] in PRIORITY],key=lambda r:(-r['priorityScore'],r['slug']))
 save('priority-shortlist.json',shortlist)
 print(json.dumps({'targets':len(rows),'services':sum(r['serviceCount'] for r in rows),'groups':collections.Counter(r['classification'] for r in rows),'shortlist':len(shortlist),'shortlistServices':sum(r['serviceCount'] for r in shortlist)},ensure_ascii=False))

if __name__=='__main__':main()
