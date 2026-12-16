# ESERCIZIO A1-do-questions — Passaggio di turno: la -S trasloca
LAVORO 001-C4-0052 · CODICE KGQ0DK

Progetto originale di un solo esercizio, non implementato. Italiano adulto, inglese di lavoro; present simple, verbi ordinari. Obiettivo: costruire domande neutre (anche con Where/When/What) e negazioni senza il calco italiano, scegliendo DO/DOES, posizione e verbo base. Non è un esercizio su tutti gli usi di do.

## 1. Tre idee (tre righe ciascuna)

**A — Passaggio di turno: la -S trasloca.**
- Devi chiudere una consegna di turno in inglese: completi messaggi con un cartellino ausiliare, scegli il verbo base e ottieni un riscontro pertinente.
- Nel contrasto She works → Does she work?, l'evidenza visiva si sposta dal verbo al cartellino DOES; nelle negazioni il cartellino porta anche NOT.
- Poi spariscono colori e suggerimenti: costruisci messaggi nuovi; l'errore italiano non può più passare inosservato.

**B — Smista la chat.**
- Una chat di lavoro propone tre messaggi simili; tocchi quello adatto a chiedere o negare.
- Il destinatario risponde e la correzione indica l'ausiliare mancante o di troppo.
- Veloce da giocare, ma riconoscere una frase già intera può mascherare l'incapacità di costruirla.

**C — Monta il messaggio.**
- Hai quattro tessere di parole; toccandole in ordine componi una domanda o una negazione.
- L'app mostra subito il primo punto in cui l'ordine diverge dal modello.
- Allena bene la sequenza, ma richiede più tocchi e senza un segno memorabile rischia di sembrare un riordino generico.

**Scelta A.** Rende tangibile proprio l'ausiliare che l'italiano non usa e, con DOES, evita di marcare due volte la terza persona. Conserva la brevità di B e due tocchi costruttivi di C senza trascinamento. Riferimento: RICERCA_APPRENDIMENTO_RAPIDO.md, regole 1/2/7 (bersaglio e contrasto), 8/11/12 (recupero, previsione e feedback), 15/16 (costruzione e automatizzazione), 9/20 (verifica a distanza e trasferimento); F15, F21–23, F25–26, F32, F36. Il vantaggio specifico della metafora non è stato misurato: ipotesi da collaudare, non risultato scientifico.

## 2. Il gioco per intero

### Situazione e interfaccia

Titolo: «Passaggio di turno». Sei appena arrivato in un ufficio internazionale: devi raccogliere informazioni e dire cosa non sai. Non c'è un rischio reale se sbagli. Il gioco si conclude con una scheda di consegna pronta, non con badge, monete o classifica.

Schermo verticale: in alto una sola intenzione in italiano; al centro parole inglesi note e spazi da completare; in basso 2–3 tasti grandi per la scelta corrente (minimo progettuale 48 × 48 CSS px, preferibilmente larghi quanto la riga, distanziati 8 px). Nessun drag, countdown o tastiera. Scelta per ID, non per posizione; ordine variato deterministicamente per tentativo, stabile durante la schermata. Testo oltre al colore, contrasto leggibile, riduzione movimento, etichette accessibili, focus sul feedback. Pulsante «Pausa» sempre presente. Non è un test di velocità.

Prima di iniziare, il sistema usa il profilo del test iniziale: assegna il gioco se manca il do-support; se manca il lessico delle carte, prepara prima quel lessico. L'utente può toccare «Non conosco una parola»: mostra la glossa scritta (es. need = aver bisogno di), facoltativamente l'audio già registrato; poi si torna all'allenamento. Una prova con glossa aperta non conta come non assistita. Non dedurre un errore grammaticale da lessico ignoto.

### S0 — Apertura (3–5 s)

«Sei al cambio turno. Fai le domande e spiega cosa non sai.»
«In italiano basta l'intonazione: Lavori qui? In inglese, per una domanda neutra con work, serve una parola in più.»
Bottone «Inizia». Non mostrare ancora DO. Nessun audio obbligatorio. S1 parte dalla frase scritta.

### S1–S6 — Sei messaggi da sistemare (6–12 s ciascuno, 1–2 tocchi più Continua)

