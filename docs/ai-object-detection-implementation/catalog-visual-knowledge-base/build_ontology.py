"""Research ontology from real DB UUIDs; no schema or business catalog mutations."""
from common import *

# Ordered with the UUID-sorted snapshot used by the previous audit.
# Subtypes are visual identities, not new service targets.
DETAILS='''water dispenser|bottle-fed dispenser;bottom-loading dispenser;countertop dispenser|tall cabinet, dispensing taps, bottle or drip tray|water purifier,refrigerator
garden hedge|hedge;flower bed;vegetable patch|continuous planting bed or trimmed rows of plants|potted plant,shade tree
kitchen interior|home kitchen;external kitchen surfaces|countertops, cabinets and cooking area|individual gas stove,bathroom interior
clothes dryer|front-loading tumble dryer;vented dryer|drum door, control panel, no visible wash tub|washing machine,dishwasher
power adapter|wall adapter;AC DC power brick;open frame supply|plug pins or insulated brick, output cable|UPS,phone charger,smart plug
smart switch|smart wall switch;relay module|wall plate or relay enclosure, optional indicator|ordinary wall switch,circuit breaker
smart plug|plug-in smart socket;mechanical timer socket;digital timer socket|plug pins, receptacle, timer ring or display|wall socket,power adapter
soft furnishing|sofa;mattress;carpet;curtain|upholstered seating, padded bed slab, textile floor covering or hanging fabric|window,bed frame,wooden chair
outdoor light|garden bollard;outdoor wall lantern;floodlight|weatherproof housing, mounting bracket or garden post|light bulb,chandelier
automatic gate electrics|roller shutter motor;automatic gate motor;powered gate assembly|gate/shutter together with drive motor or controller|manual gate,garage door
air purifier|tower air purifier;box air purifier;dehumidifier|air intake grille, control panel, enclosed floor cabinet|air cooler,portable air conditioner
lawn|residential lawn;grass patch|continuous short grass covering ground|crop field,artificial green carpet
office or shop interior|office workspace;retail shop|desks and office chairs or merchandise shelves|living room,warehouse
EV charger|wallbox charger;charging pedestal;EV charging connector|thick charging cable and vehicle connector|ordinary outlet,extension lead
electrical cable|insulated single-core wire;multicore cable;exposed cable bundle|flexible insulated conductors, cut copper ends or spooled cable|water hose,pipe,network cable
floor drain|square floor drain;round floor drain|grated drainage opening flush with floor|shower head,vent grille
air conditioner|wall split indoor unit;outdoor condenser;ceiling cassette|horizontal vents or condenser fan grille|air cooler,ventilation fan
range hood|chimney hood;under-cabinet hood;island hood|wide extractor canopy, filter underside, above cooktop|microwave,wall cabinet
dishwasher|freestanding dishwasher;integrated dishwasher;countertop dishwasher|front rectangular door, control strip, dish racks when open|washing machine,oven,refrigerator
electrical distribution panel|enclosed breaker panel;open distribution board|cabinet with organized breaker rows and wiring|single circuit breaker,server rack
water system component|water tank;centrifugal water pump;float valve|large storage vessel, pump housing or tank float mechanism|pump electrical parts,pressure vessel
whole-house electrical system|||room electrical system
circuit breaker|single pole MCB;multi-pole breaker|DIN rail housing, toggle lever, terminal screws|RCD,smart relay,wall switch
ceiling or wall fan|ceiling fan;wall-mounted fan|ceiling-mounted blades or wall bracket and guard|pedestal fan,extractor fan
sink|bathroom washbasin;kitchen sink;pedestal basin|open bowl with drain and rim|bathtub,toilet
faucet or shower|sink faucet;shower head;shower mixer|metal spout, control handle or perforated shower head|floor drain,water valve
refrigerator|top-freezer fridge;side-by-side fridge;French-door fridge|tall insulated cabinet with food storage doors|freezer,wardrobe
electrical survey task|||electrical equipment
automation sensor|motion sensor;photoelectric sensor;temperature sensor housing|small sensing dome, lens or probe|security camera,smoke alarm
junction box|surface junction box;recessed electrical box|enclosure with cable entries and wire terminals|distribution panel,network box
freezer or chiller|chest freezer;upright freezer;display chiller|insulated cabinet, lid or transparent refrigerated display|refrigerator,storage cabinet
bathroom interior|toilet room;shower room|tiled floor and walls, sanitary fixtures|individual sink,kitchen interior
electric cooker|electric rice cooker;electric pressure cooker|covered countertop pot, insulated shell, controls|ordinary cooking pot,slow cooker
decorative light|chandelier;pendant light;decorative ceiling fixture|ornamental suspended frame, multiple lamp arms|bare bulb,outdoor lantern
solar power system|rooftop photovoltaic array;solar inverter|rectangular panel array or wall-mounted inverter enclosure|solar water heater,UPS
toilet|close-coupled toilet;wall hung toilet;flush cistern|ceramic bowl and seat or toilet water tank|sink,bidet
electric cooktop|induction cooktop;infrared ceramic cooktop|flat glass surface, printed cooking rings, touch controls|gas stove,ordinary hotplate
food preparation appliance|blender;juicer;stand mixer;hand mixer|motor base with jar, fruit feed chute or beaters|coffee machine,food processor
water purifier|under-sink RO filter;countertop water purifier|filter cartridges, tubing or dedicated purifier cabinet|water dispenser,air purifier
gas cooktop|freestanding gas range;built-in gas hob;portable gas burner|visible burner cap, pot supports, gas control knobs|electric coil stove,induction hob,charcoal barbecue
electric water heater|storage water heater;instant electric heater|insulated tank or wall box with water pipe connections|water dispenser,gas heater
evaporative air cooler|portable evaporative cooler;tower air cooler|large louvered air grille, water tank housing|portable air conditioner,electric fan
emergency light|exit sign;emergency twin-head lamp|exit pictogram or small battery-backed lamp housing|advertising sign,ordinary LED fixture
household glazing|house window;glass door;balcony glazing|architectural glass panes in fixed frames or balcony railing|car window,doorway without glass,curtain
electrical meter|analog electricity meter;digital electricity meter;handheld electrical meter|numeric display or metering dial, terminals|thermostat,timer socket
residual current device|RCD;RCBO|DIN housing, test button and switch|MCB,ordinary wall switch
extractor fan|bathroom extractor fan;wall ventilation fan|fan blades behind wall or ceiling grille|ceiling fan,air conditioner
fixed-equipment power circuit|||power adapter
clothes iron|dry iron;steam iron;steam generator iron|pointed soleplate, handle and thermostat|hair dryer,handheld vacuum
electric oven appliance|electric oven;toaster oven;basket air fryer;oven-style air fryer|glazed oven door with cavity racks or enclosed air fryer basket|microwave,wood-fired oven,fireplace,gas stove
electric room fan|pedestal fan;table fan;tower fan|portable stand or base, blade guard or tall oscillating grille|ceiling fan,extractor fan,air cooler
earthing and lightning protection|ground rod connection;lightning rod;earthing conductor|metal grounding rod, roof air terminal or ground conductor|water pipe,ordinary cable
vacuum cleaner|canister vacuum;upright vacuum;stick vacuum;robot vacuum|suction nozzle, hose or floor robot disc|floor polisher,steam mop,air purifier
electric light source|incandescent bulb;LED bulb;CFL tube bulb;LED tube;LED panel|bulb envelope or luminous tube/panel, electrical base|decorative chandelier,outdoor light,glass bottle
doorbell|wired doorbell button;wireless doorbell;door chime|push-button wall plate or chime enclosure|wall light switch,intercom
water pump electrical component|pump motor housing;pump electrical terminal box|motor casing or wiring box on water pump|water pump plumbing assembly,fan motor
microwave oven|countertop microwave;built-in microwave|front glass door, control keypad and enclosed metal cabinet|electric oven,toaster oven
power outlet|wall outlet;surface mounted socket;multi-gang wall outlet|plug-pin openings in wall faceplate|light switch,smart plug
irrigation installation|drip irrigation line;sprinkler network;garden landscape|watering lines, emitters or sprinklers in garden|water supply pipe,lawn only
room electrical system|||whole-house electrical system
home interior|apartment living room;bedroom;house interior|furniture arrangement and enclosing residential space|office,shop
drainage access|septic tank access;manhole;sewer inlet|ground access cover, inspection opening or drain channel|floor drain,water tank
large shade tree|broadleaf shade tree;palm tree;conifer tree|visible trunk with substantial crown and scale context|potted plant,flower closeup,leaf closeup
washing machine|front-loading washer;top-loading washer;washer dryer|wash drum, loading lid or front porthole and controls|dryer,dishwasher
power backup|UPS;voltage stabilizer|power electronics enclosure, display or battery backup outlets|PC case,power adapter
interior surfaces|floor;wall;ceiling;furniture surfaces|continuous tile, timber, plaster or furniture surface|whole-room scene,isolated appliance
plumbing pipe|PVC drain pipe;metal water supply pipe;exposed plumbing fittings|rigid cylindrical pipes, elbows and couplings|electrical conduit,flexible cable,irrigation line
wall light switch|rocker light switch;toggle light switch;push-button wall switch|wall faceplate with mechanical switch actuator|doorbell,wall outlet,smart control panel
countertop beverage appliance|coffee machine;electric kettle|coffee brewing body with carafe or kettle with powered base, handle and spout|stovetop kettle,coffee cup,water dispenser
potted ornamental plant|potted foliage plant;potted flowering plant;potted bonsai|living plant visibly rooted in container or ornamental planter|large landscape tree,artificial plant,empty flowerpot'''.splitlines()

