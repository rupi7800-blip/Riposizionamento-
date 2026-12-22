'use strict';
// Piattaforma leggera, senza librerie. Tutti i testi dei dati passano da textContent (mai innerHTML).

// Il PDF separa lo «stato WHO/brevetto» dalle «evidenze sperimentali e cliniche»: qui restano due gruppi.
const STATO = [['who', 'WHO'], ['fuori_brevetto', 'Fuori brevetto']];
const EVIDENZE = [
  ['in_vitro', 'In vitro'], ['in_vivo', 'In vivo'], ['casi_clinici', 'Casi clinici'],
  ['osservazionali', 'Studi osservazionali'], ['sperimentazioni', 'Sperimentazioni cliniche'], ['umano', 'Studi sull\u2019uomo']
];
const ETICHETTE = [...STATO, ...EVIDENZE];
// «Studi sull'uomo» (colonna Human) non è sommato: potrebbe riassumere le altre colonne cliniche (da chiedere a Roberto).
const CONTA = EVIDENZE.filter(([k]) => k !== 'umano');
const VALORI = { Yes: 'Sì', No: 'No', Unclear: 'Incerto', 'N/A': 'Non applicabile' };
const PAGINA = 60; // schede mostrate per volta

let piano = null, farmaci = [], match = [], indice = new Map(), tuttiBersagli = [];
const app = document.getElementById('app');

function h(tag, att, ...figli) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(att || {})) {
    if (v === false || v == null) continue;
    if (k === 'on') for (const [ev, fn] of Object.entries(v)) e.addEventListener(ev, fn);
    else if (k === 'testo') e.textContent = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const f of figli.flat()) if (f != null && f !== false) e.append(f.nodeType ? f : document.createTextNode(String(f)));
  return e;
}
const httpsSicuro = u => { try { return new URL(u).protocol === 'https:' ? u : null; } catch { return null; } };
const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const val = v => VALORI[v] || v || '—';

function link(testo, url, classe) {
  const u = httpsSicuro(url);
  return u ? h('a', { href: u, target: '_blank', rel: 'noopener noreferrer', class: classe }, testo) : null;
}

function scaricaPdf(file, testo) {
  return h('p', {}, h('a', { class: 'scarica', href: 'pdf/' + file, download: file, type: 'application/pdf' }, '⬇ ' + testo));
}

function urlFonte(f) {
  if (f.url) return f.url;
  const t = (f.tipo || '').toUpperCase();
  if (t === 'PMID') return 'https://pubmed.ncbi.nlm.nih.gov/' + encodeURIComponent(f.id) + '/';
  if (t === 'NCT') return 'https://clinicaltrials.gov/study/' + encodeURIComponent(f.id);
  if (t === 'DOI') return 'https://doi.org/' + f.id;
  if (t === 'PMCID') return 'https://pmc.ncbi.nlm.nih.gov/articles/' + encodeURIComponent(f.id) + '/';
  return null;
}
const REFERTO = { nessuna_anomalia_rilevata: 'nessuna anomalia rilevata nei controlli eseguiti', anomalie_da_verificare: 'anomalie da verificare', non_analizzabile: 'non analizzabile' };
function fonti(lista) {
  return h('div', { class: 'fonti' }, (lista || []).map(f => {
    const et = `${f.tipo || 'fonte'} ${f.id || ''}`.trim();
    const ok = f.verificata === true;
    const a = link(et, urlFonte(f));
    const livello = f.livello ? h('span', { class: 'pillola' + (f.indiretta ? ' avviso' : '') }, `livello ${f.livello}${f.indiretta ? ' · prova indiretta' : ''}`) : null;
    const ritr = f.ritrattata ? h('span', { class: 'pillola avviso' }, 'RITRATTATO') : null;
    const stato = !ok ? 'non verificata' : f.esito === 'parziale' ? 'verificata solo in parte' : 'verificata';
    const dettagli = !(f.titolo || f.nota || f.tipo === 'PMID') ? null : h('details', {}, h('summary', {}, (f.titolo ? f.titolo + (f.anno ? ` (${f.anno})` : '') : 'dettagli')),
      f.nota && h('p', {}, f.nota),
      f.tipo === 'PMID' && h('p', { class: 'tenue' }, f.referto ? `Revisioni scientifiche: lo studio risulta «${REFERTO[f.referto.stato] || f.referto.stato}» (${f.referto.slug}); indirizzo del referto da definire.` : 'Revisioni scientifiche: studio non presente nell\'indice.'));
    return h('div', { class: ok ? '' : 'nv' }, a || et, ' · ' + stato, ' ', ritr, livello, dettagli);
  }));
}
const pagineDi = lista => lista && lista.length ? h('div', { class: 'fonti' }, lista.map(p => link(`${p.piattaforma || 'pagina'}: ${p.titolo || p.url}`, p.url))) : null;

