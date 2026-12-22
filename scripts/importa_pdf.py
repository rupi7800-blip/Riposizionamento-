#!/usr/bin/env python3
"""Importa la «Tabella Farmaci – Drug Repurposing» (PDF) in dati/farmaci.json.

Uso:  python3 -I scripts/importa_pdf.py <percorso-del-PDF> [dati/farmaci.json]

Nulla viene aggiunto o tradotto: i valori restano quelli del PDF.
Le uniche correzioni sono gli «a capo» che spezzano una parola; ognuna
è elencata nel campo "correzioni" del file prodotto.
"""
import json, logging, re, sys, unicodedata
import pdfplumber

logging.disable(logging.CRITICAL)
COLONNE = ['farmaco', 'sinonimi', 'indicazioni', 'who', 'fuori_brevetto', 'in_vitro', 'in_vivo',
           'casi_clinici', 'osservazionali', 'sperimentazioni', 'umano', 'bersagli', 'data', 'drugbank',
           'pubchem', 'pubmed']
# colonne di testo in cui un «a capo» può spezzare una parola
TESTUALI = (0, 1, 2)
# parole spezzate a metà dal PDF, senza trattino (verificate a mano sull'immagine del PDF)
SPEZZATE_SENZA_TRATTINO = {('Adenosylmethionin', 'e'), ('Hexadecylphospho', 'choline')}

def unisci(righe, correzioni, farmaco):
    out = righe[0]['text']
    for a, b in zip(righe, righe[1:]):
        ta, tb = a['text'], b['text']
        ultima, prima = ta.split(' ')[-1], tb.split(' ')[0]
        if ta.endswith('-'):
            sep = ''
            correzioni.append(f'{farmaco}: «{ultima} {prima}» unito in «{ultima}{prima}» (a capo dopo trattino)')
        elif (ultima, prima) in SPEZZATE_SENZA_TRATTINO:
            sep = ''
            correzioni.append(f'{farmaco}: «{ultima} {prima}» unito in «{ultima}{prima}» (parola spezzata)')
        else:
            sep = ' '
        out += sep + tb
    return out

def slug(testo):
    t = unicodedata.normalize('NFKD', testo).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')

def main(pdf, uscita):
    farmaci, correzioni, avvisi, scartate = [], [], [], []
    link_pubmed_pdf = 0
    with pdfplumber.open(pdf) as p:
        for n, pg in enumerate(p.pages, 1):
            collegamenti = pg.hyperlinks
            link_pubmed_pdf += sum(1 for l in collegamenti if 'pubmed' in l['uri'])
            for t in pg.find_tables():
                for riga in t.rows:
                    celle = riga.cells
                    if not celle or any(c is None for c in celle) or len(celle) != 16:
                        scartate.append(f'pagina {n}: riga con {len(celle or [])} celle')
                        continue
                    nome = (pg.crop(celle[0]).extract_text() or '').replace('\n', ' ').strip()
                    if nome == 'Drug':
                        continue
                    v = []
                    for i, c in enumerate(celle):
                        cr = pg.crop(c)
                        if i in TESTUALI:
                            righe = cr.extract_text_lines()
                            v.append(unisci(righe, correzioni, nome) if righe else '')
                        else:
                            v.append((cr.extract_text() or '').replace('\n', ' ').strip())
                    d = dict(zip(COLONNE, v))
                    _, top, _, bot = riga.bbox
                    link = {'drugbank': None, 'pubchem': None, 'pubmed': None}
                    for l in collegamenti:
                        if top - 1 <= l['top'] and l['bottom'] <= bot + 1:
                            for k in link:
                                if k in l['uri']:
                                    link[k] = l['uri']
                    d['id'] = slug(d['farmaco'])
                    d['bersagli'] = [x.strip() for x in d['bersagli'].split(';') if x.strip()]
                    # DrugBank: il PDF punta a www.drugbank.ca (non raggiungibile); il sito usa go.drugbank.com
                    # con lo stesso codice DBxxxxx. L'indirizzo originale del PDF resta in `link_pdf_drugbank`.
                    link['link_pdf_drugbank'] = link['drugbank']
                    if link['drugbank']:
                        mm = re.search(r'/drugs/(DB\d{5})\b', link['drugbank'])
                        link['drugbank'] = f'https://go.drugbank.com/drugs/{mm.group(1)}' if mm else None
                    d['link'] = link
                    d['pagina_pdf'] = n
                    farmaci.append(d)
    # controlli di coerenza: la prima volta che qualcosa non torna, si ferma
    ids = [f['id'] for f in farmaci]
    if len(ids) != len(set(ids)): raise SystemExit('id doppi')
    if scartate: raise SystemExit(f'righe scartate: {scartate}')
    if link_pubmed_pdf != len(farmaci): raise SystemExit(f'link PubMed nel PDF {link_pubmed_pdf} diversi dalle righe importate {len(farmaci)}')
    for f in farmaci:
        for b in f['bersagli']:
            # i bersagli sono simboli (es. PTGS2); se contengono spazi si segnala senza modificarli
            if not re.fullmatch(r'[A-Za-z0-9_.\- ]+', b): raise SystemExit(f'bersaglio sospetto «{b}» in {f["farmaco"]}')
            if ' ' in b:
                avvisi.append(f'{f["farmaco"]}: bersaglio scritto per esteso nel PDF: «{b}»')
    json.dump({'fonte': 'Tabella Farmaci – Drug Repurposing (PDF fornito da Roberto, 13 pagine)',
               'numero_farmaci': len(farmaci), 'link_pubmed_nel_pdf': link_pubmed_pdf, 'correzioni': correzioni, 'avvisi': avvisi, 'farmaci': farmaci},
              open(uscita, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'{len(farmaci)} farmaci, {len(correzioni)} correzioni -> {uscita}')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'dati/farmaci.json')