Convenzione: Ø significa pulsante «Nessuna parola», non un simbolo da imparare. Le opzioni sono riportate nell'ordine editoriale, non nell'ordine di visualizzazione. La prima selezione non è valutata quando ci sono due spazi: dopo il secondo tocco, mostra la frase completa e il riscontro. Ogni schermata offre «Continua» dopo una risposta corretta. Se errata, offre «Riprova» dopo il modello; nessun invio al destinatario prima della correzione. Le frasi sotto sono i testi esatti del mazzo di allenamento.

**S1 · Domanda sì/no a un collega.**
«Chiedi: Lavori qui?» — [ ___ ] you work here?
Tasti: Do / Does / Nessuna parola.
- Do: «Do you work here? · Yes, I do. — Domanda ricevuta.» (Sì, lavoro qui.)
- Does: «Con you usa DO, non DOES. Do you work here?»
- Ø: «You work here? si può sentire come domanda di conferma; qui stai facendo una domanda neutra: Do you work here?»
Dopo la prima risposta (anche corretta): cartellino DO si inserisce davanti a you; sotto «Con I, you, we, they: DO nelle domande con questi verbi». Modello scritto, eventuale altoparlante dopo il testo.

**S2 · Domanda con Where.**
«Chiedi: Dove lavori?» — [ ___ ] you work?
Tasti: Where do / Do where / Where.
- Where do: «Where do you work? · In Rome. — Sede ricevuta.» (A Roma.)
- Do where: «WHERE va davanti a DO: Where do you work?»
- Where: «Where you work? è il calco da evitare: dopo WHERE serve DO. Where do you work?»
Dopo il primo tentativo: «Where → DO → you → work». La freccia è solo un modello, non resta sulla prova.

**S3 · Negazione.**
«Dì al collega: Non capisco.» — I [ ___ ] understand.
Tasti: don't / doesn't / not.
- don't: «I don't understand. · OK, one more time. — Il collega sa che deve ripetere.» (Va bene, ancora una volta.)
- doesn't: «Con I usa DON'T: I don't understand.»
- not: «I not understand? Manca DO: I don't understand.»
Modello: «DO + NOT = DON'T». Non suggerisce che not sia sbagliato in ogni costruzione.

**S4 · Domanda su una collega.**
«Lei lavora qui? Chiedilo al collega, parlando di Sara.»
Prima del tentativo: «She works here. = Lei lavora qui.»
[ ___ ] she [ ___ ] here? Primo spazio: Does / Do / Nessuna parola. Secondo: work / works.
- Does + work: «Does she work here? · Yes, she does. — Informazione ricevuta.» (Sì.)
- Altrimenti applicare F1–F3 (tabella sotto).
Dopo la prima risposta: mostra She work**s** here. → **Does** she work here? Evidenzia l'accordo prima su works, poi su DOES; il verbo perde -s. Movimento breve facoltativo di un segno «3ª persona», non delle lettere: DOES non è scritto DO + S. Testo: «DOES porta già l'accordo di he/she/it: work resta senza -s.»

**S5 · Where con la terza persona.**
«Chiedi: Dove lavora Sara?» — [ ___ ] she [ ___ ]?
Primo spazio: Where does / Does where / Where. Secondo: work / works.
- Where does + work: «Where does she work? · In Milan. — Sede ricevuta.» (A Milano.)
- Does where: «WHERE viene prima di DOES. Where does she work?»
- Where: «Dopo WHERE manca DOES. Where does she work?»
- Where does + works: «DOES porta già l'accordo: work, non works. Where does she work?»
Se sono sbagliati entrambi gli spazi, mostra solo il primo errore nell'ordine scritto e la frase completa corretta; il prossimo tentativo ricontrolla entrambi.

**S6 · Negazione su Sara.**
«Dì: Sara non lavora il venerdì.» — She [ ___ ] [ ___ ] on Fridays.
Primo spazio: doesn't / don't / not. Secondo: work / works.
- doesn't + work: «She doesn't work on Fridays. · OK, thanks. — Orario aggiornato.» (Grazie.)
- don't: «Con she usa DOESN'T: She doesn't work on Fridays.»
- not: «Con she, NOT ha bisogno di DOES: She doesn't work on Fridays.»
- doesn't + works: «DOESN'T porta già l'accordo: work, non works. She doesn't work on Fridays.»
Modello: «DOES + NOT = DOESN'T; il verbo resta base.»