/* ---------- elenco farmaci ---------- */
const stato = { q: '', b: '', flag: new Set(), ord: 'nome', n: PAGINA };

function leggiQuery(hash) {
  const [, qs = ''] = hash.split('?');
  const p = new URLSearchParams(qs);
  stato.q = p.get('q') || ''; stato.b = p.get('b') || '';
  stato.flag = new Set((p.get('f') || '').split(',').filter(Boolean));
  stato.ord = p.get('o') || 'nome'; stato.n = PAGINA;
}
function scriviQuery() {
  const p = new URLSearchParams();
  if (stato.q) p.set('q', stato.q);
  if (stato.b) p.set('b', stato.b);
  if (stato.flag.size) p.set('f', [...stato.flag].join(','));
  if (stato.ord !== 'nome') p.set('o', stato.ord);
  const s = p.toString();
  history.replaceState(null, '', '#/farmaci' + (s ? '?' + s : ''));
}
const nEvidenze = f => CONTA.filter(([k]) => f[k] === 'Yes').length;

function filtrati() {
  const q = norm(stato.q).trim(), b = stato.b.trim().toUpperCase();
  const r = farmaci.filter(f => {
    if (q && !f._testo.includes(q)) return false;
    if (b && !f.bersagli.some(x => x.toUpperCase() === b)) return false;
    for (const k of stato.flag) if (f[k] !== 'Yes') return false;
    return true;
  });
  const ord = {
    nome: (a, c) => a.farmaco.localeCompare(c.farmaco, 'en'),
    evidenze: (a, c) => nEvidenze(c) - nEvidenze(a) || a.farmaco.localeCompare(c.farmaco, 'en'),
    bersagli: (a, c) => c.bersagli.length - a.bersagli.length || a.farmaco.localeCompare(c.farmaco, 'en'),
    data: (a, c) => c.data.localeCompare(a.data) || a.farmaco.localeCompare(c.farmaco, 'en')
  }[stato.ord] || (() => 0);
  return r.sort(ord);
}

