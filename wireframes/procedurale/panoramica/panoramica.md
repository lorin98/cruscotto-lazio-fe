# Flusso panoramica - wireframe v2 (feature procedurale)

> Doc del gate umano PER FLUSSO. L'approvazione e' content-addressed sull'INTERA dir
> `wireframes/procedurale/panoramica/` (hash da `wireframe-hash.sh`): modificare un file qui invalida
> l'approvazione del flusso (e solo di questo flusso).

## Route del flusso

| route | kind | pattern | grant (verbatim dal catalogo) |
|---|---|---|---|
| /procedurale | cruscotto | cruscotto (KPI + grafici + pannello dei filtri) | csr.tx-0024.read, csr.tx-0025.read, csr.tx-0026.read, csr.tx-0027.read, csr.tx-0028.read, csr.tx-0029.read |
| /procedurale/interventi/:codice | dettaglio | dettaglio (testata + KPI + schede) | csr.tx-0024.read, csr.tx-0026.read, csr.tx-0027.read, csr.tx-0028.read, csr.tx-0029.read, csr.tx-0031.read, csr.tx-0032.read |

Profili che detengono i grant (catalogo): p1-dirigente, p2-referente-adg, p3-funzionario-area-pro, p4-responsabile-procedimento-ada
(P4 con perimetro ADA). Ogni card e ogni scheda compare solo con il grant della sua transazione (gate di UX, mai sicurezza).

Cambiato il 22/10/2026 (giro G3 del backend): pill "Dati al" da TX-0024 (ultimiDatiSincronizzati), download per formato
PNG, CSV, XLSX in ogni card (CSV e XLSX dagli export `<report>/{formato}`), scheda Sottofasi nel dettaglio (TX-0031 e
TX-0032 ora accettano intervento e stato), nessun riferimento al parametro `azione` (uscito dal contratto).

Aggiornato il 26/10/2026 con la card Procedurale della Home (`home.html`, decisione dell'utente del 26/10/2026: domande
ammesse, contributo ammesso, barra degli interventi attivati, domande di sostegno). Vedi "Card della Home".

Aggiornato il 26/10/2026 con le decisioni dell'utente sulla review della card (`review/card-home-2026-10-26/judge.md`):
D1, il contributo ammesso della panoramica e della card dice quali interventi con domande ammesse non hanno il contributo;
D2, la cache condivisa fra card e pagina vale a lettura finita.

Aggiornato il 30/10/2026 (riallineamento degli ambiti, MIN-20261029 A-1 e A-5): TX-0030 (Unit Amount) passa alla feature
fisico e TX-0020 (determine di una domanda) entra nel procedurale. Nel flusso: menu del procedurale senza "Unit Amount" e
con "Determine di una domanda" come ultima voce; dettaglio dell'intervento senza la scheda Unit Amount (TX-0030 e
csr.tx-0030.read escono da transazioni e grant della route); pannello dei filtri senza la frase sulle Unit Amount; card
Procedurale della Home con "determine di una domanda" al posto di "pagamenti per Unit Amount" (G1: la card descrive il
contenuto reale della feature). Numeri della card, letture e grant della card invariati.

## Component tree (per pagina)

Vocabolario del kit UI v2 (ADR 0027 di green-fe), lo stesso del finanziario (prototipo approvato `prototipo/finanziario/`).

- /procedurale: Shell > Barra filtri (bottone Filtri, chip, perimetro, pill "Dati al" con il dettaglio per flusso) >
  Breadcrumb > Titolo > KPI x5 (domande ammesse, con atto di concessione, importo richiesto, contributo ammesso,
  interventi attivati) > Card di sintesi degli stati DS + Card di sintesi degli stati DP (testo e pulsante verso la pagina
  degli stati, revisione del 24/12/2026) > Card stato area programmazione (barre) + Card importi per intervento (barre
  raggruppate), con interruttore Grafico | Tabella e i pulsanti PNG, CSV, XLSX > Pannello filtri (TX-0024, TX-0025) > Stati
- /procedurale/interventi/:codice: Shell > Barra filtri (stato area programmazione, perimetro, "Dati al") > Breadcrumb >
  Testata (codice, descrizione, perimetro, attivato, azioni) > KPI x5 > Schede: Stati delle domande (barre DS e DP) | Area
  programmazione (barre) | Sottofasi (tabelle DS e DP, grafico con la fonte attiva) > Stati