F1–F3 di S4 (ordine di precedenza):
- F1, Do (qualunque verbo): «Con she serve DOES. Does she work here?»
- F2, Ø (qualunque verbo): «Manca DOES davanti a she. Does she work here?»
- F3, Does + works: «DOES porta già l'accordo: work, non works. Does she work here?»
Ogni coppia ha esattamente un esito. Stessa precedenza per S5/S6. Non si penalizzano due volte gli stessi tocchi.

**Recupero in S1–S6.** Al primo errore, feedback + modello, quindi «Riprova» rimescola i tasti. Il nuovo tentativo è assistito. Al secondo errore sulla stessa carta, mostra il modello in due righe e «Tocca il pezzo giusto» (2 opzioni: quella corretta e quella appena sbagliata, uno spazio per volta; se il primo spazio era errato correggi quello prima del verbo). Se non riesce ancora: «Facciamo una pausa. Riprenderai da qui.» Stato non superato, ripresa possibile. Nessuna serie persa, nessuna ricompensa per aver indovinato. Passa alla carta successiva solo dopo il montaggio corretto, ma nessun successo assistito vale nel gate.

### S7 — Richiamo della regola (5–8 s)

«Prima di inviare la consegna, ricorda:»
«Con questi verbi, nelle domande neutre metti DO o DOES davanti al soggetto (dopo Where, When, What se presenti). Nelle negazioni: DON'T o DOESN'T dopo il soggetto. Con DOES/DOESN'T il verbo resta base.»
Micro-confine scritto: «Non aggiungerli a be o can: Is she ready? Can you help?». Non è una prova di be/can; se quei verbi non sono noti, il sistema può omettere il micro-confine e trattarlo alla relativa tappa. Non estendere automaticamente a domande sul soggetto (Who works here?) o a costruzioni fuori present simple.
Bottone «Prova senza aiuti».

### S8–S13 — Consegna autonoma, sei messaggi nuovi (6–12 s ciascuno)

Prima di visualizzare i tasti, mostra solo intenzione italiana e il verbo base noto in inglese; «Pensa alla frase. Tocca per comporla». L'utente decide quando rivelare i tasti, senza limite di tempo. Poi mostra lo schema neutro senza evidenze o cartellini. Sceglie un blocco e, nelle tre carte di terza persona, la forma del verbo. Una o due scelte + tocco «Continua», oltre al tocco per rivelare. Il tempo include il feedback ma non pause volontarie. Non presentare risposte intere come opzioni: deve costruire almeno la parte bersaglio. Non equivale a produzione orale spontanea.

**Mazzo A (primo gate, non mostrato in allenamento).** Ogni riga è una schermata, intenzione, schema, tasti per ciascuno spazio, chiave e feedback di successo.

| ID | Intenzione italiana | Schema | Opzioni primo spazio | Opzioni secondo spazio | Risposta | Riscontro giusto |
|---|---|---|---|---|---|---|
| A1 | Chiedi: Hai bisogno di aiuto? | ___ you need help? | Do / Does / Ø | — | Do | «Do you need help? — Messaggio corretto.» |
| A2 | Chiedi a un collega: Quando inizi? | ___ you start? | When / Do when / When do | — | When do | «When do you start? — Messaggio corretto.» |
| A3 | Dì: Non conosco il suo nome. (di lui) | I ___ know his name. | not / don't / doesn't | — | don't | «I don't know his name. — Messaggio corretto.» |
| A4 | Chiedi: Luca ha bisogno di aiuto? | ___ he ___ help? | Do / Ø / Does | need / needs | Does + need | «Does he need help? — Messaggio corretto.» |
| A5 | Chiedi: Quando inizia Sara? | ___ she ___? | Does when / When does / When | starts / start | When does + start | «When does she start? — Messaggio corretto.» |
| A6 | Dì: Lui non parla inglese. | He ___ ___ English. | doesn't / not / don't | speaks / speak | doesn't + speak | «He doesn't speak English. — Messaggio corretto.» |

