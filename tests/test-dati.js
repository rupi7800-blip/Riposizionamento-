// Controlli sui dati: node tests/test-dati.js
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'dati');
let errori = 0;
const ko = m => { errori++; console.error('ERRORE:', m); };
const ok = (c, m) => c ? console.log('ok  ', m) : ko(m);
const https = u => { try { return new URL(u).protocol === 'https:'; } catch { return false; } };

const d = JSON.parse(fs.readFileSync(path.join(dir, 'farmaci.json'), 'utf8'));
const f = d.farmaci;
ok(f.length === d.numero_farmaci && f.length === d.link_pubmed_nel_pdf, `${f.length} farmaci = ${d.link_pubmed_nel_pdf} link PubMed contati nel PDF`);
ok(f.length === 366, '366 farmaci (numero atteso oggi)');
ok(new Set(f.map(x => x.id)).size === f.length, 'id unici');
ok(f.every(x => x.farmaco && x.id), 'ogni farmaco ha nome e id');
const ammessi = new Set(['Yes', 'No', 'Unclear', 'N/A']);
for (const k of ['who', 'fuori_brevetto', 'in_vitro', 'in_vivo', 'casi_clinici', 'osservazionali', 'sperimentazioni', 'umano'])
  ok(f.every(x => ammessi.has(x[k])), `valori ammessi in «${k}»`);
ok(f.every(x => https(x.link.pubmed) && /cancer/.test(x.link.pubmed)), 'link PubMed https per tutti (ricerca «cancer», come nel PDF)');
ok(f.every(x => !x.link.drugbank || https(x.link.drugbank)), 'link DrugBank https dove presente');
ok(f.every(x => !x.link.drugbank || x.link.drugbank === 'https://go.drugbank.com/drugs/' + x.drugbank), 'link DrugBank: go.drugbank.com con lo stesso codice DBxxxxx del PDF');
ok(f.every(x => !x.link.link_pdf_drugbank || (x.link.link_pdf_drugbank.endsWith('/drugs/' + x.drugbank))), 'DrugBank: indirizzo originale del PDF conservato e coerente col codice');
ok(f.filter(x => x.link.drugbank).every(x => /^DB\d{5}$/.test(x.drugbank)) && new Set(f.filter(x => x.link.drugbank).map(x => x.drugbank)).size === f.filter(x => x.link.drugbank).length, 'DrugBank: codici DBxxxxx ben formati e senza doppioni');
ok(f.every(x => !x.link.pubchem || https(x.link.pubchem)), 'link PubChem https dove presente');
ok(f.every(x => (x.drugbank === 'Not found') === (x.link.drugbank === null)), 'DrugBank: «Not found» del PDF e assenza del link coincidono');
ok(f.every(x => /^\d{4}-\d{2}-\d{2}$/.test(x.data)), 'date nel formato AAAA-MM-GG');
ok(f.every(x => Array.isArray(x.bersagli)), 'bersagli sempre elenco');

