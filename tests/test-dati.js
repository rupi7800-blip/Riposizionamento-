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
  ok((x.farmaci || []).every(y => y.motivo && (y.fonti || []).length && y.fonti.every(fonteOk)), `match ${x.id}: ogni farmaco ha motivo e fonti ben formate`);
  ok((x.farmaci || []).every(y => (y.pagine_revisionate || []).every(paginaOk)), `match ${x.id}: link alle pagine revisionate in https`);
  ok((x.farmaci || []).every(y => (y.bersagli_in_comune || []).every(b => bers.get(y.farmaco_id).has(b))), `match ${x.id}: i bersagli in comune sono davvero bersagli del farmaco nel PDF`);
  ok((x.meccanismi_patologia || []).every(y => (y.pagine_revisionate || []).every(paginaOk)), `match ${x.id}: pagine revisionate dei meccanismi in https`);
  ok((x.meccanismi_patologia || []).every(y => y.testo && (y.fonti || []).every(fonteOk)), `match ${x.id}: meccanismi con fonti ben formate`);
}
console.log(errori ? `\n${errori} errori` : `\nTutto a posto (${m.length} match)`);
process.exit(errori ? 1 : 0);
