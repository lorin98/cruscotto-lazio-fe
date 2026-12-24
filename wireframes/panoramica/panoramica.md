# Flusso panoramica - wireframe v2 (feature finanziario)

> Doc del gate umano PER FLUSSO. L'approvazione e' content-addressed sull'INTERA dir
> `wireframes/panoramica/` (hash da `wireframe-hash.sh`): modificare un file qui invalida
> l'approvazione del flusso (e solo di questo flusso).

## Route del flusso

| route | kind | pattern | grant (verbatim dal catalogo) |
|---|---|---|---|
| /finanziario | cruscotto | cruscotto (KPI + grafici) | csr.tx-0001.read, csr.tx-0002.read, csr.tx-0009.read, csr.tx-0012.read, csr.tx-0013.read |
| /finanziario/interventi/:codice | dettaglio | dettaglio (testata + KPI + schede) | csr.tx-0011.read, csr.tx-0008.read, csr.tx-0010.read, csr.tx-0012.read, csr.tx-0013.read |

## Component tree (per pagina)

Vocabolario del kit UI v2 (ADR 0027 di green-fe), resa approvata nel prototipo `prototipo/finanziario/`.

- /finanziario: Shell > Barra filtri (controllo SIGC, chip, perimetro, ultimo dato sincronizzato) > Breadcrumb > Titolo > KPI x6 (3 x 2) > Card avanzamento (barre) + Card famiglie (treemap) > Card SIGC domande (barre orizzontali) + Card SIGC importi (forma scelta per R13) > Pannello filtri > Stati
- /finanziario/interventi/:codice: Shell > Barra filtri (senza controllo SIGC: tipo dell'intervento) > Breadcrumb > Testata (codice, descrizione, perimetro, tipo SIGC / NO SIGC, azioni) > KPI x4 > Schede: Sintesi (gauge, due barre impilate, rettifiche) | Domande (barre impilate, linea) | SIGC (barre orizzontali, importi nella forma di R13) | Tutte le voci (tabella con i motivi) > Stati

## Grafici del flusso

| pagina | grafico | tipo | dati (transazione) | clic | valori assenti |
|---|---|---|---|---|---|
| /finanziario | Avanzamento per intervento | barre | TX-0002 | dettaglio dell'intervento | interventi senza dotazione fuori dal grafico, dichiarati |
| /finanziario | Dotazione per famiglia di intervento | treemap | TX-0002 | famiglia: entra; intervento: dettaglio | dotazione assente: intervento omesso e dichiarato |
| /finanziario | Domande SIGC | barre orizzontali (presentate, pagate, pagate parzialmente, da pagare, senza importi, ammesso e pagato a zero: voci esclusive) | TX-0012 | pagina SIGC | nessuno (conteggi) |
| /finanziario | Importi SIGC | due barre impilate (R13 B: richiesto = ammesso + non ammesso; ammesso = pagato + ancora da pagare) | TX-0013 | nessuno | importo assente: passo omesso e dichiarato |
| /finanziario/interventi/:codice | Avanzamento dei pagamenti rispetto alla dotazione | gauge (dotazione al centro, percentuale e importo netto accanto all'arco) | TX-0011 (pagamenti al netto delle rettifiche) | nessuno | non disegnato se manca un termine |
| /finanziario/interventi/:codice | Dalla dotazione al residuo | due barre orizzontali impilate (Dotazione = netti + residuo; Pagamenti lordi = netti + rettifiche) | TX-0011 | nessuno | rettifiche non caricate: barre intere, netto e residuo fra le voci non nel grafico; importo negativo: non disegnato col motivo |
| /finanziario/interventi/:codice | Rettifiche dell'intervento | tabella | TX-0011 (rettifiche[]) | nessuno | nessuna rettifica: "Nessuna rettifica" |
| /finanziario/interventi/:codice | Domande per anno | barre | TX-0008 | link:elenco-anno-intervento (elenco-operativo: /elenco-operativo/domande) | riga senza anno: barra a parte |
| /finanziario/interventi/:codice | Importi ammessi e decretati | linea | TX-0010 | nessuno | stanziato dai bandi: non valorizzato negli anni senza bandi, dichiarato |
| /finanziario/interventi/:codice | Domande e importi SIGC | barre orizzontali, cascata | TX-0012, TX-0013 | link:elenco-sigc-intervento (elenco-operativo: /elenco-operativo/domande) | come nella panoramica |

Il pannello dei filtri (TX-0001) si apre da ogni pagina; la panoramica lo ospita nel wireframe. Il dettaglio usa le stesse transazioni dei report filtrate sull'intervento: nessuna transazione nuova. Raggruppamento per obiettivo in attesa della gerarchia dal backend (OP-FE-07).

## Link del flusso (drill-down dichiarati)

Drill-down verso l'elenco operativo (decisione D-2 dell'utente del 12/10/2026): dal livello minimo di un report si apre
l'elenco gia' filtrato, con i filtri correnti del finanziario (intervento, os, og, op, azione), e il numero di domande
coincide con quello del report (D-02 dell'elenco operativo). Solo dove l'insieme di domande del report si riproduce con i
parametri dell'elenco.

Limite noto (OP-FE-09): per un utente P4 che ha anche un profilo regionale (P3 di un'altra area, P6 o P7) il report e'
limitato alla sua ADA, mentre l'elenco aperto dal link e' regionale: li' il numero non coincide. Da chiedere ad ARSIAL se
questi profili misti esistono; se si', un parametro del backend restringera' l'elenco al perimetro del report.

| pagina | link (id) | innesco | arrivo (feature: route) | parametri di path | query |
|---|---|---|---|---|---|
| /finanziario | elenco-presentate-panoramica | KPI Domande presentate | elenco-operativo: /elenco-operativo/domande | - | presentata=true + filtri correnti |
| /finanziario/interventi/:codice | elenco-presentate-intervento | KPI Domande presentate | elenco-operativo: /elenco-operativo/domande | - | presentata=true, intervento=:codice + filtri correnti |
| /finanziario/interventi/:codice | elenco-anno-intervento | barra di Domande per anno | elenco-operativo: /elenco-operativo/domande | - | presentata=true, intervento=:codice, anno (SENZA per la barra senza anno), annualita del segmento (PRIMA, ALTRE, NON_CLASSIFICATE) + filtri correnti |
| /finanziario/interventi/:codice | elenco-sigc-intervento | passo di Domande SIGC o di Importi SIGC | elenco-operativo: /elenco-operativo/domande | - | sigc=true, intervento=:codice e, per pagate, pagate parzialmente, da pagare, senza importi e ammesso e pagato a zero, pagamento=PAGATA, PAGATA_IN_PARTE, DA_PAGARE, SENZA_IMPORTI, AMMESSO_E_PAGATO_ZERO + filtri correnti |

Non collegati, perche' l'insieme non e' di domande: Avanzamento per intervento e Dotazione per famiglia (TX-0002, dotazione e
pagamenti per intervento), Avanzamento dei pagamenti rispetto alla dotazione e Dalla dotazione al residuo (TX-0011), Importi ammessi e decretati
(stanziato e decretato non sono campi dell'elenco). Sulla panoramica le card SIGC restano il passaggio alla pagina SIGC, da cui
parte il drill-down.

## Stati resi (obbligatori)

- vuoto: messaggio azionabile con "Modifica i filtri" (mai schermo bianco)
- caricamento: scheletro delle card, `role="status"` + `aria-live="polite"`; letture al piu' due alla volta
- errore: `role="alert"`, discriminato sul problem-type `urn:cruscottocsr:problem:*` (403 accesso negato; 503 capacita'
  esaurita, ritentata rispettando Retry-After; 504 tempo scaduto; 401/419 sessione)

## Note WCAG 2.2 (residuo manuale DICHIARATO)

- Meccanizzato a valle (step7/step8): tab-order, focus sul titolo dopo il cambio di route, focus-trap di pannello e
  drawer, tabella equivalente di ogni grafico, axe.
- RESIDUO umano da verificare qui: ordine di lettura, didascalie dei grafici, etichette comprensibili, contrasto della
  resa finale (il low-fi non fa fede sul colore; fa fede il prototipo approvato).
- RESIDUO umano: dimensione dei bersagli (WCAG 2.5.8) dei link "Apri nell'elenco" nelle celle (minimo 24 px nel kit) e loro allineamento a destra nelle celle numeriche.

## Punti aperti che toccano questo flusso

- OP-FE-04: risolto (ultimo dato sincronizzato nella barra dei filtri).
- OP-FE-05 (riscritto il 13/10/2026): pagate, da pagare e importo pagato SIGC hanno la stessa fonte, gli importi della
  domanda (flusso ASR2-20); i pagamenti totali di TX-0002 sono lordi (elenchi di liquidazione), il pagato netto di TX-0011
  ne toglie le rettifiche; il decretato viene dagli elenchi di liquidazione. Resta da confermare con ARSIAL quale fonte fa
  fede per il pagato a regime.
- OP-FE-06 (risolto in parte): dopo il login si torna alla pagina con i filtri (/auth/login?ritorno=, D-11 Rev. 9 del
  backend); si perdono solo le scelte salvate nella cronologia del browser (anno della tabella delle domande, vista
  delle card del dettaglio).
- OP-FE-09: profili misti (P4 con un profilo regionale): il report e' ADA, l'elenco aperto dal link e' regionale.
- OP-FE-07: gerarchia intervento-OS-OG-OP assente dai DTO (raggruppamento per famiglia nel frattempo).

## Revisioni del 31/10/2026 (MIN-20261031, scelte dell'utente del 01/11/2026)

### Natura delle card col filtro SIGC

| pagina | elementi | natura |
|---|---|---|
| /finanziario | KPI dotazione, impegnato, pagato e loro percentuali, Domande presentate | misto |
| /finanziario | Avanzamento per intervento, Dotazione per famiglia | misto (per intervento) |
| /finanziario | Domande SIGC, Importi SIGC | solo SIGC: non pertinenti con NO SIGC |
| /finanziario/interventi/:codice | tutta la pagina | nessun filtro (F5): pill col tipo dell'intervento |

### Modifiche del flusso

- R03: sei box nella panoramica (impegnato e sua percentuale dalla stessa lettura di TX-0002, con "di cui stimato"), griglia
  3 x 2 a coppie per colonna.
- R13: Importi SIGC a due barre impilate (forma B, scelta dell'utente del 01/11/2026 fra A barre affiancate, B e C ponte):
  vale per panoramica, pagina SIGC e scheda SIGC del dettaglio.
- R16: via "(flusso ASR2-20)" dalle didascalie delle card SIGC.
- Dettaglio: testata col tipo dell'intervento al posto del contributo ambientale (R14, F5), niente lettura di TX-0002; R15
  "Avanzamento rispetto ai pagamenti effettuati"; rettifiche nella Sintesi e in Tutte le voci (R08); impegnato con la parte
  stimata; stanziato dai bandi.
- Revisione dell'11/11/2026 (note di Leonardo del 10/11/2026, scelte dell'utente): gauge del dettaglio "Avanzamento dei pagamenti rispetto alla dotazione"
  (dotazione al centro, percentuale e importo dei pagamenti netti accanto all'arco); "Dalla dotazione al residuo" a due barre
  impilate (Dotazione = pagamenti netti + residuo sui pagamenti; Pagamenti lordi = pagamenti netti + rettifiche) al posto della
  cascata: il disegno di Leonardo (lordi + residuo) supererebbe la dotazione dell'importo delle rettifiche.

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

## Revisioni del 04/11/2026 (secondo feedback di Leonardo/Deloitte, decisioni dell'utente)

- Importi SIGC (Panoramica e dettaglio dell'intervento): un'etichetta che non entra nel suo segmento esce accanto, a destra della barra se il segmento e' l'ultimo, sopra il segmento negli altri casi.

## Revisioni dell'11/11/2026 dopo la review step9 (passata 1)

- la fonte del gauge del dettaglio dice "pagamenti al netto delle rettifiche" (resta nel PNG); al centro
  la dotazione con la parola "dotazione"; il sottotitolo di "Dalla dotazione al residuo" dice come sono fatte le barre disegnate
  ("Dotazione; pagamenti lordi" se intere, nessuno se il grafico non si disegna); le barre intere non hanno la quota "(100 %)";
  la scheda Domande del dettaglio ha le tabelle compatte come la pagina Domande e importi.

## Revisioni del 18/11/2026 (note di revisione del 17/11/2026, scelte dell'utente del 18/11/2026)

- Punto 1, pannello dei filtri: "Azzera" toglie subito tutti i filtri (come nell'elenco operativo), senza nota accanto ai
  bottoni; per scegliere filtri nuovi resta il bottone di applicazione. Vale per tutti gli ambiti (pannello comune).
- Punto 7, Domande SIGC: voci esclusive dagli importi della domanda (D-09 Rev. 4 del backend): pagate (pagato almeno pari
  all'ammesso), pagate parzialmente (pagato maggiore di zero e minore dell'ammesso), da pagare (ammesse e non pagate), senza
  importi, ammesso e pagato a zero; sommano alle presentate. Il sottotitolo non dice piu' che pagate e da pagare si
  sovrappongono. Lo stesso nella scheda SIGC del dettaglio dell'intervento.
- Punto 8, Dotazione per famiglia di intervento: esce "Per obiettivo quando il backend esporra' la gerarchia (OP-FE-07)".
- Review step9 del 18/11/2026 (J-02): il titolo del grafico e' "Domande SIGC: presentate e stato di pagamento" (prima
  "presentate, pagate e da pagare", che nominava tre voci su sei); la fonte dice "importi della domanda" come la pagina SIGC.

## Revisioni del 10/12/2026 (richiesta dell'utente)

- Menu: la voce "Riserva di efficacia" diventa "SIGC: riserva di efficacia" (titolo della pagina invariato). Il 15/12/2026, su richiesta dell utente, "riserva" ha l iniziale minuscola.

## Revisioni del 24/12/2026 (riunione del 18/12/2026 e mail del 14/12/2026, scelte D3, D4 e D7 dell'utente del 24/12/2026)

Fonti: mail di Deloitte del 18/12/2026 (riepilogo della riunione), mail di Deloitte / Regione Lazio del 14/12/2026 (R5),
piano `lavori/revisioni-cruscotto/2026-12-24-revisioni-riunione-18-12/PIANO-REVISIONI-24122026.md`. Backend: D-15..D-18 di
finanziario (da approvare insieme a queste bozze).

### Pannello dei filtri (kit, tutti gli ambiti che usano il pannello del programma)

- **Famiglia di intervento (F1, scelta D3)**: nel gruppo Intervento le voci sono raggruppate per famiglia (prefisso del
  codice: SRA, SRB, SRC, SRD, SRE, SRG, SRH); in testa a ogni famiglia la casella "Tutta la famiglia SRA (n interventi)"
  sceglie o toglie tutti i suoi interventi, con lo stato misto se ne e' scelta solo una parte. Nessun parametro nuovo: la
  scelta resta intervento=..., quindi vale per tutte le pagine, i file e il drill-down verso l'elenco, senza toccare il
  backend. La ricerca filtra anche le famiglie. Nota nel pannello: la famiglia non coincide con SIGC / NO SIGC.
- **Barra**: con tutti gli interventi di una famiglia un solo chip "Famiglia SRA: tutti gli interventi (n)", la cui x li
  toglie tutti; con una parte restano i chip dei singoli interventi.
- Il gruppo e il chip valgono dove c'e' il pannello comune (finanziario, fisico, istituzionale, procedurale); l'elenco
  operativo ha il suo pannello (filone elenco).

### Filtro "Anno di raccolta" (R5, scelta D7; D-15 del backend): solo nel finanziario

- Gruppo nuovo del pannello del finanziario, dopo l'azione portante: chip degli anni di TX-0001 (anniRaccolta), piu' anni in
  alternativa; parametro `anno` nell'indirizzo, conservato fra le pagine del finanziario.
- Anno = campagna della domanda; per le domande di sostegno NO SIGC l'anno di rilascio. Filtra domande, importi delle
  domande, pagamenti e impegnato (il 2027 ha solo la stima). Non filtra i dati di programma: dotazione, quote FEASR, top-up,
  stanziato del periodo, che dicono "non dipende dall'anno".
- Con un anno scelto residui, rettifiche e pagamenti al netto delle rettifiche sono "non calcolabile con il filtro anno"
  (il motivo del backend), anche nei file. Nella panoramica: "Impegnato sulla dotazione" e "Pagato lordo sulla dotazione"
  non calcolabili, la dotazione del periodo.
- La riserva di efficacia non usa il filtro (ha il suo anno n): la pagina lo dice se nell'indirizzo c'e' un anno.
- Il dettaglio dell'intervento resta senza filtri (F5): mostra tutto il periodo.
- Drill-down verso l'elenco operativo: l'anno scelto passa come `anno` (parametro gia' dell'elenco); se il link porta gia'
  un anno (cella di un anno), vale quello della cella.

### Dettaglio dell'intervento

- "Domande per anno di raccolta" (TX-0008, D-16): barre impilate per classe di annualita' (1a, 2a, 3a, 4a, 5a e oltre, non
  classificate, "NO SIGC: domanda unica"), interruttore "Presentate | Con pagamento", tabella equivalente con presentate, con
  pagamento, richiesto, ammesso e pagato. Il link elenco-anno-intervento porta l'annualita' col numero (parametro dell'elenco
  operativo aggiunto dal filone elenco).
- "Tutte le voci": top-up della dotazione, impegnato di cui top-up e di cui trascinamenti, pagamenti lordi per quota (FEASR,
  nazionale, regionale) e di cui top-up, aiuti regionali aggiuntivi e trascinamenti (D-18), poi le azioni dell'intervento
  (D-17). Ogni voce assente col suo motivo (fonte non attiva finche' il filone dati non carica la fonte).

### Panoramica

- Box dell'impegnato: "di cui stimato" e "di cui trascinamenti" (D-18).
- Il resto invariato; la treemap "Dotazione per famiglia" resta il raggruppamento per famiglia della dotazione.

### Correzione della review step9 del 24/12/2026 (D1/D2/D3, scelte dell'utente delle 14:37:17Z)

- **D2, box "Impegnato sulla dotazione"**: impegnato senza top-up sulla dotazione (impegnato meno impegnato di cui
  top-up), la stessa regola della pagina Dotazione e avanzamento e del residuo sugli impegni. Con top-up nella selezione
  il box dice "il top-up ha una dotazione sua, non conta sulla dotazione"; senza top-up nessuna nota.
- **D3, card "Avanzamento per intervento" col filtro anno**: niente grafico e il motivo del box "Pagato lordo sulla
  dotazione": "non calcolabile con il filtro anno: la dotazione e' dell'intero periodo"; sotto la tabella dei valori
  disponibili per intervento (dotazione, pagato lordo degli anni scelti) con "non calcolabile con il filtro anno" nella
  colonna del rapporto.
- **D1, dettaglio dell'intervento**: nella tabella equivalente di "Domande per anno di raccolta" la cella "Non
  classificate" ha la nota "non apribile nell'elenco: l'elenco non ha un filtro esatto per le domande senza numero di annualita'" al posto del link.
- **J16, dettaglio dell'intervento**: la vista Tabella di "Domande per anno di raccolta" ha anche la tabella "Domande e
  importi per anno di raccolta e annualita'" (presentate, con pagamento, richiesto, ammesso e pagato per anno e voce).
