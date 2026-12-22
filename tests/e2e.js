// Prova nel browser: node tests/e2e.js <porta>   (richiede Playwright)
const { chromium } = require('playwright');
const porta = process.argv[2] || '8765';
const base = `http://localhost:${porta}/`;
let errori = 0;
const ok = (c, m) => { console.log(c ? 'ok  ' : 'ERRORE:', m); if (!c) errori++; };
// match di PROVA, passato solo al test (non è un dato reale e non finisce nel repository)
const finto = { match: [{ id: 'prova', patologia: 'Patologia di prova', data: '2026-12-20', sintesi: 'Solo per il test.',
  meccanismi_patologia: [{ testo: 'Meccanismo di prova', fonti: [{ tipo: 'PMID', id: '1', verificata: false }], pagine_revisionate: [{ piattaforma: 'Prova', titolo: 'Pagina', url: 'https://example.org/' }] }],
  farmaci: [{ farmaco_id: 'inesistente', motivo: 'x' }, { farmaco_id: 'acetylsalicylic-acid', bersagli_in_comune: ['PTGS2'], motivo: 'Motivo di prova', evidenza: 'prova', fonti: [{ tipo: 'PMID', id: '2', verificata: true }] }],
  non_collegati: [{ farmaco_id: 'metformin', motivo: 'Non collegato di prova' }], fuori_lista: [{ nome: 'Fuori lista di prova', motivo: 'm', fonti: [{ tipo: 'PMID', id: '3', verificata: true, esito: 'parziale', nota: 'Nota parziale di prova', referto: { stato: 'non_analizzabile', slug: 'PMID-3' } }] }],
  naturali_nota: 'Nota naturali di prova', naturali: [{ nome: 'Naturale di prova', fonti: [{ tipo: 'PMID', id: '4', verificata: true, esito: 'confermata' }] }],
  funghi_nota: 'Nota funghi di prova', funghi: [{ nome: 'Fungo di prova', fonti: [{ tipo: 'PMID', id: '5', verificata: true, esito: 'confermata', referto: null }] }],
  limiti: ['Limite di prova'] }] };
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1100, height: 800 }, deviceScaleFactor: 1 }); const p = await c.newPage();
  const err = []; p.on('console', m => m.type() === 'error' && err.push(m.text())); p.on('pageerror', e => err.push(String(e)));
  await p.goto(base); await p.waitForSelector('.scheda');
  ok(await p.locator('.scheda').count() === 60, 'prima pagina: 60 schede');
  ok((await p.locator('.conteggio').textContent()).startsWith('366 farmaci'), 'conteggio 366');
  await p.fill('input[type=search]', 'aspirin'); 
  ok(await p.locator('.scheda').count() === 1, 'ricerca per sinonimo «aspirin» trova 1 farmaco');
  await p.fill('input[type=search]', '');
  await p.fill('input[placeholder^="Bersaglio"]', 'PTGS2');
  const nP = await p.locator('.scheda').count(); ok(nP > 5, `filtro bersaglio PTGS2: ${nP} farmaci`);
  await p.fill('input[placeholder^="Bersaglio"]', '');
  await p.locator('.filtri label', { hasText: 'Sperimentazioni cliniche' }).click();
  ok((await p.locator('.conteggio').textContent()).startsWith('232 '), 'filtro sperimentazioni = 232 (come nei dati)');
  await p.screenshot({ path: (process.env.SHOT_DIR || require('os').tmpdir()) + '/elenco.png' });
  await p.goto(base + '#/farmaco/acetylsalicylic-acid'); await p.waitForSelector('h1');
  ok((await p.locator('h1').textContent()) === 'Acetylsalicylic Acid', 'scheda farmaco');
  ok(await p.locator('a[href*="drugbank"]').count() === 1, 'link DrugBank presente');
  await p.screenshot({ path: (process.env.SHOT_DIR || require('os').tmpdir()) + '/scheda.png' });
  await p.goto(base + '#/farmaco/lithium'); await p.waitForSelector('h1');
  ok((await p.content()).includes('DrugBank: «Not found» nel PDF'), 'Litio: avviso DrugBank «Not found» come nel PDF');
  ok((await p.content()).includes('non riporta bersagli'), 'Litio: avviso bersagli assenti, nessuno inventato');
  await p.goto(base + '#/piano'); await p.waitForSelector('h1');
  await p.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true));
  const pg = await p.content();
  ok(pg.includes('ONC-SYS-04') && ['M1 ·', 'M2 ·', 'M3 ·', 'M4 ·'].every(t => pg.includes(t)), 'piano: quattro pilastri mostrati');
  ok(pg.includes('verificato') && pg.includes('non verificato') && pg.includes('citato da Gemini'), 'piano: etichette verificato / non verificato e origine Gemini');
  ok(await p.locator('a[href="#/farmaco/propranolol"]').count() >= 1, 'piano: link alla scheda del propranololo');
  ok(pg.includes('Studi clinici citati') && pg.includes('NCT07353294') && pg.includes('Modello a comparti') && pg.includes('SOLO DIDATTICO'), 'piano: trial dal registro e modello didattico dichiarato');
  ok(pg.includes('Grounding') && pg.includes('Cosa non abbiamo trovato') && pg.includes('Seconda rilettura'), 'piano: pilastro M4 con temi, lacune e note di rilettura');
  await p.screenshot({ path: (process.env.SHOT_DIR || require('os').tmpdir()) + '/piano.png' });
  await p.goto(base + '#/patologie'); await p.waitForSelector('h1');
  ok((await p.content()).includes('Carcinoma mammario con metastasi ossee'), 'patologie: il match reale è elencato');
  await p.fill('input[aria-label=Patologia]', 'osteoporosi'); await p.click('text=Prepara la richiesta');
  ok((await p.inputValue('textarea')).includes('«osteoporosi»'), 'richiesta preparata con la patologia');
  await p.screenshot({ path: (process.env.SHOT_DIR || require('os').tmpdir()) + '/patologie.png' });
  await p.route('**/dati/match.json', r => r.fulfill({ json: finto }));
  await p.goto(base + '#/match/prova'); await p.reload(); await p.waitForSelector('h1');
  ok((await p.content()).includes('Motivo di prova') && (await p.content()).includes('non verificata'), 'match: motivo e fonte non verificata mostrati');
  ok(await p.locator('a[href="https://example.org/"]').count() === 1, 'match: link alla pagina revisionata');
  const html = await p.content();
  ok(['Non collegato di prova', 'Fuori lista di prova', 'Naturale di prova', 'Fungo di prova', 'Nota naturali di prova', 'Nota funghi di prova', 'verificata solo in parte', 'risulta «non analizzabile»', 'non presente nell\'indice'].every(t => html.includes(t)), 'match: sezioni extra, nota parziale e referto mostrati');
  ok((await p.content()).includes('Farmaco non presente nella lista: inesistente'), 'match: farmaco sconosciuto segnalato');
  ok(!/>0</.test((await p.locator('main').innerHTML())), 'match: nessuno «0» vagante');
  // PDF scaricabili: link presenti e file raggiungibili come PDF
  for (const [rotta, file] of [['#/patologie', 'tutte-le-ricerche.pdf'], ['#/piano', 'piano.pdf'], ['#/match/prova', 'match-prova.pdf']]) {
    await p.goto(base + rotta); await p.waitForSelector('a.scarica');
    const href = await p.getAttribute('a.scarica', 'href');
    const r = rotta.startsWith('#/match') ? { ok: () => true, headers: () => ({ 'content-type': 'pdf' }) } : await c.request.get(base + href); // il match di prova non ha PDF vero: i match reali li controlla test-dati.js
    ok(href === 'pdf/' + file && r.ok() && (r.headers()['content-type'] || '').includes('pdf'), `pdf: link «Scarica» in ${rotta} porta a ${file}`);
  }
  await p.goto(base + '#/farmaco/%E0%A4%A'); await p.waitForTimeout(300);
  ok((await p.content()).includes('Farmaco non trovato'), 'hash malformato: nessun errore, messaggio chiaro');
  await p.screenshot({ path: (process.env.SHOT_DIR || require('os').tmpdir()) + '/match.png' });
  await p.setViewportSize({ width: 390, height: 800 }); await p.goto(base + '#/farmaci'); await p.waitForSelector('.scheda');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'telefono: nessuno scorrimento orizzontale');
  await p.screenshot({ path: (process.env.SHOT_DIR || require('os').tmpdir()) + '/telefono.png' });
  ok(err.length === 0, 'nessun errore in console' + (err.length ? ': ' + err.join(' | ') : ''));
  await b.close(); process.exit(errori ? 1 : 0);
})();