function vistaElenco() {
  const elenco = h('div', { class: 'elenco' });
  const conta = h('p', { class: 'conteggio', 'aria-live': 'polite' });
  const altri = h('button', { class: 'secondario', type: 'button' }, 'Mostra altri');
  const gruppo = (titolo, voci) => h('div', { class: 'filtri', role: 'group', 'aria-label': titolo }, h('strong', { class: 'tenue' }, titolo + ':'),
    voci.map(([k, et]) => h('label', {}, h('input', {
      type: 'checkbox', checked: stato.flag.has(k),
      on: { change: e => { e.target.checked ? stato.flag.add(k) : stato.flag.delete(k); stato.n = PAGINA; ridisegna(); } }
    }), et)));
  const filtri = h('div', { class: 'riga', style: 'display:grid;gap:.5rem' }, gruppo('Stato', STATO), gruppo('Evidenze', EVIDENZE));
  const cerca = h('input', {
    type: 'search', value: stato.q, placeholder: 'Cerca farmaco, sinonimo, indicazione o bersaglio…', 'aria-label': 'Cerca',
    on: { input: e => { stato.q = e.target.value; stato.n = PAGINA; ridisegna(); } }
  });
  const bers = h('input', {
    type: 'text', value: stato.b, list: 'lista-bersagli', placeholder: 'Bersaglio esatto (es. PTGS2)', 'aria-label': 'Bersaglio',
    on: { input: e => { stato.b = e.target.value; stato.n = PAGINA; ridisegna(); } }
  });
  const ord = h('select', { 'aria-label': 'Ordina', on: { change: e => { stato.ord = e.target.value; stato.n = PAGINA; ridisegna(); } } },
    [['nome', 'Ordine alfabetico'], ['evidenze', 'Più evidenze'], ['bersagli', 'Più bersagli'], ['data', 'Aggiornati di recente']]
      .map(([v, t]) => h('option', { value: v, selected: stato.ord === v }, t)));
  const azzera = h('button', { class: 'secondario', type: 'button', on: { click: () => { stato.q = ''; stato.b = ''; stato.flag.clear(); stato.ord = 'nome'; stato.n = PAGINA; scriviQuery(); vista(); } } }, 'Azzera');
  altri.addEventListener('click', () => { stato.n += PAGINA; ridisegna(); });

  function ridisegna() {
    scriviQuery();
    const r = filtrati();
    conta.textContent = `${r.length} farmaci su ${farmaci.length}`;
    elenco.replaceChildren(...(r.length ? r.slice(0, stato.n).map(scheda) : [h('div', { class: 'vuoto' }, 'Nessun farmaco corrisponde ai filtri.')]));
    altri.hidden = r.length <= stato.n;
  }
  app.replaceChildren(
    h('h1', {}, 'Farmaci con potenzialità riposizionanti'),
    h('div', { class: 'barra' }, h('div', { class: 'riga' }, cerca, bers, ord, azzera), filtri),
    h('datalist', { id: 'lista-bersagli' }, tuttiBersagli.map(b => h('option', { value: b }))),
    conta, elenco, h('p', {}, altri));
  ridisegna();
}

function scheda(f) {
  const si = EVIDENZE.filter(([k]) => f[k] === 'Yes');
  return h('article', { class: 'scheda' },
    h('h3', {}, h('a', { href: '#/farmaco/' + encodeURIComponent(f.id) }, f.farmaco)),
    f.sinonimi && h('p', { class: 'tenue' }, 'Anche: ' + f.sinonimi),
    h('p', {}, f.indicazioni || 'Indicazione non riportata'),
    h('div', { class: 'pillole' }, si.length ? si.map(([, et]) => h('span', { class: 'pillola' }, et)) : h('span', { class: 'pillola no' }, 'Nessuna evidenza segnata nel PDF'),
      f.bersagli.length ? h('span', { class: 'pillola no' }, f.bersagli.length + (f.bersagli.length === 1 ? ' bersaglio' : ' bersagli')) : h('span', { class: 'pillola avviso' }, 'Bersagli non riportati')));
}

/* ---------- scheda farmaco ---------- */
function vistaFarmaco(id) {
  const f = indice.get(id);
  if (!f) return app.replaceChildren(h('a', { class: 'indietro', href: '#/farmaci' }, '← Elenco'), h('div', { class: 'vuoto' }, 'Farmaco non trovato.'));
  const dei = match.filter(m => (m.farmaci || []).some(x => x.farmaco_id === f.id));
  app.replaceChildren(
    h('a', { class: 'indietro', href: '#/farmaci' }, '← Elenco'),
    h('h1', {}, f.farmaco),
    f.sinonimi && h('p', { class: 'tenue' }, 'Anche: ' + f.sinonimi),
    h('div', { class: 'collegamenti' },
      link('DrugBank', f.link.drugbank, 'bottone secondario'), link('PubChem', f.link.pubchem, 'bottone secondario'),
      link('PubMed (farmaco + cancer)', f.link.pubmed, 'bottone secondario'),
      !f.link.drugbank && h('span', { class: 'pillola avviso' }, 'DrugBank: «' + (f.drugbank || 'vuoto') + '» nel PDF'),
      !f.link.pubchem && h('span', { class: 'pillola avviso' }, 'PubChem: «' + (f.pubchem || 'vuoto') + '» nel PDF')),
    h('table', { class: 'tabella' }, h('tbody', {},
      h('tr', {}, h('th', {}, 'Indicazione principale (testo originale)'), h('td', {}, f.indicazioni || '—')),
      ETICHETTE.map(([k, et]) => h('tr', {}, h('th', {}, et), h('td', {}, val(f[k])))),
      h('tr', {}, h('th', {}, 'Ultimo aggiornamento nel PDF'), h('td', {}, f.data || '—')))),
    h('h2', {}, `Bersagli molecolari (${f.bersagli.length})`),
    f.bersagli.length
      ? h('div', { class: 'bersagli' }, f.bersagli.map(b => h('a', { href: '#/farmaci?b=' + encodeURIComponent(b), title: 'Altri farmaci con questo bersaglio' }, b)))
      : h('div', { class: 'riquadro avviso' }, 'Il PDF non riporta bersagli per questo farmaco. Non sono stati aggiunti da altre fonti.'),
    h('h2', {}, 'Match con patologie'),
    dei.length ? h('ul', {}, dei.map(m => h('li', {}, h('a', { href: '#/match/' + encodeURIComponent(m.id) }, m.patologia))))
      : h('p', { class: 'tenue' }, 'Nessun match ancora creato con questo farmaco.'),
    h('p', { class: 'tenue' }, `Fonte: Tabella Farmaci – Drug Repurposing, pagina ${f.pagina_pdf}. La sigla WHO è riportata come nel PDF.`));
}

