# Riposizionamento dei farmaci

Sito statico (HTML, CSS e JavaScript, nessuna libreria) per consultare 366 farmaci con potenzialità riposizionanti e,
su richiesta, collegarli alle patologie tramite i meccanismi.

- **Farmaci**: ricerca per nome, sinonimo, indicazione o bersaglio; filtri sulle evidenze; scheda con link a DrugBank, PubChem, PubMed.
- **Patologie e match**: scrivi la patologia, copi la richiesta e la incolli nella sessione di Claude; il match creato resta salvato e consultabile.
- **Informazioni**: fonte, significato delle etichette, correzioni e avvisi sui dati.

## Provarlo in locale
```
python3 -m http.server 8000     # poi apri http://localhost:8000
node tests/test-dati.js         # controlli sui dati
node tests/e2e.js 8000          # prova nel browser (richiede Playwright)
```

## Dati
`dati/farmaci.json` si rigenera con `python3 -I scripts/importa_pdf.py <PDF> dati/farmaci.json` (serve `pdfplumber`).
Il PDF non è nel repository.

Uso privato: vedi `LICENSE`. Autore: rupi7800-blip.
