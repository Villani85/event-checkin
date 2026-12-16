# Skill: costruire un esercizio interattivo padrelingua (sempre uguale nella forma)

Ogni esercizio cambia contenuto, MAI forma. Chi costruisce segue questo stampo alla lettera, così tutti gli esercizi si somigliano e l'utente non deve reimparare l'interfaccia.

## 1. Il file
- Un solo file HTML, con CSS e JavaScript insieme; si apre con doppio clic; nessuna rete, nessuna AI, nessuna libreria esterna.
- In testa al JavaScript un oggetto `ESERCIZIO = { id, titolo, ideaForza, contrastoItaliano, schermate: [...], trappole: [...], superamento: {...} }`. Il motore sotto legge solo quell'oggetto: per fare un altro esercizio si cambia SOLO l'oggetto.

## 2. Tipi di schermata (gli unici ammessi)
| tipo | cosa fa | input |
|---|---|---|
| `scena` | mini-storia: chi parla, cosa succede, cosa vuoi ottenere (max 2 righe) | un pulsante «Avanti» |
| `scelta` | 2-3 pulsanti grandi, uno giusto | tocco |
| `tessere` | si compone la frase toccando tessere in ordine | tocco; tessera sbagliata torna indietro |
| `ascolto` | voce (sintesi del browser en-GB) + 3 parole simili, scegli quella sentita | tocco; pulsante «Riascolta» |
| `leggi` | una parola che in inglese si legge diversamente dall'italiano: l'utente la dice e poi la sente | microfono facoltativo, poi «Senti com'è» |
| `parola` | l'unico caso con tastiera: UNA parola | tastiera |
| `trucco` | l'idea-forza animata (max 1,5 s) e una frase da ricordare | «Prova subito» |
| `trappola` | come `scelta`/`tessere`, ma con l'item che sembra uguale e vuole l'altra risposta | tocco |
| `esito` | la storia si chiude con una conseguenza concreta (riunione fissata, pacco spedito) | «Continua» |

## 3. Riscontro (uguale ovunque)
- Giusto: bordo verde, frase breve di conseguenza nella storia («Accordo preso.»), si passa avanti da soli dopo 0,8 s.
- Sbagliato: bordo arancione (mai rosso), una frase che nomina l'ERRORE ITALIANO, non la persona («Hai tradotto "sono": agree è già un verbo»), poi si riprova con le opzioni rimescolate. Non si passa vedendo la soluzione.
- Dopo 2 errori sulla stessa schermata: si mostra un esempio e si propone una frase gemella nuova.

## 4. Aspetto (fisso)
- Larghezza pensata per 360-412 px; un pollice: pulsanti alti almeno 56 px nella metà bassa dello schermo.
- Sfondo chiaro, un colore d'accento, carattere di sistema, testo minimo 18 px; inglese in grassetto, italiano normale.
- In alto solo una barretta sottile di avanzamento. Niente punti, stelle, badge, classifiche, mascotte, conto alla rovescia.
- Testi dell'interfaccia in italiano; frasi d'esercizio in inglese.

## 5. Ordine delle schermate (sempre questo)
1. `scena`: la situazione di lavoro.
2. Previsione: l'utente prova PRIMA della regola (`scelta`).
3. `trucco`: l'idea-forza con il «Contrasto italiano».
4. Produzione (`tessere` o `parola`).
5. `trappola` (almeno 2): dove la regola NON vale, o frasi uguali in apparenza.
6. Trasferimento: situazione nuova, stessa regola.
7. `esito`.

## 6. Superamento
Superato solo se trappole e trasferimento sono giusti al primo tentativo nella stessa partita. Altrimenti la storia si chiude lo stesso, ma l'esercizio resta «da ripassare» (nessun voto mostrato).

## 7. Prima di consegnare, controlla
- A 360 px niente scorre di lato e ogni pulsante si tocca con il pollice.
- Ogni risposta sbagliata ha il suo riscontro scritto.
- Nessun testo inventato: frasi e riscontri sono quelli del progetto dell'esercizio.