/* ---------- patologie e match ---------- */
function testoRichiesta(p) {
  return `Crea il match per la patologia: «${p}».\n` +
    'Usa la lista farmaci di Riposizionamento- (bersagli e indicazioni), le altre piattaforme in sola lettura ' +
    '(OncoPlatform, research-platform, GalenicPlatform, Manuale di Micologia, Revisioni-scientifiche) per studi, meccanismi, ' +
    'integratori e funghi, e ricerche web approfondite. Collega i meccanismi dei farmaci a quelli della patologia. ' +
    'Ogni risultato con i link alle pagine revisionate. Non inventare niente e chiedimi prima di ogni decisione o omissione.';
}
function vistaPatologie() {
  const campo = h('input', { type: 'text', placeholder: 'Scrivi la patologia (es. carcinoma mammario con metastasi ossee)', 'aria-label': 'Patologia' });
  const area = h('textarea', { readonly: true, 'aria-label': 'Richiesta da incollare nella sessione' });
  const blocco = h('div', { class: 'riquadro', hidden: true },
    h('p', {}, 'Incolla questo testo nella sessione con Claude: il match lo creo lì, con le fonti, e poi compare qui sotto.'), area);
  const copia = h('button', { class: 'secondario', type: 'button', on: { click: async () => {
    area.select(); try { await navigator.clipboard.writeText(area.value); copia.textContent = 'Copiato'; } catch { document.execCommand('copy'); }
    setTimeout(() => copia.textContent = 'Copia', 1500); } } }, 'Copia');
  blocco.append(copia);
  const lista = h('div', {});
  const aggiorna = () => {
    const q = norm(campo.value).trim();
    const r = match.filter(m => !q || norm(m.patologia).includes(q));
    lista.replaceChildren(...(r.length ? r.map(m => h('article', { class: 'scheda', style: 'margin-bottom:.6rem' },
      h('h3', {}, h('a', { href: '#/match/' + encodeURIComponent(m.id) }, m.patologia)),
      h('p', { class: 'tenue' }, `${(m.farmaci || []).length} farmaci · creato il ${m.data || '—'}`)))
      : [h('div', { class: 'vuoto' }, match.length ? 'Nessun match per questa patologia: prepara la richiesta qui sopra.' : 'Nessun match ancora creato.')]));
  };
  campo.addEventListener('input', aggiorna);
  const prepara = h('button', { type: 'button', on: { click: () => {
    const p = campo.value.trim(); if (!p) return campo.focus();
    area.value = testoRichiesta(p); blocco.hidden = false; area.focus(); } } }, 'Prepara la richiesta');
  app.replaceChildren(
    h('h1', {}, 'Patologie e match'), scaricaPdf('tutte-le-ricerche.pdf', 'Scarica tutte le ricerche in PDF (match e Piano)'),
    h('p', { class: 'tenue' }, 'Scrivi una patologia: preparo la richiesta da incollare nella sessione. I match creati restano salvati qui, con le fonti.'),
    h('div', { class: 'barra' }, h('div', { class: 'riga' }, campo, prepara)),
    blocco, h('h2', {}, 'Match creati'), lista);
  aggiorna();
}