**Riscontro esatto di errore, applicabile anche alle carte B/D1 sotto.** L'app concatena il testo della regola tra virgolette, uno spazio e la frase della chiave (schema riempito, punteggiatura conservata). Nessuna generazione dinamica linguistica: sono stringhe fisse. Ordine: errore del primo spazio prima del secondo.
- Domanda sì/no, Ø: «Manca l'ausiliare davanti al soggetto.»
- Domanda sì/no, Do/Does sbagliato: «Con [soggetto] usa [chiave], non [scelta].» (sostituzioni letterali dai dati, es. «Con he usa Does, non Do.»)
- Domanda WH, sola parola interrogativa: «Dopo [WH] manca [ausiliare].»
- Domanda WH, ordine invertito: «[WH] viene prima di [ausiliare].»
- Negazione, not: «Con [soggetto] serve [chiave], non solo NOT.»
- Negazione, don't/doesn't sbagliato: «Con [soggetto] usa [chiave], non [scelta].»
- Primo spazio corretto, secondo errato: «Con DOES o DOESN'T il verbo resta base: [verbo base], non [scelta].»
- Qualunque risposta non presente tra le opzioni (errore client): non valutare, «Ricarica la domanda», nessun tentativo registrato.

Esempio A5 Does when + starts → «When viene prima di does. When does she start?»; A4 Does + needs → «Con DOES o DOESN'T il verbo resta base: need, non needs. Does he need help?». Non compare il messaggio di successo se anche uno spazio è errato. Nel gate, nessun retry sulla stessa carta: mostra correzione, poi Continua. Il risultato della prima risposta rimane immutabile.

### S14 — Esito e recupero

Se A ha sei prime risposte non assistite corrette (una per ciascuna delle sei famiglie), mostra «Consegna pronta. Hai composto i sei messaggi senza aiuti. Domani ne proverai altri.» La scheda mostra le sei frasi corrette e «Da verificare domani». Questa è la ricompensa funzionale, non un certificato.

Se manca almeno una famiglia: «Hai sistemato [n] messaggi su 6 senza aiuto. Riprendiamo [famiglia/e].» Torna solo alle carte S1–S6 corrispondenti (S4–S6 includono entrambi gli spazi), non a tutto il gioco. Dopo la correzione, un nuovo gate completo con il mazzo B mai visto. Il passaggio da A a B è una variazione della stessa missione, non un secondo esercizio. Non contare gli errori in allenamento contro l'utente.

**Mazzo B — recupero, nuovo gate** (stesse schermate, durata, riscontro di errore e successo: frase risolta + « — Messaggio corretto.»).

| ID | Intenzione italiana | Schema | Opzioni primo spazio | Secondo | Chiave |
|---|---|---|---|---|---|
| B1 | Chiedi ai colleghi: Lavorate il sabato? | ___ you work on Saturdays? | Ø / Does / Do | — | Do |
| B2 | Chiedi a un collega: Dove abiti? | ___ you live? | Where do / Where / Do where | — | Where do |
| B3 | Dì: Non lavoriamo la domenica. | We ___ work on Sundays. | doesn't / not / don't | — | don't |
| B4 | Chiedi: Lei conosce il cliente? | ___ she ___ the customer? | Does / Do / Ø | knows / know | Does + know |
| B5 | Chiedi: Che cosa gli serve? | ___ he ___? | What / What does / Does what | need / needs | What does + need |
| B6 | Dì: Luca non abita a Roma. | He ___ ___ in Rome. | not / don't / doesn't | lives / live | doesn't + live |

Se anche B fallisce, niente terzo tentativo identico né dichiarazione di padronanza. «Per ora serve ancora pratica su [famiglia/e]. Riprendi da qui.» Conserva i bersagli falliti. Il prodotto deve caricare nuove carte redatte e revisionate con le stesse sei famiglie prima di ripetere il gate; questo prototipo editoriale ne contiene due. Se il lessico di A/B non è noto, la carta è non valutabile e richiede una variante nuova con lessico noto, non un errore. Un utente con un solo errore non rifà gli esempi già noti: ripete solo il bersaglio prima del nuovo gate. Soglia 6/6 è una scelta prudenziale da verificare, non un criterio CEFR.

### D1 — «Un nuovo turno» (circa 40–75 s, non un timer)

Il giorno successivo (o prima sessione successiva non prima di 24 ore), senza rivedere il modello, mostra «Nuovo turno. Componi i messaggi.» Usa il terzo mazzo, mai mostrato prima. Stesso meccanismo e riscontri del gate, nessun punto per le risposte assistite.

