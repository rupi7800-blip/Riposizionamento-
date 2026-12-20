# Stato del progetto

Aggiornato: 2026-12-20

## Fatto
- Regole (CLAUDE.md, .claude/) e licenza copiate da IstruzioniClaude.
- Importazione del PDF: 366 farmaci in `dati/farmaci.json` (uguali ai 366 link PubMed contati nel PDF), 6 correzioni di «a capo».
- Sito statico: elenco con ricerca e filtri, scheda farmaco, sezione «Patologie e match», informazioni, installabile (PWA).
- Test: `tests/test-dati.js` (dati) e `tests/e2e.js` (browser, desktop e telefono).

## Manca
- Nessun match creato: la sezione è pronta, aspetta la prima patologia di Roberto.
- Pubblicazione (GitHub Pages) non ancora decisa.
- Meccanismi dei farmaci: il PDF dà solo i bersagli (simboli di geni). Descrizioni e vie vanno ricercate e verificate per ogni match.
- Indirizzi pubblici delle altre piattaforme non verificati (non scritti nei loro repository): servono per i link alle «pagine revisionate».

## Da chiedere a Roberto
Vedi la fine dell'ultimo riepilogo in sessione.