// match: schema minimo (vedi dati/SCHEMA-MATCH.md). Vuoto è valido.
const m = JSON.parse(fs.readFileSync(path.join(dir, 'match.json'), 'utf8')).match;
const ids = new Set(f.map(x => x.id));
const bers = new Map(f.map(x => [x.id, new Set(x.bersagli)]));
ok(JSON.parse(fs.readFileSync(path.join(dir, 'match.json'), 'utf8')).formato === 'match-v1', 'formato match-v1');
ok(new Set(m.map(x => x.id)).size === m.length, 'id match unici');
const fonteOk = s => s && s.tipo && s.id && typeof s.verificata === 'boolean' && (!s.url || https(s.url));
const paginaOk = p => p && https(p.url);
for (const x of m) {
  ok(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(x.id || ''), `match ${x.id}: id solo minuscole, cifre e trattini`);
  ok(x.id && x.patologia && /^\d{4}-\d{2}-\d{2}$/.test(x.data || ''), `match ${x.id}: id, patologia, data`);
  ok((x.farmaci || []).every(y => ids.has(y.farmaco_id)), `match ${x.id}: tutti i farmaci esistono nella lista`);
  ok((x.farmaci || []).every(y => y.motivo && ((y.fonti || []).length || (y.gruppo === 'C' && y.senza_fonti === true)) && (y.fonti || []).every(fonteOk)), `match ${x.id}: ogni farmaco ha motivo e fonti ben formate`);
  ok((x.farmaci || []).every(y => (y.pagine_revisionate || []).every(paginaOk)), `match ${x.id}: link alle pagine revisionate in https`);
  ok((x.farmaci || []).every(y => (y.bersagli_in_comune || []).every(b => (bers.get(y.farmaco_id) || new Set()).has(b))), `match ${x.id}: i bersagli in comune sono davvero bersagli del farmaco nel PDF`);
  ok((x.meccanismi_patologia || []).every(y => (y.pagine_revisionate || []).every(paginaOk)), `match ${x.id}: pagine revisionate dei meccanismi in https`);
  ok((x.meccanismi_patologia || []).every(y => y.testo && (y.fonti || []).every(fonteOk)), `match ${x.id}: meccanismi con fonti ben formate`);
}
for (const x of m) {
  const tutteFonti = [];
  const raccogli = o => { if (Array.isArray(o)) o.forEach(raccogli); else if (o && typeof o === 'object') { if (o.tipo && o.id) tutteFonti.push(o); Object.values(o).forEach(raccogli); } };
  raccogli(x);
  ok(tutteFonti.every(fonteOk), `match ${x.id}: tutte le fonti (anche naturali e funghi) ben formate`);
  ok(tutteFonti.filter(s => s.tipo === 'PMID').every(s => /^\d+$/.test(s.id)), `match ${x.id}: PMID solo cifre`);
  ok(tutteFonti.filter(s => s.tipo === 'PMID').every(s => 'referto' in s && (s.referto === null || (s.referto.stato && s.referto.slug))), `match ${x.id}: ogni PMID ha il campo referto (eseguire scripts/referti.py)`);
  ok(tutteFonti.every(s => !s.verificata || ['confermata', 'parziale'].includes(s.esito)), `match ${x.id}: fonti verificate con esito confermata/parziale`);
  ok(tutteFonti.every(s => s.esito !== 'parziale' || s.nota), `match ${x.id}: ogni fonte parziale dichiara che cosa manca`);
  ok((x.farmaci || []).every(y => ['A', 'B', 'C'].includes(y.gruppo)), `match ${x.id}: ogni farmaco ha il gruppo A, B o C`);
  ok((x.non_collegati || []).every(y => ids.has(y.farmaco_id) && y.motivo), `match ${x.id}: non collegati esistenti e con motivo`);
  const nomi = [...(x.farmaci || []), ...(x.non_collegati || [])].map(y => y.farmaco_id);
  ok(new Set(nomi).size === nomi.length, `match ${x.id}: un farmaco non compare due volte`);
  const pag = [...(x.naturali || []), ...(x.funghi || [])].map(y => y.pagina).filter(Boolean);
  ok(pag.every(paginaOk), `match ${x.id}: pagine dei funghi in https`);
}
// PDF scaricabili: devono esistere e non essere rimasti indietro rispetto ai dati (eseguire scripts/crea_pdf.py)
const crypto = require('crypto');
const impronta = (...nomi) => { const h = crypto.createHash('sha256'); nomi.forEach(n => h.update(fs.readFileSync(path.join(dir, n)))); return h.digest('hex'); };
const pdfDir = path.join(dir, '..', 'pdf');
const indicePdf = fs.existsSync(path.join(pdfDir, 'indice.json')) ? JSON.parse(fs.readFileSync(path.join(pdfDir, 'indice.json'), 'utf8')).impronte : {};
const attesi = { ...Object.fromEntries(m.map(x => [`match-${x.id}.pdf`, impronta('match.json', 'farmaci.json')])), 'piano.pdf': impronta('piano.json', 'match.json', 'farmaci.json'), 'tutte-le-ricerche.pdf': impronta('match.json', 'piano.json', 'farmaci.json') };
for (const [f, h] of Object.entries(attesi)) {
  ok(fs.existsSync(path.join(pdfDir, f)) && fs.statSync(path.join(pdfDir, f)).size > 5000 && fs.readFileSync(path.join(pdfDir, f)).subarray(0, 5).toString() === '%PDF-', `pdf/${f} esiste ed è un PDF`);
  ok(indicePdf[f] === h, `pdf/${f} è aggiornato rispetto ai dati (altrimenti eseguire python3 -I scripts/crea_pdf.py)`);
}
// piano (vedi dati/piano.json)
const piano = JSON.parse(fs.readFileSync(path.join(dir, 'piano.json'), 'utf8'));
const simboli = new Set(f.flatMap(x => x.bersagli));
ok(piano.formato === 'piano-v1' && piano.codice && piano.avviso && piano.origine && piano.legenda, 'piano: formato, codice, avviso, origine e legenda');
ok(piano.moduli.length === 4 && piano.moduli.every(x => /^M\d$/.test(x.id) && x.nome && x.analogia && x.meccanismi.length && x.leve_ospite.length), 'piano: quattro moduli completi');
ok(piano.moduli.every(x => x.meccanismi.every(y => y.testo && (y.citati || []).every(c => ids.has(c)))), 'piano: i farmaci citati esistono nella lista');
ok(piano.moduli.every(x => x.meccanismi.every(y => (y.bersagli_pdf || []).length === 0 || (y.bersagli_pdf || []).some(b => simboli.has(b)))), 'piano: almeno un bersaglio cercato esiste nel PDF per ogni meccanismo');
const m4 = piano.moduli.find(x => x.id === 'M4');
ok((m4.temi || []).length > 0 && m4.temi.every(t => t.nome && t.fonti.length && t.fonti.every(fonteOk)), 'piano M4: temi con fonti ben formate');
ok(m4.temi.every(t => t.fonti.every(s => s.tipo === 'PMID' && /^\d+$/.test(s.id) && s.nota && ['confermata', 'parziale'].includes(s.esito))), 'piano M4: ogni fonte ha PMID, esito e nota');
ok((piano.trial || []).every(t => ids.has(t.farmaco_id) && t.fonti.every(s => s.tipo === 'NCT' && /^NCT\d{8}$/.test(s.id) && fonteOk(s))), 'piano: trial con codice NCT valido e farmaco esistente');
ok(m4.temi.every(t => t.fonti.every(s => s.livello >= 1 && s.livello <= 6 && typeof s.indiretta === 'boolean')), 'piano M4: ogni fonte ha livello di prova 1–6 e prova diretta/indiretta');
ok(m4.temi.every(t => t.fonti.every((s, i, a) => i === 0 || a[i - 1].livello <= s.livello || a[i - 1].indiretta !== s.indiretta)), 'piano M4: fonti ordinate per livello di prova dentro il tema');
ok(m4.temi.every((t, i, a) => i === 0 || !(a[i - 1].indiretta_soltanto && !t.indiretta_soltanto)), 'piano M4: i temi con sole prove indirette vengono dopo gli altri');
console.log(errori ? `\n${errori} errori` : `\nTutto a posto (${m.length} match)`);
process.exit(errori ? 1 : 0);