| ID | Intenzione italiana | Schema | Opzioni primo spazio | Secondo | Chiave |
|---|---|---|---|---|---|
| D1-1 | Chiedi: Parli inglese? | ___ you speak English? | Does / Do / Ø | — | Do |
| D1-2 | Chiedi ai colleghi: Quando finite? | ___ you finish? | Do when / When do / When | — | When do |
| D1-3 | Dì: Non abbiamo bisogno di aiuto. | We ___ need help. | don't / not / doesn't | — | don't |
| D1-4 | Chiedi: Sara lavora il lunedì? | ___ she ___ on Mondays? | Ø / Does / Do | work / works | Does + work |
| D1-5 | Chiedi: Dove abita Luca? | ___ he ___? | Where / Does where / Where does | lives / live | Where does + live |
| D1-6 | Dì: Lei non conosce il mio nome. | She ___ ___ my name. | don't / doesn't / not | knows / know | doesn't + know |

D1 6/6, prima risposta non assistita: «Hai ricordato i sei messaggi anche oggi.» Stato ritenzione confermata D1, non padronanza assoluta. Se fallisce, recupera solo le famiglie errate, programma una nuova verifica a distanza con materiale nuovo; non riusare D1 come prova inedita. D3/D7 adattivi con nuovi contesti, da redigere prima dell'uso. Non è necessario aspettare D1 per aprire il dialogo di fine tappa: il gate D0 superato può rendere disponibile Emma quando anche gli altri esercizi della tappa sono superati; l'esito differito aggiorna il profilo. Nessuna durata fissa della tappa.

### Correzione senza AI, dati e difficoltà

La schermata è una riga di dati: id univoco, famiglia (Q_DO, WH_DO, N_DO, Q_DOES, WH_DOES, N_DOES), contesto, schema, id opzioni per slot, chiavi, riscontro, versione. Per la terza persona ogni carta verifica due slot. Il client conserva la scelta temporanea fino al tocco dell'ultimo slot; può cambiare la prima prima di rispondere. Il server/app confronta gli ID esatti con le chiavi. Registra tentativo, assistenza, primo esito, tempo attivo (solo diagnostico), data/ora, versione del mazzo. Un tentativo per id e sessione; doppio tocco, riapertura o refresh non duplicano credito e non rigenerano l'ordine. Un retry è sempre assistito. Pausa e ripresa conservano il contesto e l'esito.

Progressione: una scelta DO → posizione con WH → negazione → accordo su DOES + verbo base → posizione WH + accordo → negazione + accordo → alternanza senza modello. Nel gate l'ordine delle sei famiglie è mescolato con seme stabile (gli ID A1–A6 sono editoriali), anche per evitare che la posizione della carta dia la risposta. Nessun bonus per la rapidità; se si sbaglia ripetutamente si riduce la complessità alla singola scelta che manca. Durata D0 tipica stimata circa 90–160 s senza errori, di più con recuperi; la singola schermata resta breve e interrompibile. Stima UX, non misura.

**Emma, solo verificatore.** Al test iniziale, in un dialogo scritto/parlato valutato da Emma: «Chiedimi se lavoro qui», «Chiedimi dove lavora Sara», «Dimmi che non capisci». Esempi di errori bersaglio: You work here? come domanda neutra, Where she works?, I not understand, Does she works?; controlla se il contesto è domanda di conferma prima di diagnosticare omissione. Non assegna se l'utente sa già fare quelle forme in prove nuove. A fine tappa, quando gli esercizi sono superati, Emma verifica in dialogo reale (es. «Chiedi se abbiamo bisogno di una riunione», «Chiedi quando finisce Luca», «Spiega che non conosci l'orario»), con lessico noto e senza modelli. Accetta do not/does not e altre formulazioni comunicativamente valide; distingue successo comunicativo da prova effettiva del bersaglio. Se l'utente usa una forma alternativa che evita do-support, propone un'altra domanda mirata, senza segnare errore solo per questo. Se fallisce solo la produzione, assegna pratica mirata a quella famiglia. Emma non appare nel gioco, non suggerisce né corregge in diretta.

## 3. Esempio concreto: utente A1, due errori e recupero

