# Schema di `dati/match.json` (formato `match-v1`)

I match li crea Claude in sessione, su richiesta di Roberto. Niente va scritto a memoria: ogni fonte è riletta o segnata `verificata: false`.

```json
{
  "formato": "match-v1",
  "match": [{
    "id": "carcinoma-mammario-metastasi-ossee",
    "patologia": "Nome della patologia",
    "data": "AAAA-MM-GG",
    "sintesi": "Facoltativa: che cosa emerge, in poche righe.",
    "meccanismi_patologia": [{
      "testo": "Meccanismo della patologia",
      "fonti": [{"tipo": "PMID", "id": "…", "verificata": true}],
      "pagine_revisionate": [{"piattaforma": "OncoPlatform", "titolo": "…", "url": "https://…"}]
    }],
    "farmaci": [{
      "farmaco_id": "id come in farmaci.json",
      "bersagli_in_comune": ["SIMBOLO"],
      "motivo": "Perché i meccanismi si incontrano",
      "evidenza": "Livello e tipo di prova",
      "fonti": [{"tipo": "PMID", "id": "…", "verificata": true}],
      "pagine_revisionate": [{"piattaforma": "…", "titolo": "…", "url": "https://…"}]
    }],
    "limiti": ["Che cosa non è stato controllato o non è verificabile"]
  }]
}
```
Tipi di fonte con link automatico: `PMID`, `NCT`, `DOI`, `PMCID`; per altro si indica `url` (solo https).
`tests/test-dati.js` controlla che i farmaci esistano, che ogni abbinamento abbia motivo e fonti e che i link siano https.

## Estensioni (primo match)
Per fonte: `titolo`, `anno`, `nota`, `esito` (`confermata` | `parziale`, obbligatorio se `verificata: true`), `referto` (solo PMID, scritto da `scripts/referti.py`: `{stato, slug}` oppure `null`).
Per farmaco: `gruppo` (`A` bisfosfonati/standard, `B` collegamento documentato, `C` solo bersaglio in comune), `stato` (testo).
Sezioni facoltative del match: `non_collegati[{farmaco_id,motivo,fonti?}]`, `fuori_lista[{nome,motivo,fonti}]`, `naturali[{nome,livello_galenic?,fonti}]`, `funghi[{nome,slug?,pagina?,fonti}]`.
