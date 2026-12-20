# Decisioni

## 2026-12-20 (scelte di Roberto)
- Ambito: si parte dall'oncologia, con struttura aperta ad altre patologie.
- Match: incrocio dei dati del PDF, delle piattaforme e di ricerche web approfondite fatte in sessione.
- Tecnica: sito statico leggero.
- Primo passo: elenco farmaci consultabile.
- Sezione dove Roberto inserisce la patologia e Claude crea i match, tutto tramite la sessione (nessun server).

## 2026-12-20 (scelte tecniche di Claude, da confermare)
- I dati del PDF restano in inglese e non tradotti (nomi, indicazioni): la traduzione è una decisione di Roberto.
- Etichette tradotte alla lettera dalle intestazioni: Off-Pat. = fuori brevetto; Trials = sperimentazioni cliniche; Human = studi sull'uomo. «WHO» resta com'è (il PDF non lo spiega).
- Link DrugBank/PubChem/PubMed presi tali e quali dal PDF (DrugBank usa il vecchio dominio drugbank.ca). I link PubMed cercano «farmaco AND cancer».
- Importazione: unite 6 parole spezzate da un «a capo» (elenco in `correzioni` di `dati/farmaci.json`). Nessun altro dato modificato.
- «HIV-1 protease» (Nelfinavir) è tenuto come scritto nel PDF, anche se non è un simbolo di gene.
- 40 farmaci senza bersagli nel PDF restano senza: nessun bersaglio aggiunto da altre fonti.
- Il PDF non è nel repository (non è mio da ridistribuire); lo script lo legge da un percorso.
- Nell'elenco la pillola «WHO» non è mostrata (solo nella scheda), perché il suo significato non è definito.

## 2026-12-20 (dopo la revisione di Opus)
- Nel sito «Stato» (WHO, fuori brevetto) e «Evidenze» (in vitro, in vivo, casi clinici, osservazionali, sperimentazioni, studi sull'uomo) sono gruppi separati, come nel PDF.
- «Più evidenze» somma 5 colonne e **non** «Studi sull'uomo» (potrebbe riassumere le altre): da confermare con Roberto.
- Le abbreviazioni del PDF sono «sciolte» da noi (non tradotte alla lettera): lo dice la pagina Informazioni.
- Nei dati «Not found» di DrugBank/PubChem resta come scritto nel PDF; il sito dice «nel PDF».
- Il service worker usa prima la rete e la cache solo senza connessione (niente versioni vecchie del codice o dei match).
- L'importazione si ferma se scarta righe o se i link PubMed contati nel PDF non coincidono con le righe importate.
