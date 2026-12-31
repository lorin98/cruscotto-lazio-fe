# Review step9 FULL, delta "verifica indipendente del Word" (31/12/2026)

Delta: `git diff 7a9e3f2..HEAD -- src tests wireframes`. Feature: finanziario, elenco-operativo, procedurale (codice);
fisico e istituzionale solo rigate (A2 e A3 toccano `shared`).

Origine: la verifica indipendente del Word delle evidenze (tre agenti in sola lettura, `lavori/revisioni-cruscotto/
2026-12-31-correzioni-word-evidenze/VERIFICA-INDIPENDENTE.md`) ha trovato, oltre ai difetti delle foto, cinque difetti dell'app
(A1-A5). L'utente ha scelto "Bug chiari ora" per A1-A3 e ha approvato le bozze di A4 e A5. Rifacendo le foto sono emersi altri
due difetti, corretti nello stesso giro:
- il refuso "e quella" nella frase di A4;
- l'errore a runtime di A5 sulla pagina Dotazione e spesa.

Backend invariato (ec380443): contratto, handover e pin non cambiano.

Approvazioni dei wireframe (`APPROVAZIONE.md`, lint wireframe-v2 pass):
- A4 e A5: 09:35:03Z, tta 39;
- refuso di A4: 10:18:42Z, tta 134.

Lenti (fedelta' al wireframe, architettura FSD, accessibilita', antagonista) e judge: tutte della sessione che ha scritto il
codice, non di revisori separati.

## Fedelta' al wireframe

- A4, scheda Determine:
  - didascalia "Determine valide della domanda, dalla più recente";
  - frase "la determina attuale è quella da cui la domanda prende lo stato area programmazione e il comparto";
  - stesse parole della pagina Determine del procedurale (P8);
  - le accentate del wireframe ("piu'", "e'") diventano "più" ed "è".
- A5:
  - nel grafico per intervento dotazione, impegnato e pagamenti sono a tinta unita, il tratteggio resta solo sul top-up e il
    puntinato sui trascinamenti;
  - nella ciambella le quote FEASR e non FEASR sono a tinta unita, il top-up tratteggiato.

## Architettura

- A1 (`features/finanziario/lib/grafici/avanzamento.ts`): nel diagramma dei flussi un nodo da cui il flusso parte soltanto
  ("Oltre la dotazione") vale quanto esce. Prima valeva quanto entra, cioe' 0, e l'etichetta diceva "0,00 €".
- A2 (`shared/lib/grafici/primitive.ts`, `forme.ts`):
  - il cursore dello zoom sulle categorie sta sopra la legenda (`CURSORE_IN_BASSO`: bottom 46, altezza 16);
  - la griglia lascia 78 px sotto, solo quando il cursore c'e'.

  In ECharts 6 legenda e cursore stavano tutti e due in fondo e si sovrapponevano.
- A3 (`shared/ui/tema.css`): le caselle dei pannelli non si restringono accanto alle etichette lunghe.
- A5:
  - `SENZA_MOTIVO = { symbol: 'none' }` in `lib/grafici/spesa.ts`, usato anche dalla ciambella;
  - prima era la stringa `'none'`, che con `aria.decal` acceso manda ECharts in errore ("Cannot create property 'dirty' on
    string 'none'"): la pagina Dotazione e spesa mostrava "Errore nella pagina";
  - i test unitari non disegnano il grafico, quindi l'errore si e' visto solo nel browser, rifacendo le foto.

## Accessibilita'

- A5 lascia acceso `aria.decal`: le serie che contano (top-up, trascinamenti) restano distinte anche senza colore. Le serie di
  base sono distinte dal colore e dalla tabella equivalente.
- A2: il cursore non copre piu' la legenda e le etichette dell'asse restano leggibili.
- A4: testi in parole, nessun termine tecnico.

## Antagonista

- Foto dell'app locale a scala 2, dopo ogni correzione:
  - A1: "Oltre la dotazione 22,2 M€" per SRA03;
  - A2: cursore fra etichette dell'asse e legenda, nella panoramica del procedurale;
  - A4: frase con "è";
  - A5: pagina Dotazione e spesa disegnata, quote a tinta unita.
- Giro di tutte le 28 pagine dell'app nel browser, dettagli compresi: nessun errore a runtime (`pageerror` o errore catturato
  dal router).
- Test che falliscono col difetto di prima:
  - etichetta del nodo "Oltre la dotazione" (A1);
  - cursore e griglia con e senza zoom (A2);
  - motivo vuoto come oggetto e non come stringa (A5);
  - testi di A4.

## Gate

- Gate step2 e step3-7 PASS:
  - elenco-operativo: `ambiente-prova/log/fe-gate-step2-3112-c.out` e `fe-gate-step3-7-3112-c.out`;
  - finanziario: `fe-gate-step2-3112-d.out` e `fe-gate-step3-7-3112-d.out`;
  - procedurale: `fe-gate-step2-3112-b.out` e `fe-gate-step3-7-3112-b.out`.
- Gate step8 11/11 per le cinque feature dopo l'ultimo commit di codice: `ambiente-prova/log/fe-gate-step8-3112-d.out`.

Passata 1: nessun finding aperto, punteggio 100.