Simulazione progettuale, non osservazione di un utente reale. Tempi indicativi.
1. S0 (4 s): legge la consegna, tocca «Inizia».
2. S1 (8 s): vede «Lavori qui? ___ you work here?», tocca «Nessuna parola». Errore 1. Legge «You work here? si può sentire come domanda di conferma; qui stai facendo una domanda neutra: Do you work here?». Compare DO davanti a you. Riprova, tocca Do: «Do you work here? · Yes, I do. — Domanda ricevuta.» (assistito).
3. S2 (7 s): «Dove lavori?» → Where do. «Where do you work? · In Rome. — Sede ricevuta.»
4. S3 (7 s): «Non capisco.» → don't. «I don't understand. · OK, one more time. — Il collega sa che deve ripetere.»
5. S4 (10 s): «Lei lavora qui?» → Does + works. Errore 2. «DOES porta già l'accordo: work, non works. Does she work here?» Vede il segno 3ª persona passare da works a DOES. Riprova: Does + work. «Does she work here? · Yes, she does. — Informazione ricevuta.» (assistito).
6. S5 (9 s): «Dove lavora Sara?» → Where does + work. «Where does she work? · In Milan. — Sede ricevuta.»
7. S6 (9 s): «Sara non lavora il venerdì.» → doesn't + work. «She doesn't work on Fridays. · OK, thanks. — Orario aggiornato.»
8. S7 (6 s): legge il richiamo, tocca «Prova senza aiuti».
9. A4 (8 s): «Luca ha bisogno di aiuto?» → Does + need. «Does he need help? — Messaggio corretto.» Non sceglie needs: trasferisce la -S a un verbo diverso.
10. A2 (7 s): «Quando inizi?» → When do. «When do you start? — Messaggio corretto.»
11. A6 (8 s): «Lui non parla inglese.» → doesn't + speak. «He doesn't speak English. — Messaggio corretto.»
12. A1 (6 s): «Hai bisogno di aiuto?» → Do. «Do you need help? — Messaggio corretto.»
13. A5 (8 s): «Quando inizia Sara?» → When does + start. «When does she start? — Messaggio corretto.»
14. A3 (6 s): «Non conosco il suo nome.» → don't. «I don't know his name. — Messaggio corretto.»
15. S14 (4 s): «Consegna pronta. Hai composto i sei messaggi senza aiuti. Domani ne proverai altri.» Esito: 6/6 nuovi al primo tentativo; i due errori di pratica restano nel profilo, non sono successi autonomi.
16. D1: ad esempio «Dove abita Luca?» → Where does + live, senza cartellino. Solo quando completa anche gli altri cinque nuovi messaggi al primo tentativo può vedere «Hai ricordato i sei messaggi anche oggi.» La simulazione non prova che lo ricorderà davvero: questo è precisamente ciò che D1 deve misurare.

## 4. Il trucco memorabile (una frase)

**«Con un verbo come work, DO apre la domanda, DON'T fa il no; con he/she/it la -S trasloca in DOES o DOESN'T e il verbo torna base.»**

## 5. Autovoto ragionato, non dati sperimentali

| Aspetto | /10 | Per arrivare a 10 |
|---|---:|---|
| Efficacia prevista | 8 | Verificare che i calchi diminuiscano anche nella conversazione con Emma, non solo negli slot. Aggiungere mazzi inediti revisionati per tutti i lessici necessari. |
| Velocità prevista | 8 | Misurare su telefoni piccoli, una mano, utenti A1; mediana per carta e p90, compresi feedback e lettura; ridurre un tocco solo se non peggiora il richiamo. |
| Gioco | 8 | Provare la missione con utenti adulti: verificare che la consegna e i riscontri siano percepiti come scopo, non come quiz travestito. |
| Memorabilità prevista | 9 | Confrontare con completamento identico senza trasloco visivo; verificare richiamo D1/D7 su frasi inedite, trasferimento orale e assenza di falsa regola «tutte le domande vogliono DO». |

Test di prodotto consigliato: randomizzare utenti con gli stessi errori iniziali tra versione con metafora e stessa pratica/tempo senza metafora; valutazione cieca delle domande e negazioni nuove in dialogo D1/D7; misurare accuratezza al primo tentativo, tempo attivo, aiuti, abbandono, errori su be/can. Il punteggio è una valutazione editoriale provvisoria, non un risultato. Nessun claim di apprendimento garantito in due minuti.

## Controllo editoriale
Sei famiglie presenti in ciascuno dei tre mazzi; il calco Ø/not, l'accordo, la posizione WH e il doppio marcatore sono corretti con un messaggio specifico. Le forme sono present simple con verbo ordinario; nessun distrattore è dichiarato agrammaticale in ogni contesto. I gate di riconoscimento/costruzione e verifica orale sono distinti; non è stato eseguito un test software né un test con persone. Riferimenti letti: domanda C3-0195 (incluse precisazioni finali); ricerca C1-0655, regole numerate e limiti. Nessun progetto A1 preesistente consultato.
