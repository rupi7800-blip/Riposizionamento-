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

## 2026-12-20 (primo match: carcinoma mammario con metastasi ossee)
- Scelte di Roberto: candidati A (bisfosfonati), B (collegamento documentato) e C (solo bersaglio in comune), tutti; prodotti naturali e funghi in sezione separata; referti di Revisioni con indirizzo «da definire»; farmaci senza referto tenuti e dichiarati nei limiti.
- Un farmaco entra nel match solo se esiste almeno una fonte riletta. `bersagli_in_comune` contiene solo simboli presenti nel PDF e collegati da una fonte letta; dove manca (melatonina, omega-3, metformina, vitamina D, clodronato) è vuoto e il motivo lo dice.
- I bisfosfonati sono indicati come «già standard, non riposizionamento». Il denosumab non è nel PDF: sta in «Fuori dalla lista».
- Fonti non corrispondenti dopo rilettura (es. PMID 36658425, 37473966, 37308430, 26067033) non sono usate come prova; sono citate nei limiti. Le piattaforme collegate non sono state toccate.
- Fonti parziali restano visibili con l'etichetta «verificata solo in parte» e la nota del controllo.
- Link alle pagine revisionate: i repository GitHub delle piattaforme (per OncoPlatform il file su `main`, verificato); l'indirizzo pubblico dei siti non è scritto nei repository e non è stato inventato.
- Il campo `referto` è calcolato da `scripts/referti.py` (stato dall'indice di Revisioni scientifiche); da rieseguire se cambiano match o indice.

## 2026-12-20 (revisione del primo match)
- Seconda rilettura indipendente su PubMed (abstract) di tutte le frasi del match: corrette le note con affermazioni più forti dell'abstract, la fonte sulla vitamina D che riguardava il prostata, il clodronato (agisce il metabolita), il blocco VEGF come «impedisce l'aumento», lo studio colorettale del propranololo con etodolac, il dato non osseo di Stress/propranololo.
- Phellinus igniarius tolto dai funghi: l'unica fonte riguardava Pholiota adiposa (specie diversa). Oligopin tolto: la fonte riguarda Pycnogenol.
- Etichette: ibandronato «standard per la classe, una sola prova randomizzata»; fostamatinib con avvertenza sull'elenco di bersagli (quasi tutto il chinoma, anche voci non umane); metformina, vitamina D e omega-3 nel gruppo B ma dichiarati negativi, deboli o osservazionali.
- Le frasi specifiche del match (note su naturali e funghi) stanno nei dati (`naturali_nota`, `funghi_nota`), non nel codice dell'app.
- Il service worker risponde con errore di rete pulito se la risorsa non è in cache; `referti.py` ignora record senza stato o indirizzo.
- Il test dei dati richiede una nota per ogni fonte parziale; il test nel browser prova ora anche non collegati, fuori lista, naturali, funghi e referto.
- Non ancora trattati: rischi e controindicazioni (domanda aperta a Roberto).

## 2026-12-20 (sezione «Piano»)
- Nuova sezione «Piano» (`dati/piano.json`, formato `piano-v1`): i quattro pilastri M1–M4 del file JSON di Roberto, che viene da una conversazione con Gemini. Dichiarato nel sito: non verificato su fonti.
- I farmaci sono abbinati dal PDF per sovrapposizione di bersagli (simboli scelti per ogni meccanismo, scritti in `piano.json`); più quelli citati da Gemini. Dove il PDF non ha un bersaglio adatto (evasione immunitaria, selezione clonale, M4) non è stato aggiunto nulla.
- «Verificato» = il farmaco ha almeno una fonte riletta in un match (calcolato dall'app); «non verificato» altrimenti. Non vuol dire che il farmaco funzioni.
- Esclusi, su scelta di Roberto («procedi con le tue proposte»): i trial NCT della conversazione (da rileggere su ClinicalTrials.gov), il modello matematico e il codice Python. M4 senza farmaci né contenuti: da scrivere con Roberto.

## 2026-12-20 (Piano: trial, modello didattico, pilastro M4)
- Scelte di Roberto: controllare e aggiungere i trial; aggiungere il modello matematico dichiarandolo; aggiungere M4 con integrazione, alimentazione, stile di vita, sonno, aria aperta, grounding, esercizio fisico.
- Trial: riletti su ClinicalTrials.gov (host consentito da Roberto) gli otto codici; esistono tutti. Nella pagina, per ciascuno, che cosa differisce da ciò che diceva Gemini. Dosi di mebendazolo: per NCT01729260 «fino a 200 mg/kg/die» NON è confermata (registro: compresse da 500 mg tre volte al giorno); per NCT01837862 la scala 50–100–200 mg/kg/die è quella del registro. Studio ritirato (PMID 42203321) tenuto come avvertenza, non come prova. Studio AML anziani: non trovato, fuori.
- Modello a comparti e codice Python: nel sito come «solo didattico», copiati senza modifiche.
- M4: 32 temi, 156 fonti cercate su PubMed da sotto-agenti Haiku e rilette una seconda volta da altri tre. Le fonti con dettagli non confermati dall'abstract sono «verificata solo in parte» con la nota di rilettura. Escluse: un editoriale senza abstract (39801944) e una scoping review incoerente (39717397). Dove le prove mancano (grounding in pazienti, miochine in pazienti, forest bathing in pazienti…) lo dice la sezione «Cosa non abbiamo trovato».
- Non sono state lette le note di correzione di alcune pubblicazioni (segnalate nel record PubMed): i verdetti su quelle fonti sono provvisori.

## 2026-12-20 (M4 riordinato per forza delle prove)
- Scelta di Roberto: M4 ordinato per forza delle prove. Ogni fonte ha un livello da 1 a 6 assegnato da una REGOLA AUTOMATICA sul tipo di studio scritto nella fonte (1 linee guida e revisioni/metanalisi di RCT; 2 singolo RCT; 3 revisioni/metanalisi di studi osservazionali e consensus; 4 studi osservazionali; 5 revisioni narrative, scoping review, commenti, case report; 6 animali o in vitro). Non è GRADE e non misura la qualità né l'esito: la regola può sbagliare e va controllata.
- Le fonti che non riguardano pazienti con cancro sono segnate «prova indiretta» e vengono dopo le dirette. I temi con sole prove indirette vanno in fondo (grounding, sedentarietà nella popolazione generale, lavoro a turni, luce notturna, rischi dei probiotici in pazienti gravi).
- Ordine dei temi: prova più forte tra le fonti dirette, poi numero di fonti di livello 1–2, poi numero di fonti dirette.

## 2026-12-20 (controllo a campione dei livelli di prova)
- Controllo su 30 fonti a caso (seme 20261220) da un agente indipendente: livello coincidente in 26 su 30, prova diretta/indiretta in 28 su 30 (l'agente aveva visto i valori assegnati prima di decidere: il controllo è meno indipendente di quanto voluto).
- Corretti: 28501804 (livello 1: metanalisi di RCT a confronti indiretti), 31270761 (livello 5: revisione narrativa), 31626056 (livello 3: consensus di esperti, regola ora estesa a «tavola rotonda»), 37311455 e ogni studio su animali (sempre «prova indiretta»), 38467003 (prova indiretta: donne senza cancro).
- Disaccordo tenuto: 38467003 resta livello 4 (analisi post hoc di follow-up di un RCT, di natura osservazionale); l'agente proponeva livello 2.
- Il resto delle 156 fonti non è stato ricontrollato: la regola può sbagliare altrove.

## 2026-12-21 (match «Osteoporosi»: scelte di Roberto e mie)
- Scelte di Roberto (domande in sessione): i 9 farmaci già indicati per l'osso stanno in un gruppo a parte (nel dato è il gruppo A con stato «già in indicazione: non è un riposizionamento»); gruppi A/B/C come nel primo match; farmaci non nel PDF (denosumab, romosozumab, teriparatide, ranelato di stronzio) in «fuori lista»; naturali e funghi in sezioni separate; farmaci con segnale di DANNO tenuti dentro i gruppi con etichetta nello stato (pioglitazone, rosiglitazone, megestrolo, ketoconazolo, mometasone); studio ritrattato sulla nitroglicerina (PMID 21343579) citato solo come avviso e segnato parziale; calcitriolo, paricalcitolo, metazolamide, pentossifillina e losartan in gruppo C con dicitura «nessuno studio osseo solido»; funghi: sezione vuota con dichiarazione, nessuna ricerca fuori dal Manuale.
- Mia scelta, da confermare: i simboli «ossei» usati per la sovrapposizione di bersagli sono FDPS, GGPS1, ATP6V1A, CA2, SRC, CTSK, ESR1, ESR2, VDR, PPARG, HMGCR, PTGS1, PTGS2, ADRB1, ADRB2, AGTR1, MTOR, GSK3B, IL6, TNF, IL1B, NFKB1, TGFB1, IGF1R. La sovrapposizione non indica il verso dell'azione.
- Mia scelta, da confermare: i gruppi B e C sono stati assegnati da me in base alle fonti lette (B = almeno una fonte letta; C = l'elenco di Roberto). Per i farmaci B senza simboli in comune (metformina, litio, ecc.) il collegamento è solo di letteratura.
- Modifica tecnica: un farmaco di gruppo C può avere `senza_fonti: true` (metazolamide: nessuno studio trovato); il test lo accetta solo per il gruppo C. Il sito mostra la sezione funghi anche quando è vuota se c'è la nota.
- Fonti dei naturali con risultato osseo nullo (Cissus quadrangularis, dasatinib+quercetina) tenute come «parziale» con nota «NON conferma la frase della scheda» invece di toglierle. Escluse e dichiarate nei limiti: PMID 32703287 (curcumina, RITRATTATO su PubMed) e PMID 33617972 (RCT sul dolore da artrosi della mano, non osseo).
- Non sono state lette le note di correzione di PMID 19671655 (N Engl J Med 2009;361:1914), 26510847 (correzione PMID 27401092) e di alcune fonti di calcipotriolo (37365344, 42521875).
- Restano non cercati su PubMed 50 farmaci con bersaglio in comune: sono in «non collegati» con la dicitura «non cercato», non come risultato negativo.

## 2026-12-21 (revisione Opus del match «Osteoporosi»)
- Prima risposta: «FIRMA: no» per correzioni di testo. Applicate: numero di studi per farmaco scritto giusto («da 0 a 7»); limite sulla doppia rilettura reso preciso (129 fonti dei farmaci riletti due volte, il resto una volta); titolo e nota della sezione «non collegati» cambiati per dire «NON cercati» (campi `non_collegati_titolo`/`non_collegati_nota`); STATO.md riordinato; cronologia nitroglicerina corretta (RCT 2009 neutro, studio ritrattato 2011); `senza_fonti` e altri campi documentati nello schema; stato di losartan e pentossifillina più preciso; PTGS1 doppio tolto; pillola «RITRATTATO» visibile; gruppo A in sezione a parte nel sito.
- Revisione Opus non riletta su PubMed (non ha accesso): la corrispondenza PMID–titolo si appoggia alle due riletture degli agenti.

## 2026-12-22 (PDF scaricabili dei risultati)
- Richiesta di Roberto: creare e scaricare PDF dei risultati di tutte le ricerche. Scelta mia: PDF veri, creati offline con `scripts/crea_pdf.py` (reportlab, carattere DejaVu) e salvati nel repository in `pdf/`, così si scaricano anche dal telefono e senza librerie nel sito. Un PDF per match, uno per il Piano, uno con tutto.
- Contenuto: le stesse sezioni del sito, con fonti, esito di rilettura, note, referto di Revisioni scientifiche, pagine revisionate e limiti; piè di pagina con avviso «ipotesi di ricerca» e l'autore «rupi7800-blip». Il carattere non ha il corsivo (non installato): non si usa.
- Per non lasciare PDF vecchi: `pdf/indice.json` ha l'impronta dei dati; `tests/test-dati.js` fallisce se i PDF non sono aggiornati. Contro: ogni modifica ai dati obbliga a rieseguire lo script e a committare anche i PDF (circa 1 MB).
- Il PDF di un solo match non è aggiornabile da solo: l'impronta copre tutti i match (basta rieseguire lo script).

## 2026-12-22 (link DrugBank)
- Su via libera di Roberto («Prova per i link di DrugBank») i link passano da `www.drugbank.ca` (dominio non raggiungibile: 502, nessun DNS pubblico) a `go.drugbank.com` con lo stesso codice DBxxxxx. Motivo: `www.drugbank.com` risponde con un reindirizzamento (302) proprio a `go.drugbank.com/drugs/<codice>`, quindi è l'indirizzo attuale del sito.
- Non verificato pagina per pagina: `go.drugbank.com` dà una sfida Cloudflare (403, anti-robot) a ogni richiesta automatica; non è stata aggirata. Il controllo fatto è di formato (codici DBxxxxx ben formati, senza doppioni, coerenti con l'indirizzo originale), più il reindirizzamento. Se un link non apre, il codice del PDF resta nel dato.
- L'indirizzo originale del PDF è conservato in `link.link_pdf_drugbank`; `scripts/importa_pdf.py` ora produce già i nuovi link.
- GitHub Pages: attivato da Roberto; host `rupi7800-blip.github.io` aggiunto alle regole di rete della sessione (approvato) per controllare il sito pubblicato.