## Grafici del flusso

| pagina | grafico | tipo | dati (transazione) | clic | valori assenti |
|---|---|---|---|---|---|
| /procedurale | Domande per stato area programmazione | barre orizzontali | TX-0029 (totale.statiAreaProgrammazione) | filtra la pagina (aggiunge il chip stato); nella tabella equivalente link:elenco-area-programmazione-panoramica (elenco-operativo: /elenco-operativo/domande) | nessuno (conteggi; senza stato e' una voce) |
| /procedurale | Importo richiesto e contributo ammesso per intervento | barre raggruppate, zoom oltre 12 | TX-0026 (righe) | link:dettaglio-intervento-panoramica (/procedurale/interventi/:codice) | NON_VALORIZZATO: barra omessa e dichiarata |
| /procedurale/interventi/:codice | Domande di sostegno per stato | barre orizzontali impilate | TX-0027 (riga) | link:elenco-stato-sostegno-intervento (elenco-operativo: /elenco-operativo/domande) | In compilazione senza fonte: omessa, nessun link |
| /procedurale/interventi/:codice | Domande di pagamento per stato | barre orizzontali impilate | TX-0028 (riga) | link:elenco-stato-pagamento-intervento (elenco-operativo: /elenco-operativo/domande) | come sopra |
| /procedurale/interventi/:codice | Domande per stato area programmazione | barre orizzontali | TX-0029 (riga) | link:elenco-area-programmazione-intervento (elenco-operativo: /elenco-operativo/domande) | nessuno |
| /procedurale/interventi/:codice | Domande di sostegno / di pagamento per sottofase | barre orizzontali delle voci di SR-01 | TX-0031, TX-0032 (voci, con intervento=:codice) | nessuno (l'elenco non ha un filtro per sottofase) | FONTE_NON_ATTIVA SOTTOFASI_DOMANDA: grafico non disponibile, detto in testo, tabella; voce non censita: omessa e dichiarata |

KPI: totali del DTO di TX-0026 (domandeAmmesse, conAttoConcessione, contributoAmmesso con importoRichiesto,
interventiAttivati su interventiPerimetroUfficiale); la quota del contributo sul richiesto solo se entrambi valorizzati.
Il contributo ammesso del totale somma i soli contributi valorizzati (SC-PC_AMMESSE): se un intervento con domande ammesse
non ha il contributo, la nota lo aggiunge, "manca il contributo di n interventi (codici, fino a tre)" (decisione D1 del
26/10/2026); la card della Home dice lo stesso.
Il KPI con atto di concessione con FONTE_NON_ATTIVA ATTO_CONCESSIONE (nessun atto nel database: oggi e' il caso reale) e'
"non disponibile" col motivo, senza link. Il "di cui non rilasciate" e' testo e colonna della tabella equivalente, non solo
un segmento colorato.

## Download (come nel finanziario)

Ogni card con un grafico ha un pulsante per formato: PNG (immagine del grafico disegnata nel browser con l'intestazione di
NFR-50, solo nella vista Grafico, non registrata in audit come OP-FE-08 del finanziario), CSV e XLSX (file del backend,
registrati in AUDIT_ESPORTAZIONE, con gli stessi filtri della pagina e l'header X-Requested-With). Il file di una card e'
l'export del report da cui viene:

| card | CSV e XLSX |
|---|---|
| Domande per stato area programmazione | GET /api/procedurale/riepilogo/{formato} (TX-0029; per csv e' lo stesso indirizzo storico riepilogo/csv) |
| Importo richiesto e contributo ammesso per intervento | GET /api/procedurale/domande-ammesse/{formato} (TX-0026) |
| dettaglio: schede Stati, Area programmazione, Sottofasi | gli stessi export con intervento=:codice e lo stato: stati-sostegno, stati-pagamento, riepilogo, sottofasi-sostegno, sottofasi-pagamento |

Un file alla volta; esito in `role="status"`, errore in `role="alert"` col motivo (400 oltre 5.000 righe o 50.000 celle:
restringere i filtri; 503 ESPORTAZIONE_NON_REGISTRATA o capacita': riprovare). I KPI non hanno download.

## Link del flusso (drill-down dichiarati)

Drill-down verso l'elenco operativo (stessa regola del finanziario: solo dove l'insieme di domande del report si riproduce
con i parametri dell'elenco, D-02 di elenco-operativo). Il filtro per stato area programmazione (`stato`, chiavi di TX-0025)
passa all'elenco come `voceProgrammazione`; le azioni portanti non sono un filtro del procedurale (RF024; il parametro
`azione` e' uscito dal contratto col giro G3, D-01 Rev. 1 del backend).

| pagina | link (id) | innesco | arrivo (feature: route) | parametri di path | query |
|---|---|---|---|---|---|
| /procedurale | elenco-ammesse-panoramica | Apri nell'elenco del KPI Domande ammesse | elenco-operativo: /elenco-operativo/domande | - | voceProgrammazione=AMMESSA + intervento, os, og, op (solo se il filtro stato e' vuoto o comprende AMMESSA) |
| /procedurale | elenco-con-atto-panoramica | Apri nell'elenco del KPI Con atto di concessione (solo con la fonte attiva) | elenco-operativo: /elenco-operativo/domande | - | concessione=true, tipo=SOSTEGNO, voceProgrammazione = filtro stato + intervento, os, og, op |
| /procedurale | elenco-area-programmazione-panoramica | Apri nell'elenco su una voce della tabella equivalente dello stato area programmazione | elenco-operativo: /elenco-operativo/domande | - | voceProgrammazione = chiave della voce (codice osservato, SENZA_STATO) + intervento, os, og, op |
| /procedurale | stati-sostegno-panoramica | pulsante "Apri gli stati delle domande di sostegno" della card di sintesi | procedurale: /procedurale/stati-sostegno | - | intervento, os, og, op, stato |
| /procedurale | stati-pagamento-panoramica | pulsante "Apri gli stati delle domande di pagamento" della card di sintesi | procedurale: /procedurale/stati-pagamento | - | intervento, os, og, op, stato |
| /procedurale | dettaglio-intervento-panoramica | barra di Importo richiesto e contributo ammesso | procedurale: /procedurale/interventi/:codice | codice | stato |
| /procedurale/interventi/:codice | panoramica-intervento | bottone "Filtra i report procedurali su questo intervento" | procedurale: /procedurale | - | intervento=:codice, stato |
| /procedurale/interventi/:codice | elenco-ammesse-intervento | Apri nell'elenco del KPI Domande ammesse | elenco-operativo: /elenco-operativo/domande | - | voceProgrammazione=AMMESSA, intervento=:codice |
| /procedurale/interventi/:codice | elenco-con-atto-intervento | Apri nell'elenco del KPI Con atto di concessione (fonte attiva) | elenco-operativo: /elenco-operativo/domande | - | concessione=true, tipo=SOSTEGNO, voceProgrammazione = filtro stato, intervento=:codice |
| /procedurale/interventi/:codice | elenco-stato-sostegno-intervento | barra (o tabella equivalente) degli stati DS | elenco-operativo: /elenco-operativo/domande | - | statoSostegno = voce o codice, voceProgrammazione = filtro stato, intervento=:codice |
| /procedurale/interventi/:codice | elenco-stato-pagamento-intervento | barra (o tabella equivalente) degli stati DP | elenco-operativo: /elenco-operativo/domande | - | statoPagamento = voce o codice, voceProgrammazione = filtro stato, intervento=:codice |
| /procedurale/interventi/:codice | elenco-area-programmazione-intervento | barra (o tabella equivalente) dello stato area programmazione | elenco-operativo: /elenco-operativo/domande | - | voceProgrammazione = chiave della voce, intervento=:codice |

I link per stato aprono la parte rilasciata della voce (domande meno di cui non rilasciate, D-04 Rev. 5 e decisione D1 del
backend): l'etichetta lo dice ("Apri nell'elenco (n rilasciate)") quando la voce ha domande non rilasciate, e il link non c'e'
per una voce senza domande rilasciate. Non collegati: importi (l'elenco ha gli importi della domanda, non quelli della
determina corrente), interventi attivati e perimetro ufficiale (non sono insiemi di domande).

## Filtri nell'URL (url_params)

| pagina | parametro | fonte (operationId.parametro) | multiplo | obbligatorio |
|---|---|---|---|---|
| /procedurale | intervento, os, og, op, anno, stato | TX-0026.intervento, TX-0026.os, TX-0026.og, TX-0026.op, TX-0026.anno, TX-0026.stato (gli stessi parametri di TX-0027, TX-0028, TX-0029) | si' | no |
| /procedurale/interventi/:codice | anno, stato | TX-0026.anno, TX-0026.stato (l'intervento e' il segmento :codice, mandato come intervento=:codice; anno e stato vanno anche a TX-0027, TX-0028, TX-0029, TX-0031, TX-0032) | si' | no |

Il pannello dei filtri (TX-0024: interventi senza AT001, OS, OG, OP, anni di raccolta; TX-0025: dieci voci di RF025, stati osservati, senza stato)
si apre da ogni pagina; la panoramica lo ospita nel wireframe. Bottone "Applica i filtri" (nessun conteggio dal vivo: il
contratto non ha un conteggio dei risultati, come nel finanziario). TX-0024 porta anche ultimiDatiSincronizzati, la pill
"Dati al" di ogni pagina: una lettura per pagina, fuori dal tetto delle letture e dall'audit (D-01 Rev. 2 del backend).

## Card della Home (decisione dell'utente del 26/10/2026, OP-PR-10)

Pagina: `home.html` di questa dir. La Home non e' una route della feature (resta fuori dal manifest, `src/app/home.tsx`):
la card dell'area e' contenuto della feature (G1, OP-PR-04) e la monta lo step6 in `src/app/aree.ts` come `Anteprima`,
accanto a quella del finanziario (`AnteprimaFinanziario`), con la stessa forma: fascia colorata invariata (icona, stato,
titolo, descrizione), numeri chiave nel corpo, "Entra in Procedurale" nel piede.

- Letture: TX-0026 e TX-0027 senza filtri, le stesse della panoramica aperta senza filtri (stessa cache, a lettura finita:
  se si entra nell'area mentre la card sta ancora leggendo, la pagina rifa' la lettura; decisione D2). Ognuna col suo
  grant: csr.tx-0026.read per domande ammesse, contributo e interventi attivati; csr.tx-0027.read per le domande di
  sostegno (p1-dirigente, p2-referente-adg, p3-funzionario-area-pro, p4-responsabile-procedimento-ada hanno entrambi).
  Senza nessuno dei due nessuna lettura e la card elenca i contenuti dell'area, come oggi. Nessuna lettura di TX-0024,
  TX-0025, TX-0028, TX-0029.
- Numeri: quelli della panoramica senza filtri, dagli stessi DTO:

| numero | campo (provenance spec: openapi-procedurale.json) | resa |
|---|---|---|
| Domande ammesse | DomandeAmmesse.totale.domandeAmmesse | intero, numero animato (come il KPI della panoramica) |
| Contributo ammesso | DomandeAmmesse.totale.contributoAmmesso (Importo motivato) e righe[].contributoAmmesso delle righe con domande ammesse | importo breve, numero animato; con interventi con domande ammesse senza contributo la nota "Manca il contributo di n interventi (codici)" (D1); assente: "non disponibile" col motivo, mai 0 |
| Interventi attivati | totale.interventiAttivati su totale.interventiPerimetroUfficiale | "n su m" e percentuale nel testo, barra a passi del 5 % (decorativa); con m = 0 il solo testo |
| Domande di sostegno | StatiDomande.totale.totale di TX-0027 (voci, altri stati e non rilasciate comprese) | intero, numero animato (come il KPI della pagina degli stati) |

- Perimetro ADA (P4): col perimetro ADA della risposta le etichette lo dicono ("Domande ammesse della tua area",
  "Contributo ammesso della tua area", "Domande di sostegno della tua area", "Interventi attivati con domande della tua
  area"), come la card del finanziario; il perimetro ufficiale degli interventi resta quello del programma.
- Stati: caricamento (uno scheletro per lettura); errore di una lettura (la sua frase, l'altra resta: "Domande ammesse e
  contributo non disponibili in questo momento.", "Conteggio delle domande di sostegno non disponibile in questo
  momento."; la Home non si ferma, nessun avviso della pagina); risposta di TX-0026 senza totale (la frase dell'errore);
  contributo senza fonte (assenza motivata); nessun intervento nel perimetro ufficiale (testo senza barra); profilo senza
  grant (contenuti dell'area); un solo grant (il solo gruppo di numeri di quella lettura).
- Testo della fascia (G1, aggiornato il 30/10/2026): "Stati e sottofasi delle domande di sostegno e di pagamento, domande
  ammesse con atto di concessione e contributo, riepilogo per intervento e determine di una domanda." Senza grant la card
  elenca: stati e sottofasi delle domande; domande ammesse con atto di concessione e contributo; riepilogo per intervento;
  determine di una domanda. "Pagamenti per Unit Amount" esce (TX-0030 e' del fisico).
- Nessun link verso l'elenco dalla card: l'ingresso e' "Entra in Procedurale" (i link dei KPI restano nella panoramica).
- WCAG: numeri in una lista di definizioni (dt, dd) in un gruppo con nome ("Il procedurale in cifre"); il numero animato
  e' letto solo nel valore finale e non si anima con prefers-reduced-motion (kit `NumeroAnimato`); la barra e' nascosta ai
  lettori di schermo e numeri e percentuale sono nel testo. RESIDUO umano: ordine di lettura della card, contrasto della
  resa finale; axe deferito a step8.

## Stati resi (obbligatori)

- vuoto: messaggio azionabile con "Modifica i filtri" (mai schermo bianco); nel dettaglio "nessuna domanda dell'intervento"
- caricamento: scheletro delle card, `role="status"` + `aria-live="polite"`; letture al piu' due alla volta
- errore: `role="alert"`, discriminato sul problem-type `urn:cruscottocsr:problem:*` (400 DATO_NON_VALIDO filtro non valido;
  403 accesso negato; 503 CAPACITA_ESAURITA o TEMPO_SCADUTO, ritentata rispettando Retry-After; 429; 401/419 sessione);
  per un download l'errore resta accanto ai pulsanti ("File XLSX non scaricato." col motivo: 400 oltre il limite
  dell'export sincrono, 503 ESPORTAZIONE_NON_REGISTRATA)

## Note WCAG 2.2 (residuo manuale DICHIARATO)

- Meccanizzato a valle (step7/step8): tab-order, focus sul titolo dopo il cambio di route, focus-trap di pannello e
  drawer, tabella equivalente di ogni grafico, axe (deferito al gate 11/11 di step8: il lint di oggi e' statico).
- RESIDUO umano da verificare qui: ordine di lettura di KPI e card, didascalie dei grafici, etichette comprensibili,
  contrasto della resa finale (il low-fi non fa fede sul colore; fa fede il prototipo).
- RESIDUO umano: il segmento "non rilasciate" delle barre impilate deve distinguersi anche senza colore (motivo o etichetta).
- RESIDUO umano: dimensione dei bersagli (WCAG 2.5.8) dei link "Apri nell'elenco" nei KPI e nelle tabelle (minimo 24 px nel kit).
- Download: un pulsante per formato con la sigla visibile e il nome accessibile completo che la contiene (WCAG 2.5.3);
  durante la preparazione aria-disabled, il focus resta sul pulsante attivato (WCAG 2.4.3); esito in role=status, errore in
  role=alert col motivo (come la deviazione V-07 del finanziario).
- Pill "Dati al": bottone con nome accessibile completo ("Ultimo dato sincronizzato: dati al ... per tutti i flussi. Mostra
  il dettaglio per flusso") e popover con una voce per flusso; RESIDUO umano: comprensibilita' della data "meno recente".

## Punti aperti che toccano questo flusso

- OP-PR-06: profili misti (P4 con un profilo regionale): il report e' ADA, l'elenco aperto dai link e' regionale.
- OP-PR-07: TX-0024 e TX-0025 (ui_hint form) resi come pannello dei filtri, non come route form.
- OP-PR-08: regole del drill-down (parte rilasciata, voceProgrammazione, cosa non si collega).
- OP-PR-10: card della Home coi numeri chiave della panoramica (decisione dell'utente del 26/10/2026), vedi "Card della
  Home"; la monta lo step6 in `src/app/aree.ts`.
- OP-PR-12: Unit Amount (TX-0030) esce dal procedurale col riallineamento degli ambiti: voce di menu, scheda del dettaglio e
  frase del pannello tolte; lo step6 toglie route, pagina e codice.
- OP-PR-13: determine di una domanda (TX-0020) entrano nel procedurale: voce di menu e card della Home allo step6.
- Chiusi col giro G3 e con G1 (22/10/2026): OP-PR-01 (ultimo dato sincronizzato da TX-0024), OP-PR-02 (parametro `azione`
  uscito dal contratto), OP-PR-03 (sottofasi con i filtri; Unit Amount senza lo stato per decisione del backend), OP-PR-04
  (card della Home = contenuto reale della feature, la riscrive step6), OP-PR-05 (export CSV e XLSX di TX-0026..TX-0032).

## Revisioni del 31/10/2026 (MIN-20261031, scelte dell'utente del 01/11/2026)

### Natura delle card col filtro SIGC

| pagina | elementi | natura |
|---|---|---|
| /procedurale | KPI ammesse, Domande di sostegno e di pagamento per stato, Importo richiesto e contributo ammesso | solo NO SIGC: non pertinenti con SIGC (da confermare all'approvazione) |
| /procedurale | Domande per stato area programmazione | misto (le domande SIGC finiscono in 'senza stato') |
| /procedurale/interventi/:codice | tutta la pagina | nessun filtro (F5): pill col tipo |

### Modifiche del flusso

- R20 (Home): testo della card sotto ~90 caratteri, fascia colorata alta uguale nelle quattro card, un solo stile dei
  numeri, numero e unita' su una riga (ettari senza decimali nella card, valore pieno accessibile). Testi approvati
  dall'utente il 01/11/2026: Fisico "Output regionale, superfici ammissibili e pagamenti per Unit Amount, per intervento.";
  Procedurale "Stati, sottofasi e domande ammesse, con riepilogo per intervento e determine."

### Regole comuni (kit, tutte le aree)

- **Filtro SIGC (R01, F1-F5)**: controllo "Tutti | SIGC | NO SIGC" sempre visibile nella barra dei filtri (parametro `sigc`,
  assente = tutti), conservato fra le pagine e fra le aree; filtra gli **interventi** per classificazione della
  programmazione (gli interventi non classificati restano fuori da SIGC e da NO SIGC). Ogni card dichiara la sua natura:
  **misto** (si ricalcola), **solo SIGC** / **solo NO SIGC** (col valore opposto: **non pertinente**), **il filtro non si
  applica** (dato non scomponibile: visibile normale).
- **Card non pertinente**: titolo e badge "Non pertinente al filtro NO SIGC" (o SIGC) con il motivo leggibile ("Riguarda solo
  le domande SIGC"); corpo in grigio, non interattivo, senza interruttore Grafico/Tabella e senza Scarica; il dato e' quello
  **senza** filtro (il backend col valore opposto risponde zero righe). La tabella equivalente resta leggibile dagli
  strumenti assistivi.
- **Assi (R02)**: nessuna etichetta saltata; barre orizzontali alte quanto serve al numero di categorie; zoom solo oltre una
  soglia alta; verifica a 1680, 1100 e 390 px.
- **Sinottici (R09)**: valore su una riga (carattere adattivo, formato compatto con il valore pieno accessibile), unita' non
  separabile dal numero.
- **Barra dei filtri (R11)**: attaccata al bordo superiore scorrendo (e il menu laterale con lei).
- **Tabelle medio-grandi (R12)**: intestazione ferma scorrendo, riquadro alto quanto la finestra, 25 righe per pagina,
  prima colonna ferma nelle tabelle larghe.
- **Ciambelle (R05, R06)**: importo e percentuale nelle etichette, totale al centro.

## Revisione del 10/12/2026 (note del 09/12/2026 sull'ambito procedurale, scelte dell'utente del 10/12/2026)

- P1: "Domande per stato area programmazione" (Panoramica e scheda Area del dettaglio) senza la barra delle domande senza
  stato, che schiacciava la scala (64.968 domande contro 1.987 della voce piu' alta): il loro numero sta in una riga sotto il
  grafico, nella vista Tabella e nei file. Etichette in minuscolo a larghezza fissa su al piu' due righe, numero a fine barra,
  asse con poche tacche; "(fuori catalogo)" al posto di "(stato osservato fuori catalogo)".
- P3: delta fra importo richiesto e contributo ammesso (RF019) dal backend (TX-0026 deltaRichiestoAmmesso, D-03 Rev. 5): riga
  nella card Contributo ammesso e terza serie del grafico "Importo richiesto e contributo ammesso per intervento", colonna
  nella vista Tabella e nei file.
- P6: niente Sottofasi di ammissibilita' (voce di menu, pagina, scheda del dettaglio, testi della Home).

## Revisioni del 24/12/2026 (revisione interna del procedurale del 22/12)

Fonte: revisione interna dell'ambito procedurale del 22-23/12/2026 (Leonardo con Lavinia e Alessia, Word "Revisione
cruscotto ambito procedurale_22121016" in `documenti/note-e-richieste/`), piano del 24/12/2026
(`lavori/revisioni-cruscotto/2026-12-24-revisioni-riunione-18-12/PIANO-REVISIONI-24122026.md`), scelte D5 e D6 accettate
dall'utente il 24/12/2026.

- **P1, riquadro "Importo richiesto".** Nella panoramica, nelle domande ammesse e nel dettaglio dell'intervento i KPI di
  TX-0026 sono cinque: domande ammesse, con atto di concessione, **importo richiesto** (totale.importoRichiesto, o
  importoRichiesto della riga dell'intervento), contributo ammesso, interventi attivati (nel dettaglio: domande di sostegno).
  Il sottotitolo del contributo ammesso non ripete piu' il richiesto: "nn% del richiesto" (solo con entrambi valorizzati),
  poi la differenza fra richiesto e ammesso e gli interventi senza contributo come prima. Nessun dato nuovo: il totale c'era
  gia' nella risposta. La griglia dei KPI va a capo da sola sotto i 1100 px. La card Procedurale della Home non cambia.
- **P2, scelta D5: niente grafici per stato nella panoramica.** "Domande di sostegno per stato" e "Domande di pagamento per
  stato" restano solo nelle pagine degli stati e nel dettaglio dell'intervento (dove mostrano l'intervento). Nella panoramica
  li sostituiscono due card di sintesi: il totale e il di cui non rilasciate in una frase (TX-0027 e TX-0028, totale) e il
  pulsante "Apri gli stati delle domande di sostegno" / "... di pagamento" (link stati-sostegno-panoramica e
  stati-pagamento-panoramica, stessi parametri di prima). Le due card non hanno download: i file sono nelle pagine degli
  stati. Con la fonte In compilazione non attiva la frase lo dice ("di cui non rilasciate: non disponibile, fonte non
  attiva"), mai uno 0.
- **P6.** "NO SIGC" scritto sempre cosi' nei testi visibili, anche nei valori del perimetro dell'intervento (mai NO_SIGC ne'
  "non SIGC").

## Revisione del 28/12/2026: filtro per anno di raccolta (scelte A1 e A2 dell'utente del 28/12/2026)

Fonte: richiesta R5 della mail di Deloitte e della Regione del 14/12/2026 ("prevedere un filtro in tutte le sezioni che permetta di selezionare l'anno di campagna della singola domanda"); risposta di Deloitte e della Regione del 28/12/2026 alla domanda 6a della nostra mail del 15/12/2026: il filtro "vale per tutti gli ambiti".

- Il pannello dei filtri del procedurale ha il gruppo "Anno di raccolta", lo stesso del finanziario: valori a scelta multipla
  dagli anni presenti (TX-0024, `anniRaccolta`), parametro `anno` nell'indirizzo, chip "Anno di raccolta: aaaa".
- Regola dell'anno, come nel finanziario e nell'elenco operativo: la campagna della domanda; per la domanda di sostegno NO
  SIGC l'anno di rilascio; per la domanda di pagamento senza anno quello della sua domanda di sostegno.
- Vale per tutte le pagine dei report del procedurale (panoramica, stati, ammesse, riepilogo, sottofasi del dettaglio), per i
  file CSV e XLSX (intestazione dei filtri) e per i link "Apri nell'elenco", che portano `anno` nell'elenco operativo. Non
  vale per le determine di una domanda, che si leggono per codice a barre.
- Le domande non rilasciate (DOMANDANONRILASCIATA) non hanno l'anno: con un anno scelto restano fuori (A2). Le pagine degli
  stati lo dicono nel KPI "Di cui non rilasciate".
- La card della Home resta senza filtri.