function schedaFarmaco(x, indice) { const fn = x => { const f = indice.get(x.farmaco_id); return h('div', { class: 'riquadro' },
      h('h3', {}, f ? h('a', { href: '#/farmaco/' + encodeURIComponent(f.id) }, f.farmaco) : h('span', { class: 'pillola avviso' }, 'Farmaco non presente nella lista: ' + x.farmaco_id)),
      h('p', { class: 'tenue' }, `Gruppo ${x.gruppo || '—'}${x.stato ? ': ' + x.stato : ''}`),
      (x.bersagli_in_comune || []).length > 0 && h('div', { class: 'bersagli' }, x.bersagli_in_comune.map(b => h('span', { class: 'pillola' }, b))),
      h('p', {}, x.motivo), x.evidenza && h('p', { class: 'tenue' }, 'Evidenza: ' + x.evidenza), fonti(x.fonti), pagineDi(x.pagine_revisionate)); }; return fn(x); }
function vistaMatch(id) {
  const m = match.find(x => x.id === id);
  if (!m) return app.replaceChildren(h('a', { class: 'indietro', href: '#/patologie' }, '← Patologie'), h('div', { class: 'vuoto' }, 'Match non trovato.'));
  app.replaceChildren(
    h('a', { class: 'indietro', href: '#/patologie' }, '← Patologie'),
    h('h1', {}, m.patologia), h('p', { class: 'tenue' }, `Creato il ${m.data || '—'}`), scaricaPdf('match-' + m.id + '.pdf', 'Scarica i risultati in PDF'),
    h('p', { class: 'tenue' }, 'Ipotesi di ricerca da verificare, non indicazioni di cura. Rischi e controindicazioni non sono trattati qui.'),
    m.sintesi && h('div', { class: 'riquadro' }, m.sintesi),
    h('h2', {}, 'Meccanismi della patologia'),
    ...(m.meccanismi_patologia || []).map(x => h('div', { class: 'riquadro' }, h('p', {}, x.testo), fonti(x.fonti), pagineDi(x.pagine_revisionate))),
    ...((m.farmaci || []).some(x => x.gruppo === 'A') ? [h('h2', {}, 'Già standard o già in indicazione (non è riposizionamento)')] : []),
    ...(m.farmaci || []).filter(x => x.gruppo === 'A').map(x => schedaFarmaco(x, indice)),
    h('h2', {}, 'Farmaci abbinati (gruppi B e C)'),
    ...(m.farmaci || []).filter(x => x.gruppo !== 'A').map(x => schedaFarmaco(x, indice)),
    (m.non_collegati || []).length ? h('div', {}, h('h2', {}, m.non_collegati_titolo || 'Cercati o considerati, senza collegamento documentato'),
      m.non_collegati_nota && h('p', { class: 'tenue' }, m.non_collegati_nota),
      ...m.non_collegati.map(x => { const f = indice.get(x.farmaco_id); return h('div', { class: 'riquadro' },
        h('h3', {}, f ? h('a', { href: '#/farmaco/' + encodeURIComponent(f.id) }, f.farmaco) : x.farmaco_id), h('p', {}, x.motivo), x.fonti && fonti(x.fonti)); })) : null,
    (m.fuori_lista || []).length ? h('div', {}, h('h2', {}, 'Fuori dalla lista del PDF'),
      ...m.fuori_lista.map(x => h('div', { class: 'riquadro' }, h('h3', {}, x.nome), h('p', {}, x.motivo), fonti(x.fonti)))) : null,
    (m.naturali || []).length ? h('div', {}, h('h2', {}, 'Prodotti naturali e integratori (sezione separata)'),
      m.naturali_nota && h('p', { class: 'tenue' }, m.naturali_nota),
      ...m.naturali.map(x => h('div', { class: 'riquadro' }, h('h3', {}, x.nome), x.livello_galenic && h('p', { class: 'tenue' }, 'Livello nella piattaforma Galenic: ' + x.livello_galenic), fonti(x.fonti)))) : null,
    ((m.funghi || []).length || m.funghi_nota) ? h('div', {}, h('h2', {}, 'Funghi (Manuale di Micologia)'),
      m.funghi_nota && h('p', { class: 'tenue' }, m.funghi_nota),
      ...(m.funghi || []).map(x => h('div', { class: 'riquadro' }, h('h3', {}, x.nome), fonti(x.fonti), x.pagina ? pagineDi([x.pagina]) : null))) : null,
    (m.limiti || []).length ? h('div', { class: 'riquadro avviso' }, h('strong', {}, 'Limiti e cose non verificate'), h('ul', {}, m.limiti.map(l => h('li', {}, l)))) : null,
    h('p', { class: 'tenue' }, 'Sono ipotesi di ricerca da verificare, non indicazioni di cura.'));
}

