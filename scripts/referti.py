#!/usr/bin/env python3
"""Aggiunge a ogni fonte PMID di dati/match.json lo stato del referto di «Revisioni scientifiche».

Uso: python3 -I scripts/referti.py [percorso/indice.json]
Legge soltanto l'indice (sola lettura); scrive solo dati/match.json.
Il campo `referto` è {"stato": ..., "slug": ...} se lo studio è nell'indice, altrimenti null
(nessun referto trovato). L'indirizzo pubblico del sito dei referti è ancora da definire.
"""
import json, os, sys
radice = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
indice = sys.argv[1] if len(sys.argv) > 1 else os.path.join(radice, '..', 'Revisioni-scientifiche', 'web', 'dist-piattaforma', 'dati', 'indice.json')
studi = {}
for s in json.load(open(indice, encoding='utf-8'))['studi']:
    if s.get('pmid') and s.get('stato') and s.get('slug'): studi[str(s['pmid'])] = {'stato': s.get('stato'), 'slug': s.get('slug')}
percorso = os.path.join(radice, 'dati', 'match.json')
dati = json.load(open(percorso, encoding='utf-8'))
conta = {'con': 0, 'senza': 0}
def passa(o):
    if isinstance(o, dict):
        if o.get('tipo') == 'PMID' and 'id' in o:
            o['referto'] = studi.get(str(o['id']))
            conta['con' if o['referto'] else 'senza'] += 1
        for v in o.values(): passa(v)
    elif isinstance(o, list):
        for v in o: passa(v)
passa(dati)
json.dump(dati, open(percorso, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f"Fonti con referto: {conta['con']}; senza referto: {conta['senza']}")
