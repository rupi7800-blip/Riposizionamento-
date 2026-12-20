# Regole di consumo e ruoli

- Sonnet gestisce la sessione principale: scrive codice e corregge bug.
- Ricerche nel repository, grep e test vanno ai sotto-agenti Haiku 5.5 (`search`, `grep`, `audit`),
  anche in parallelo, per mantenere il contesto principale snello.
- `audit` lavora in worktree isolato, così non tocca il branch di lavoro.
- Opus (`advisor`) è in stand-by: lo si invoca solo per decisioni chiave e per la firma finale dei diff.
  Non sprecare il suo contesto su lavoro di routine.
- Scelte rapide e deterministiche (scelta tool, percorso, retry) le decide direttamente Sonnet, senza sotto-agenti.
- Compattazione automatica a 400k token (equivale a `/autocompact 400k`): è impostata in
  `.claude/settings.json` con `autoCompactWindow`. Vale solo in Claude Code.

# Licenza d'uso privato (obbligatoria)

- Tutti i progetti di Roberto (utente GitHub rupi7800-blip) sono coperti dalla licenza `LICENSE` di questo repository
  (IstruzioniClaude è la copia originale): solo uso privato; si può copiare, modificare e migliorare solo per uso
  personale; vietato condividere o commercializzare senza autorizzazione scritta di Roberto; l'autore va sempre citato
  con il nome utente GitHub «rupi7800-blip» (mai con nome e cognome).
- Ogni nuovo progetto deve avere `LICENSE` nella radice, copiato da IstruzioniClaude **senza modificarlo**.
  Se il progetto è derivato da codice di terzi, non sovrascrivere la loro licenza: fermarsi e chiedere a Roberto.
- Appena la licenza è inserita, confermare a Roberto in una riga: «Licenza ricevuta e inserita in <progetto>».
- Non modificare, sostituire né togliere `LICENSE` senza richiesta esplicita di Roberto.

# Riposizionamento dei farmaci: regole del progetto

Piattaforma web statica, leggera e veloce. Specifica data da Roberto il 2026-12-20.
Roberto non è un programmatore professionista: spiega le scelte in italiano semplice.

- Repository di lavoro: questo. Gli altri (OncoPlatform, research-platform, GalenicPlatform, Manuale di Micologia,
  Revisioni-scientifiche, OncoRadar, Drogheria, Setaccio-, science-audit) sono **solo lettura**: servono a estrarre dati.
- Lista farmaci: `dati/farmaci.json`, importata dal PDF «Tabella Farmaci – Drug Repurposing» con `scripts/importa_pdf.py`.
  È la base per scegliere i farmaci in base ai meccanismi d'azione (bersagli).
- Studi, supplementazione, funghi e integratori, e meccanismi di malattie e molecole si cercano nelle altre piattaforme.
- Match: solo su richiesta di Roberto, in sessione («Patologia e match»). Si incrociano PDF, piattaforme e ricerche web
  approfondite. Si salvano in `dati/match.json` (schema in `dati/SCHEMA-MATCH.md`). Ogni risultato ha i link alle pagine revisionate.
- **Non inventare niente.** Niente identificativi (PMID, DOI, NCT) o citazioni a memoria: ogni riferimento va riletto alla fonte.
  Ciò che non si verifica resta «non verificata» e lo si dichiara.
- **Non omettere** nulla che sembri non vero senza chiedere a Roberto. **Non prendere decisioni** senza chiedere a Roberto.
- Le segnalazioni sono ipotesi di ricerca da verificare, mai indicazioni di cura.
- Ogni cosa in italiano, con parole italiane dove possibile.
- Prima di concludere: `node tests/test-dati.js` e `node tests/e2e.js <porta>` (con `python3 -m http.server <porta>` attivo) senza errori.
- File da tenere aggiornati: `STATO.md` (cosa è fatto e cosa manca) e `DECISIONI.md` (ogni scelta, con motivo e data).
