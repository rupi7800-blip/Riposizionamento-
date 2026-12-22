# Stato del progetto

Aggiornato: 2026-12-21

## Fatto
- Regole (CLAUDE.md, .claude/) e licenza copiate da IstruzioniClaude.
- Importazione del PDF: 366 farmaci in `dati/farmaci.json` (uguali ai 366 link PubMed contati nel PDF), 6 correzioni di «a capo».
- Sito statico: elenco con ricerca e filtri, scheda farmaco, sezione «Patologie e match», informazioni, installabile (PWA).
- Test: `tests/test-dati.js` (dati) e `tests/e2e.js` (browser, desktop e telefono).

- Primo match: «Carcinoma mammario con metastasi ossee» (`dati/match.json`): 7 meccanismi, 17 farmaci in 3 gruppi (A bisfosfonati già standard, B collegamento documentato, C solo bersaglio in comune), 17 farmaci cercati senza collegamento, denosumab fuori lista, 24 prodotti naturali e 23 funghi in sezioni separate.
- Ogni fonte PMID è stata riletta su PubMed (abstract) in un primo giro da sotto-agenti e, per i punti chiave, da me; una seconda rilettura indipendente è stata fatta sulle frasi scritte nel match. Esito e correzioni: vedi DECISIONI.md.
- `scripts/referti.py` segna per ogni PMID lo stato del referto in «Revisioni scientifiche» (lettura dell'indice, nessuna modifica a quel repository).

- Sezione «Piano»: quattro pilastri da Gemini, farmaci del PDF per bersaglio con etichette verificato / non verificato; 6 trial riletti sul registro; modello didattico dichiarato; M4 con 32 temi e 156 fonti PubMed riletti due volte.

- Secondo match: «Osteoporosi» (`dati/match.json`, id `osteoporosi`, 2026-12-21): 7 meccanismi, 49 farmaci in 3 gruppi (A 9 già indicati nel PDF per l'osso, B 35 collegamento documentato con verso beneficio/danno/neutro/incerto, C 5 senza studi ossei solidi), 50 farmaci con bersaglio in comune ma NON cercati su PubMed (in «non collegati», dichiarato), 4 fuori lista (denosumab, romosozumab, teriparatide, ranelato di stronzio), 18 voci naturali/integratori, funghi: nessuna scheda del Manuale parla di osso (sezione con dichiarazione).
- Fonti dei farmaci (129) rilette due volte su PubMed da agenti diversi; meccanismi, naturali e farmaci già indicati rilette una volta sola da agenti Haiku. Revisione Opus: firma condizionata alle correzioni, applicate (vedi DECISIONI.md).

- PDF scaricabili: `scripts/crea_pdf.py` (reportlab) crea in `pdf/` un file per ogni match, uno per il Piano e uno con tutte le ricerche; il sito ha il pulsante «Scarica» in Patologie, in ogni match e nel Piano. Il test controlla che i PDF esistano e siano aggiornati: dopo ogni nuovo match o modifica ai dati va rieseguito `python3 -I scripts/crea_pdf.py`.

- DrugBank: i 355 link ora puntano a `https://go.drugbank.com/drugs/DBxxxxx` (stesso codice del PDF); l'indirizzo originale `www.drugbank.ca` del PDF resta nel dato (`link_pdf_drugbank`). I 11 «Not found» restano senza link. NON verificato che ogni pagina esista: `go.drugbank.com` risponde con una sfida anti-robot (Cloudflare), non aggirata; `www.drugbank.com` rimanda a `go.drugbank.com` (302).
- GitHub Pages attivo: https://rupi7800-blip.github.io/Riposizionamento-/ (risponde 200 con HTML, PDF e dati).

## Manca
- Piano: i meccanismi della conversazione (M1–M3) non sono verificati su fonti; le note di correzione di alcune fonti di M4 non sono state lette; testi completi non letti (solo abstract).
- Altre patologie: si fanno su richiesta di Roberto.
- Indirizzo pubblico dei referti di Revisioni scientifiche: «da definire» (compare per ogni PMID).
- NCT00869206 e NCT00321464 non riletti su ClinicalTrials.gov: non compaiono tra le fonti.
- Meccanismi dei farmaci: il PDF dà solo i bersagli (simboli di geni). Descrizioni e vie vanno ricercate e verificate per ogni match.
- Indirizzi pubblici delle altre piattaforme non verificati (non scritti nei loro repository): servono per i link alle «pagine revisionate».

## Da chiedere a Roberto
- «Più evidenze»: sommare anche «Studi sull'uomo»? (ora no)
- Abbreviazioni sciolte e significato della colonna «WHO»: confermi?
- Tradurre in italiano i dati del PDF?
- Indirizzo pubblico dei siti delle piattaforme e dei referti; pubblicazione su GitHub Pages.
- Liquiritina o liquiritigenina? (PMID 41500478: titolo e abstract differiscono)
- Oligopin (PMID 33250314): lo studio è su osteopenia con marcatori ossei; la scheda delle piattaforme dice «non osseo».
- Compound Kushen Injection: la fonte riguarda l'iniezione composta, non singoli principi attivi.
- Aggiungere un campo «rischi» (es. osteonecrosi della mandibola e ipocalcemia dei bisfosfonati, rischi dei FANS)? Ora i rischi non sono trattati.
- Segnalare in dettaglio gli errori trovati nelle altre piattaforme (sola lettura, non toccate)?

