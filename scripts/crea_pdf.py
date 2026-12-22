#!/usr/bin/env python3
"""Crea i file PDF scaricabili dei risultati: uno per ogni match, uno per il Piano e uno con tutto.

Uso: python3 -I scripts/crea_pdf.py
Scrive in `pdf/` (match-<id>.pdf, piano.pdf, tutte-le-ricerche.pdf) e `pdf/indice.json`,
che contiene l'impronta (SHA-256) dei dati da cui ogni PDF è stato fatto: `tests/test-dati.js`
controlla che nessun PDF sia rimasto indietro rispetto a `dati/match.json` e `dati/piano.json`.
Va rieseguito dopo ogni modifica ai dati. Serve reportlab e il carattere DejaVu (solo per creare i PDF).
Autore: rupi7800-blip (uso privato, vedi LICENSE).
"""
import hashlib, json, os, sys, datetime
from xml.sax.saxutils import escape
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, Preformatted, KeepTogether
from reportlab.lib.fonts import addMapping

radice = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATI = os.path.join(radice, 'dati')
USCITA = os.path.join(radice, 'pdf')
CARATTERI = '/usr/share/fonts/truetype/dejavu/'
for nome, file in [('DV', 'DejaVuSans.ttf'), ('DV-B', 'DejaVuSans-Bold.ttf'), ('DV-M', 'DejaVuSansMono.ttf')]:
    pdfmetrics.registerFont(TTFont(nome, os.path.join(CARATTERI, file)))
addMapping('DV', 0, 0, 'DV'); addMapping('DV', 1, 0, 'DV-B'); addMapping('DV', 0, 1, 'DV'); addMapping('DV', 1, 1, 'DV-B')  # senza corsivo: il carattere non è installato

def stile(nome, **k):
    base = dict(fontName='DV', fontSize=9, leading=12.5, spaceAfter=3, textColor=colors.HexColor('#1b1b1b'))
    base.update(k); return ParagraphStyle(nome, **base)
S = {
    'titolo': stile('titolo', fontName='DV-B', fontSize=20, leading=25, spaceAfter=6),
    'h1': stile('h1', fontName='DV-B', fontSize=14, leading=18, spaceBefore=12, spaceAfter=5, textColor=colors.HexColor('#0b4f6c')),
    'h2': stile('h2', fontName='DV-B', fontSize=10.5, leading=14, spaceBefore=7, spaceAfter=2),
    'p': stile('p'),
    'tenue': stile('tenue', fontSize=8, leading=11, textColor=colors.HexColor('#555555')),
    'fonte': stile('fonte', fontSize=8, leading=11, leftIndent=8),
    'nota': stile('nota', fontSize=7.5, leading=10, leftIndent=16, textColor=colors.HexColor('#444444')),
    'avviso': stile('avviso', fontSize=9, leading=12.5, backColor=colors.HexColor('#fff4d6'), borderPadding=4, spaceBefore=4, spaceAfter=8),
    'codice': stile('codice', fontName='DV-M', fontSize=6.5, leading=8),
}
e = lambda t: escape(str(t if t is not None else ''))
def P(t, s='p'): return Paragraph(t, S[s])
def pezzi(*xs): return ' · '.join(x for x in xs if x)

def url_fonte(f):
    if f.get('url'): return f['url']
    t = (f.get('tipo') or '').upper(); i = f.get('id', '')
    return {'PMID': f'https://pubmed.ncbi.nlm.nih.gov/{i}/', 'NCT': f'https://clinicaltrials.gov/study/{i}',
            'DOI': f'https://doi.org/{i}', 'PMCID': f'https://pmc.ncbi.nlm.nih.gov/articles/{i}/'}.get(t)

REFERTO = {'nessuna_anomalia_rilevata': 'nessuna anomalia rilevata nei controlli eseguiti', 'anomalie_da_verificare': 'anomalie da verificare', 'non_analizzabile': 'non analizzabile'}