/* ---------- piano ---------- */
// «verificato»: il farmaco ha almeno una fonte riletta (verificata: true) in un match. Non vuol dire che funzioni.
function verificaFarmaco(id) {
  const trovati = [];
  for (const m of match) {
    const voci = [...(m.farmaci || []), ...(m.non_collegati || [])].filter(x => x.farmaco_id === id && (x.fonti || []).some(s => s.verificata === true));
    if (voci.length) trovati.push({ m, gruppo: (m.farmaci || []).find(x => x.farmaco_id === id)?.gruppo });
  }
  return trovati;
}
function vistaPiano() {
  if (!piano) return app.replaceChildren(h('div', { class: 'vuoto' }, 'Piano non disponibile.'));
  const farmaciDel = mec => {
    const b = new Set(mec.bersagli_pdf || []);
    const dalPdf = farmaci.filter(f => f.bersagli.some(x => b.has(x))).map(f => ({ f, comuni: f.bersagli.filter(x => b.has(x)), citato: (mec.citati || []).includes(f.id) }));
    const ids = new Set(dalPdf.map(x => x.f.id));
    const soloCitati = (mec.citati || []).filter(id => !ids.has(id) && indice.has(id)).map(id => ({ f: indice.get(id), comuni: [], citato: true }));
    return [...dalPdf, ...soloCitati].map(x => ({ ...x, ver: verificaFarmaco(x.f.id) }))
      .sort((a, b) => (b.ver.length > 0) - (a.ver.length > 0) || (b.citato - a.citato) || a.f.farmaco.localeCompare(b.f.farmaco));
  };
  const riga = x => h('li', {},
    h('a', { href: '#/farmaco/' + encodeURIComponent(x.f.id) }, x.f.farmaco), ' ',
    h('span', { class: 'pillola ' + (x.ver.length ? '' : 'avviso') }, x.ver.length ? 'verificato' : 'non verificato'),
    x.citato && h('span', { class: 'pillola' }, 'citato da Gemini'),
    x.comuni.length > 0 && h('span', { class: 'tenue' }, ' bersagli in comune: ' + x.comuni.join(', ')),
    x.ver.map(v => h('div', { class: 'tenue' }, 'Fonti rilette nel match: ', h('a', { href: '#/match/' + encodeURIComponent(v.m.id) }, v.m.patologia), v.gruppo ? ` (gruppo ${v.gruppo})` : '')));
  app.replaceChildren(
    h('h1', {}, 'Piano'), h('p', { class: 'tenue' }, `${piano.codice} · ${piano.titolo}`), scaricaPdf('piano.pdf', 'Scarica il Piano in PDF'),
    h('div', { class: 'riquadro avviso' }, piano.avviso),
    h('div', { class: 'riquadro' }, h('strong', {}, 'Da dove viene'), h('p', {}, piano.origine), h('strong', {}, 'Come leggere «verificato»'), h('p', {}, piano.legenda)),
    ...piano.moduli.map(mod => h('div', { class: 'riquadro' },
      h('h2', {}, `${mod.id} · ${mod.nome}`), h('p', { class: 'tenue' }, 'Analogia planetaria: ' + mod.analogia),
      mod.nota && h('p', {}, mod.nota),
      ...mod.meccanismi.map(mec => { const l = farmaciDel(mec);
        return h('details', {}, h('summary', {}, (mec.bersagli_pdf || []).length || l.length ? `${mec.testo} (${l.length} farmaci del PDF, ${l.filter(x => x.ver.length).length} verificati)` : `${mec.testo} (nessun farmaco del PDF abbinato)`),
          mec.nota && h('p', {}, mec.nota),
          (mec.bersagli_pdf || []).length > 0 && h('p', { class: 'tenue' }, 'Bersagli cercati nel PDF: ' + mec.bersagli_pdf.join(', ')),
          l.length ? h('ul', {}, l.map(riga)) : h('p', { class: 'tenue' }, 'Nessun farmaco del PDF abbinato.')); }),
      mod.criterio_ordine && h('div', { class: 'riquadro' }, h('strong', {}, 'Come sono ordinati i temi'), h('p', {}, mod.criterio_ordine),
        h('ul', {}, Object.entries(mod.livelli_prova || {}).map(([k, v]) => h('li', {}, `Livello ${k}: ${v}`)))),
      ...(mod.temi || []).map((t, i) => h('details', {}, h('summary', {}, `${i + 1}. ${t.nome} · prova più forte: livello ${t.prova_piu_forte}${t.indiretta_soltanto ? ' (solo prove indirette, non su pazienti con cancro)' : ''} · ${t.fonti.length} fonti`), fonti(t.fonti))),
      (mod.lacune || []).length ? h('details', {}, h('summary', {}, `Cosa non abbiamo trovato (${mod.lacune.length})`), h('ul', {}, mod.lacune.map(l => h('li', {}, l)))) : null,
      h('p', {}, h('strong', {}, 'Leve dell\u2019ospite: '), mod.leve_ospite.join(', ')))),
    (piano.avvertenze || []).length ? h('div', { class: 'riquadro avviso' }, h('h2', {}, 'Avvertenze sulle fonti della conversazione'), ...piano.avvertenze.map(a => h('div', {}, h('p', {}, a.testo), fonti(a.fonti)))) : null,
    (piano.trial || []).length ? h('div', {}, h('h2', {}, 'Studi clinici citati (riletti sul registro)'),
      h('p', { class: 'tenue' }, 'Dati presi da ClinicalTrials.gov. Il registro dice che lo studio esiste e che cosa prevede: non dice se il farmaco funziona.'),
      ...piano.trial.map(t => { const f = indice.get(t.farmaco_id); return h('div', { class: 'riquadro' },
        h('h3', {}, t.titolo_registro), f && h('p', {}, 'Farmaco: ', h('a', { href: '#/farmaco/' + encodeURIComponent(f.id) }, f.farmaco)),
        h('p', { class: 'tenue' }, `Fase ${t.fase} · ${t.stato} · aggiornato il ${t.ultimo_aggiornamento} · promotore: ${t.sponsor}`),
        h('p', {}, 'Condizioni: ' + t.condizioni.join('; ')), h('p', {}, 'Esito primario: ' + t.esiti_primari.join(' | ')),
        t.confronto_con_gemini && h('p', { class: 'tenue' }, 'Rispetto alla conversazione: ' + t.confronto_con_gemini), fonti(t.fonti)); })) : null,
    piano.modello_didattico ? h('div', { class: 'riquadro' }, h('h2', {}, piano.modello_didattico.titolo),
      h('div', { class: 'riquadro avviso' }, piano.modello_didattico.avviso), h('p', { class: 'tenue' }, piano.modello_didattico.origine),
      h('details', {}, h('summary', {}, 'Comparti, equazioni e codice (solo didattico)'),
        h('ul', {}, piano.modello_didattico.comparti.map(c => h('li', {}, `${c.simbolo} · ${c.nome} (${c.unita}): ${c.ruolo}`))),
        h('p', { class: 'tenue' }, 'Equazioni (testo LaTeX):'), h('pre', {}, piano.modello_didattico.equazioni_latex.join('\n\n')),
        h('p', { class: 'tenue' }, 'Codice Python:'), h('pre', {}, piano.modello_didattico.codice_python))) : null,
    h('p', { class: 'tenue' }, 'Sono ipotesi di ricerca da verificare, non indicazioni di cura.'));
}

