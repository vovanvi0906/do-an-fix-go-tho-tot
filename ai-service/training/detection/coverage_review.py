"""Conservative source-class semantics for coverage, never training approval."""
import re

ALIASES={'outdoor_light':['streetlight','street light'],'exit_sign':['lit exit sign','unlit exit sign','exit'], 'power_adapter':['adapter'],
 'display_refrigerator':['refrigerator'],'ventilation_fan':['fan'],'floor_drain':['drain'],'air_conditioner':['air conditioner','ac','room air'], 'air_purifier':['air purifier'],
 'automatic_gate':['automatic door'],'coffee_machine':['coffeemaker','coffee maker'],
 'circuit_breaker':['cb','circuit breaker','miniature circuit breaker'],
 'electric_cooktop':['induction cooktop','electric cooker'],'electric_kettle':['kettle'],
 'electric_pressure_cooker':['pressure cooker'],'electrical_panel':['electrical panel','circuit breaker'],
 'electrical_wire':['wire','electrical wire','power cable'],'ev_charger':['charging station','charging gun'],
 'evaporative_cooler':['cooler'],'faucet':['water tap','tap','waste tap'],
 'food_mixer':['mixer','stand mixer'],'gas_stove':['gas stove'], 'light_bulb':['lampada'],
 'power_outlet':['outlet','socket'],'range_hood':['range hood'],'roller_shutter':['shutter'],
 'shower_head':['shower'],'standing_fan':['electric fan'],'toilet_cistern':['toilet'],
 'vacuum_cleaner':['vacuum cleaner'],'washing_machine':['washing machine'],
 'water_filter':['water purifier'],'water_heater':['water heater','hot water shower machine'],
 'water_pump':['pump'],'potted_plant':['potted plants','houseplant']}
AMBIGUOUS={'outdoor_light','display_refrigerator','ventilation_fan','floor_drain','automatic_gate','electric_kettle','electric_pressure_cooker','electrical_panel',
 'ev_charger','evaporative_cooler','food_mixer','shower_head','standing_fan','toilet_cistern','water_heater','water_pump'}
INCOMPLETE={'junction_box','dishwasher','freezer','electric_meter','water_pipe','robot_vacuum','sensor'}


def normalize(text):
    return re.sub(r'[^a-z0-9]+',' ',text.lower()).strip()


def classify_candidate(concept,candidate):
    names={normalize(concept['englishName']),normalize(concept['name'])}
    names.update(normalize(s) for s in ALIASES.get(concept['name'],[]))
    labels={normalize(s) for s in candidate.get('classes',[])}
    return bool(names & labels)