def fonti(lista):
    out = []
    for f in lista or []:
        ok = f.get('verificata') is True
        stato = 'non verificata' if not ok else 'verificata solo in parte' if f.get('esito') == 'parziale' else 'verificata'
        u = url_fonte(f)
        et = e(f"{f.get('tipo', 'fonte')} {f.get('id', '')}".strip())
        if u: et = f'<link href="{e(u)}" color="#0b4f6c">{et}</link>'
        extra = []
        if f.get('ritrattata'): extra.append('<b>RITRATTATO</b>')
        if f.get('livello'): extra.append(f"livello {e(f['livello'])}" + (' · prova indiretta' if f.get('indiretta') else ''))
        tit = e(f['titolo']) + (f" ({e(f['anno'])})" if f.get('anno') else '') if f.get('titolo') else ''
        out.append(P(pezzi(et, e(stato), *extra, tit), 'fonte'))
        if f.get('nota'): out.append(P(e(f['nota']), 'nota'))
        if f.get('tipo') == 'PMID':
            r = f.get('referto')
            out.append(P(('Revisioni scientifiche: «' + e(REFERTO.get(r['stato'], r['stato'])) + f'» ({e(r["slug"])})') if r else 'Revisioni scientifiche: studio non presente nell\'indice.', 'nota'))
    return out

def pagine(lista):
    out = []
    for p in lista or []:
        out.append(P(f"Pagina revisionata · {e(p.get('piattaforma'))}: {e(p.get('titolo'))} · <link href=\"{e(p.get('url'))}\" color=\"#0b4f6c\">{e(p.get('url'))}</link>", 'tenue'))
    return out

farmaci = {x['id']: x for x in json.load(open(os.path.join(DATI, 'farmaci.json'), encoding='utf-8'))['farmaci']}
match = json.load(open(os.path.join(DATI, 'match.json'), encoding='utf-8'))['match']
piano = json.load(open(os.path.join(DATI, 'piano.json'), encoding='utf-8'))
nome_f = lambda i: farmaci[i]['farmaco'] if i in farmaci else i

def blocco_match(m):
    s = [P(e(m['patologia']), 'titolo'), P(f"Creato il {e(m['data'])} · risultati della sessione di ricerca", 'tenue'),
         P('Ipotesi di ricerca da verificare, non indicazioni di cura. Rischi e controindicazioni non sono trattati qui.', 'avviso')]
    if m.get('sintesi'): s += [P('Sintesi', 'h1'), P(e(m['sintesi']))]
    s.append(P('Meccanismi della patologia', 'h1'))
    for x in m.get('meccanismi_patologia', []):
        s += [KeepTogether([P(e(x['testo']), 'p')]), *fonti(x.get('fonti')), *pagine(x.get('pagine_revisionate'))]
    def scheda(x):
        g = [P(f"<b>{e(nome_f(x['farmaco_id']))}</b>", 'h2'), P(f"Gruppo {e(x.get('gruppo', '—'))}" + (': ' + e(x['stato']) if x.get('stato') else ''), 'tenue')]
        if x.get('bersagli_in_comune'): g.append(P('Bersagli in comune: ' + e(', '.join(x['bersagli_in_comune'])), 'tenue'))
        g.append(P(e(x['motivo'])))
        if x.get('evidenza'): g.append(P('Evidenza: ' + e(x['evidenza']), 'tenue'))
        return g + fonti(x.get('fonti')) + pagine(x.get('pagine_revisionate'))
    fa = m.get('farmaci', [])
    if any(x.get('gruppo') == 'A' for x in fa):
        s.append(P('Già standard o già in indicazione (non è riposizionamento)', 'h1'))
        for x in fa:
            if x.get('gruppo') == 'A': s += scheda(x)
    s.append(P('Farmaci abbinati (gruppi B e C)', 'h1'))
    for x in fa:
        if x.get('gruppo') != 'A': s += scheda(x)
    if m.get('non_collegati'):
        s.append(P(e(m.get('non_collegati_titolo') or 'Cercati o considerati, senza collegamento documentato'), 'h1'))
        if m.get('non_collegati_nota'): s.append(P(e(m['non_collegati_nota']), 'tenue'))
        for x in m['non_collegati']:
            s.append(P(f"<b>{e(nome_f(x['farmaco_id']))}</b> — {e(x['motivo'])}", 'fonte'))
            s += fonti(x.get('fonti'))
    if m.get('fuori_lista'):
        s.append(P('Fuori dalla lista del PDF', 'h1'))
        for x in m['fuori_lista']: s += [P(f"<b>{e(x['nome'])}</b>", 'h2'), P(e(x['motivo'])), *fonti(x.get('fonti'))]
    if m.get('naturali'):
        s.append(P('Prodotti naturali e integratori (sezione separata)', 'h1'))
        if m.get('naturali_nota'): s.append(P(e(m['naturali_nota']), 'tenue'))
        for x in m['naturali']:
            s += [P(f"<b>{e(x['nome'])}</b>", 'h2')]
            if x.get('livello_galenic'): s.append(P('Livello nella piattaforma Galenic: ' + e(x['livello_galenic']), 'tenue'))
            s += fonti(x.get('fonti'))
    if m.get('funghi') or m.get('funghi_nota'):
        s.append(P('Funghi (Manuale di Micologia)', 'h1'))
        if m.get('funghi_nota'): s.append(P(e(m['funghi_nota']), 'tenue'))
        for x in m.get('funghi', []):
            s += [P(f"<b>{e(x['nome'])}</b>", 'h2'), *fonti(x.get('fonti'))]
            if x.get('pagina'): s += pagine([x['pagina']])
    if m.get('limiti'):
        s.append(P('Limiti: che cosa non è stato controllato', 'h1'))
        for l in m['limiti']: s.append(P('• ' + e(l)))
    return s

