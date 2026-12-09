"""Second bounded synonym pass for classes without semantically verified candidates."""
import getpass
import json
import os
import time
from pathlib import Path
from .recover_discovery import query_class
from .records import write_json

QUERIES={'dehumidifier':'dehumidifier appliance','emergency_light':'emergency lamp',
 'float_valve':'water float valve','hedge':'garden hedge shrub','inverter':'solar inverter',
 'irrigation_sprinkler':'lawn sprinkler','lightning_rod':'lightning protection rod',
 'outdoor_light':'streetlight outdoor lamp','range_hood':'cooker hood exhaust',
 'septic_tank':'septic tank cover','tumble_dryer':'clothes dryer',
 'ups':'uninterruptible power supply','vegetable_garden':'vegetable garden bed',
 'voltage_stabilizer':'voltage regulator stabilizer','electrical_wire':'insulated cable wire'}


def main():
    key=os.environ.get('ROBOFLOW_API_KEY') or getpass.getpass('Roboflow key (hidden): ')
    root=Path('docs/ai-object-detection-implementation/recovery/evidence/alias-search')
    root.mkdir(exist_ok=True)
    results=[]
    for name,query in QUERIES.items():
        path=root/(name+'.json')
        if path.exists():
            results.append(json.loads(path.read_text()));continue
        row=query_class({'name':name+'_alias','englishName':query},key)
        row['className']=name
        write_json(path,row);results.append(row)
        if row['status']=='RATE_LIMIT':break
        time.sleep(1.5)
    write_json(root/'summary.json',results)
    print(json.dumps({'queries':len(results)}))


if __name__=='__main__':main()