/* ---------- informazioni ---------- */
function vistaInfo(meta) {
  app.replaceChildren(
    h('h1', {}, 'Informazioni'),
    h('div', { class: 'riquadro' }, h('p', {}, `Elenco di ${farmaci.length} farmaci importato dalla «Tabella Farmaci – Drug Repurposing» (PDF, 13 pagine). Nulla è stato aggiunto né tradotto: nomi e indicazioni sono nel testo originale. Le uniche correzioni sono elencate in fondo.`),
      h('p', {}, 'I link PubMed della tabella cercano «farmaco AND cancer»: l\u2019elenco è orientato all\u2019oncologia.')),
    h('h2', {}, 'Come leggere le colonne'),
    h('p', {}, 'Le intestazioni del PDF sono abbreviazioni e le ho sciolte così (da confermare): Off-Pat. = fuori brevetto; Vitro = in vitro; Vivo = in vivo; Cases = casi clinici; Obs. = studi osservazionali; Trials = sperimentazioni cliniche; Human = studi sull\u2019uomo. Il PDF parla di «stato WHO/brevetto» senza dire a quale elenco WHO si riferisca. «Più evidenze» somma le colonne in vitro, in vivo, casi clinici, osservazionali e sperimentazioni; «Studi sull\u2019uomo» non è sommato perché potrebbe riassumere le altre.'),
    meta.correzioni.length ? h('div', { class: 'riquadro' }, h('strong', {}, 'Correzioni all\u2019importazione (a capo che spezzavano una parola)'), h('ul', {}, meta.correzioni.map(c => h('li', {}, c)))) : null,
    meta.avvisi.length ? h('div', { class: 'riquadro avviso' }, h('strong', {}, 'Avvisi sui dati'), h('ul', {}, meta.avvisi.map(c => h('li', {}, c)))) : null);
}