def verifica(fid):
    out = []
    for m in match:
        voci = [*m.get('farmaci', []), *m.get('non_collegati', [])]
        if any(x['farmaco_id'] == fid and any(s.get('verificata') is True for s in x.get('fonti') or []) for x in voci): out.append(m['patologia'])
    return out

def blocco_piano():
    s = [P(e(piano['titolo']), 'titolo'), P(f"Codice {e(piano['codice'])} · risultati della sessione di ricerca", 'tenue'), P(e(piano['avviso']), 'avviso'),
         P(e(piano['origine'])), P(e(piano['legenda']), 'tenue')]
    for mod in piano['moduli']:
        s += [P(f"{e(mod['id'])} · {e(mod['nome'])}", 'h1'), P(e(mod['analogia']), 'tenue')]
        if mod.get('nota'): s.append(P(e(mod['nota'])))
        for mec in mod.get('meccanismi', []):
            b = set(mec.get('bersagli_pdf') or [])
            s.append(P(f"<b>{e(mec['testo'])}</b>" + (' · bersagli: ' + e(', '.join(sorted(b))) if b else ''), 'h2'))
            elenco = [(f, [x for x in f['bersagli'] if x in b]) for f in farmaci.values() if b & set(f['bersagli'])]
            ids = {f['id'] for f, _ in elenco}
            elenco += [(farmaci[i], []) for i in mec.get('citati', []) if i not in ids and i in farmaci]
            if not elenco: s.append(P('Nessun farmaco del PDF condivide questi bersagli.', 'tenue')); continue
            righe = []
            for f, comuni in elenco:
                v = verifica(f['id'])
                righe.append(f"{e(f['farmaco'])}" + (f" ({e(', '.join(comuni))})" if comuni else ' (citato nella conversazione)') + ' — ' + (('verificato in: ' + e('; '.join(v))) if v else 'non verificato'))
            s.append(P('; '.join(righe), 'fonte'))
        if mod.get('leve_ospite'): s.append(P('Leve dell\'ospite: ' + e(', '.join(mod['leve_ospite'])), 'tenue'))
        if mod['id'] == 'M4':
            if mod.get('criterio_ordine'): s.append(P('Criterio di ordine: ' + e(mod['criterio_ordine']), 'tenue'))
            lv = mod.get('livelli_prova', {})
            if lv: s.append(P('Livelli di prova: ' + e('; '.join(f'{k} = {v}' for k, v in lv.items())), 'tenue'))
            for i, t in enumerate(mod.get('temi', []), 1):
                s += [P(f"{i}. {e(t['nome'])} · prova più forte: livello {e(t['prova_piu_forte'])}" + (' (solo prove indirette)' if t.get('indiretta_soltanto') else ''), 'h2'), *fonti(t.get('fonti'))]
            if mod.get('lacune'):
                s.append(P('Cosa non abbiamo trovato', 'h2'))
                for l in mod['lacune']: s.append(P('• ' + e(l)))
    if piano.get('trial'):
        s.append(P('Studi clinici riletti sul registro', 'h1'))
        for t in piano['trial']:
            s += [P(f"<b>{e(nome_f(t['farmaco_id']))}</b> — {e(t['titolo_registro'])}", 'h2'),
                  P(pezzi('stato: ' + e(t.get('stato')), 'fase ' + e(t.get('fase')), 'sponsor: ' + e(t.get('sponsor')), 'aggiornato ' + e(t.get('ultimo_aggiornamento'))), 'tenue')]
            if t.get('condizioni'): s.append(P('Condizioni: ' + e(', '.join(t['condizioni'])), 'tenue'))
            if t.get('esiti_primari'): s.append(P('Esiti primari: ' + e('; '.join(t['esiti_primari'])), 'tenue'))
            if t.get('confronto_con_gemini'): s.append(P('Rispetto alla conversazione: ' + e(t['confronto_con_gemini'])))
            s += fonti(t.get('fonti'))
    if piano.get('avvertenze'):
        s.append(P('Avvertenze sulle fonti della conversazione', 'h1'))
        for a in piano['avvertenze']: s += [P(e(a['testo'])), *fonti(a.get('fonti'))]
    md = piano.get('modello_didattico')
    if md:
        s += [P(e(md['titolo']), 'h1'), P(e(md['avviso']), 'avviso'), P(e(md.get('origine', '')), 'tenue')]
        for c in md.get('comparti', []): s.append(P(f"<b>{e(c.get('simbolo'))}</b> — {e(c.get('nome'))}" + (f" ({e(c['unita'])})" if c.get('unita') else ''), 'fonte'))
        s.append(P('Equazioni (testo LaTeX, copiato senza modifiche)', 'h2'))
        for q in md.get('equazioni_latex', []): s.append(Preformatted(q, S['codice']))
        s.append(P('Codice Python (copiato senza modifiche)', 'h2'))
        s.append(Preformatted(md.get('codice_python', ''), S['codice']))
    return s