def main():
 if (OUT/'evidence/dataset-lock.json').exists():raise RuntimeError('ONTOLOGY_LOCKED_WITH_DATASET: create a new versioned run for ontology edits')
 audit=read(OLD/'evidence/catalog-audit.json')['targets'];snap=read(OUT/'evidence/catalog-readonly.json')
 assert len(DETAILS)==len(audit)==70
 ids={t['id']:t for t in snap['payload']['targets']};short={t['targetId'] for t in read(OLD/'evidence/priority-shortlist.json')}
 targets=[]
 for t,line in zip(audit,DETAILS):
  concept,subtypes,attrs,confusions=line.split('|');db=ids[t['targetId']]
  non=t['classification']=='NON_VISUAL';st=[]
  for i,label in enumerate(subtypes.split(';') if subtypes else []):
   st.append({'id':f"{t['slug']}::{i+1:02d}",'nameEn':label,'mapping':'same target UUID; visual subtype only',
    'positivePrompts':[f'a photo of a {label}',f'a close-up photo of a {label}'],
    'visualAttributes':attrs.split(', '),'contextualPrompts':[f'a {label} in a residential home']})
  targets.append({'targetId':t['targetId'],'categoryId':db['categoryId'],'slug':t['slug'],'categorySlug':t['categorySlug'],
   'nameVi':t['nameVi'],'nameEn':t['nameEn'],'synonyms':t['synonyms'],
   'priority15':t['targetId'] in short,'recognitionKind':t['classification'],
   'visualSubtypes':st,'visualAttributes':attrs.split(', ') if attrs else [],
   'commonConfusingObjects':confusions.split(','),'conceptEn':concept,
   'positiveTextPrompts':[f'a photo of a {concept}'] if not non else [],
   'contextualPrompts':[f'a {concept} in a residential home'] if not non else [],
   'recognitionStrategy':('manual_only' if non else 'scene_retrieval_then_scope_confirmation' if t['classification']=='CONTEXT' else 'object_text_and_subtype_retrieval_then_confirmation'),
   'baselinePrompts':t['identityPrompts'],'serviceCount':t['serviceCount'],
   'mappingCaveat':('Visible appearance does not determine electrical function or service scope; ask customer' if any(s in t['slug'] for s in ['thong-minh','phan-dien','chong-ro','tuoi','he-thong','tiep-dia']) else 'Recognize visible identity only; customer selects target and real services from DB'),
   'coverageStatus':'ontology_only_not_empirical_support'})
 ontology={'schema':'fixgo.visual-ontology.v1','scope':'RESEARCH_ONLY','catalogVersion':snap['version'],'targets':targets,
  'policy':'No fault prompts; no invented DB targets; non-visual targets excluded from embedding universe'}
 save(OUT/'visual-ontology.json',ontology)
 lines=['# Visual ontology — RESEARCH_ONLY','',f"70 real target UUIDs, 66 visual, 4 manual; {sum(len(t['visualSubtypes']) for t in targets)} visual subtypes. Category IDs and target IDs verified against live read-only snapshot. English translations and subtype identifiers are research metadata, not DB records.",'',
 'Priority 15 targets are listed first. Empty visual subtype lists on four manual tasks are intentional. Brand, defect and service labels are never inferred. Electrical pump parts versus plumbing pump assembly can share appearance; customer must confirm service scope. A stovetop kettle is not automatically an electric kettle; an empty pot is not a potted living plant; automotive glazing is not household glazing.','']
 for t in sorted(targets,key=lambda t:(not t['priority15'],t['slug'])):
  lines.extend([f"## {t['nameVi']}",'',f"- Target UUID: `{t['targetId']}`; category ID: `{t['categoryId']}`; EN: {t['nameEn']}.",
   '- Synonyms: '+'; '.join(t['synonyms'])+'.',
   '- Visual subtypes: '+('; '.join(f"{s['id']}: {s['nameEn']}" for s in t['visualSubtypes']) or 'None — manual task')+'.',
   '- Attributes: '+('; '.join(t['visualAttributes']) or 'Not visually identifiable')+'.',
   '- Confusions: '+'; '.join(t['commonConfusingObjects'])+'.',
   '- Positive prompts: '+'; '.join(t['positiveTextPrompts'])+'.',
   '- Context prompts: '+'; '.join(t['contextualPrompts'])+'.',
   f"- Strategy: `{t['recognitionStrategy']}`. {t['mappingCaveat']}",''])
 (OUT/'VISUAL-ONTOLOGY.md').write_text('\n'.join(lines))
 checkpoint('ONTOLOGY_COMPLETE',{'targets':70,'visual':66,'manual':4,'subtypes':sum(len(t['visualSubtypes']) for t in targets),'ontologySha256':sha(OUT/'visual-ontology.json')})
 print('Ontology targets',len(targets))
if __name__=='__main__':main()