/* ---------- instradamento ---------- */
let meta = { correzioni: [], avvisi: [] };
function vista() {
  const hash = location.hash || '#/farmaci';
  const [percorso] = hash.split('?');
  const [, sez, arg] = percorso.split('/');
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('attiva',
    a.dataset.sez === (sez === 'farmaco' ? 'farmaci' : sez === 'match' ? 'patologie' : sez)));
  const dec = x => { try { return decodeURIComponent(x || ''); } catch { return ''; } };
  if (sez === 'farmaco') vistaFarmaco(dec(arg));
  else if (sez === 'patologie') vistaPatologie();
  else if (sez === 'match') vistaMatch(dec(arg));
  else if (sez === 'piano') vistaPiano();
  else if (sez === 'info') vistaInfo(meta);
  else { if (sez === 'farmaci') leggiQuery(hash); vistaElenco(); }
  window.scrollTo(0, 0);
}

async function avvia() {
  try {
    const [rf, rm, rp] = await Promise.all([fetch('dati/farmaci.json'), fetch('dati/match.json').catch(() => null), fetch('dati/piano.json').catch(() => null)]);
    if (!rf.ok) throw new Error('farmaci.json: ' + rf.status);
    const d = await rf.json();
    farmaci = d.farmaci; meta = { correzioni: d.correzioni || [], avvisi: d.avvisi || [] };
    match = rm && rm.ok ? (await rm.json()).match || [] : [];
    piano = rp && rp.ok ? await rp.json() : null;
  } catch (e) {
    app.replaceChildren(h('div', { class: 'riquadro avviso' }, 'Non riesco a caricare i dati. Se hai aperto il file direttamente, avvia un piccolo server locale (python3 -m http.server).'));
    return;
  }
  for (const f of farmaci) {
    f._testo = norm([f.farmaco, f.sinonimi, f.indicazioni, f.bersagli.join(' ')].join(' '));
    indice.set(f.id, f);
  }
  tuttiBersagli = [...new Set(farmaci.flatMap(f => f.bersagli))].sort();
  addEventListener('hashchange', vista);
  vista();
}
avvia();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