def crea(percorso, contenuto, titolo):
    def pie(c, d):
        c.saveState(); c.setFont('DV', 7); c.setFillColor(colors.HexColor('#666666'))
        c.drawString(15 * mm, 9 * mm, f'{titolo} · ipotesi di ricerca, non indicazioni di cura · rupi7800-blip, uso privato')
        c.drawRightString(A4[0] - 15 * mm, 9 * mm, f'pagina {d.page}'); c.restoreState()
    doc = SimpleDocTemplate(percorso, pagesize=A4, leftMargin=15 * mm, rightMargin=15 * mm, topMargin=14 * mm, bottomMargin=16 * mm,
                            title=titolo, author='rupi7800-blip', subject='Riposizionamento dei farmaci')
    doc.build(contenuto, onFirstPage=pie, onLaterPages=pie)

def impronta(*percorsi):
    h = hashlib.sha256()
    for p in percorsi: h.update(open(p, 'rb').read())
    return h.hexdigest()

if __name__ == '__main__':
    os.makedirs(USCITA, exist_ok=True)
    fm, fp, ff = (os.path.join(DATI, n) for n in ('match.json', 'piano.json', 'farmaci.json'))
    indice = {}
    tutto = [P('Riposizionamento dei farmaci: tutte le ricerche', 'titolo'), P('Raccolta dei risultati ottenuti in sessione. Ipotesi di ricerca da verificare, non indicazioni di cura.', 'avviso'),
             P('Contenuto', 'h1')] + [P('• ' + e(m['patologia']), 'p') for m in match] + [P('• ' + e(piano['titolo']), 'p'), PageBreak()]
    for m in match:
        f = f"match-{m['id']}.pdf"; crea(os.path.join(USCITA, f), blocco_match(m), m['patologia'])
        indice[f] = impronta(fm, ff); tutto += blocco_match(m) + [PageBreak()]
        print('creato', f)
    crea(os.path.join(USCITA, 'piano.pdf'), blocco_piano(), piano['titolo']); indice['piano.pdf'] = impronta(fp, fm, ff); print('creato piano.pdf')
    tutto += blocco_piano()
    crea(os.path.join(USCITA, 'tutte-le-ricerche.pdf'), tutto, 'Tutte le ricerche'); indice['tutte-le-ricerche.pdf'] = impronta(fm, fp, ff); print('creato tutte-le-ricerche.pdf')
    json.dump({'creato': datetime.date.today().isoformat(), 'impronte': indice}, open(os.path.join(USCITA, 'indice.json'), 'w'), indent=1)
