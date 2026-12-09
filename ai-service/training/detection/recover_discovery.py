"""Correct SDK type-filter mismatch, bounded requests and per-query evidence."""
import argparse
import getpass
import json
import os
import time
from pathlib import Path
import requests
from roboflow.config import API_URL
from .search_response import classify, public_results

SYNONYMS = {'power_outlet':'electrical outlet socket', 'air_conditioner':'air conditioner',
            'electric_cooktop':'induction cooker', 'standing_fan':'electric fan',
            'faucet':'water tap faucet', 'water_dispenser':'water dispenser',
            'circuit_breaker':'MCB circuit breaker', 'coffee_machine':'coffee maker'}


def query_class(row, key):
    query = SYNONYMS.get(row['name'], row['englishName'])
    try:
        response = requests.get(API_URL+'/universe/search',params={'q':query,'type':'object-detection',
                                'limit':3,'api_key':key},timeout=(10,20))
        try:
            data = response.json()
        except ValueError:
            data = None
        return {'className':row['name'],'query':query,'filter':'object-detection',
                'httpStatus':response.status_code,'status':classify(response.status_code,data),
                'candidates':public_results(data) if classify(response.status_code,data)=='RESULTS' else []}
    except requests.Timeout:
        return {'className':row['name'],'query':query,'status':'TIMEOUT','candidates':[]}
    except requests.RequestException:
        return {'className':row['name'],'query':query,'status':'NETWORK_ERROR','candidates':[]}


def main():
    p=argparse.ArgumentParser();p.add_argument('--ontology',type=Path,required=True);p.add_argument('--output',type=Path,required=True)
    args=p.parse_args();args.output.mkdir(parents=True,exist_ok=True)
    key=os.environ.get('ROBOFLOW_API_KEY') or getpass.getpass('Roboflow key (hidden): ')
    results=[]
    for row in json.loads(args.ontology.read_text())['classes']:
        path=args.output/(row['name']+'.json')
        if path.exists() and json.loads(path.read_text())['status'] not in ['RATE_LIMIT','TIMEOUT','NETWORK_ERROR']:
            results.append(json.loads(path.read_text()));continue
        result=query_class(row,key);path.write_text(json.dumps(result,indent=2));results.append(result)
        if result['status']=='RATE_LIMIT':
            print('Rate limited; stop, retain results for resume');break
        time.sleep(1.5)
    (args.output/'summary.json').write_text(json.dumps(results,indent=2))
    print(json.dumps({'queried':len(results),'withCandidates':sum(bool(r['candidates']) for r in results)}))


if __name__=='__main__':main()
