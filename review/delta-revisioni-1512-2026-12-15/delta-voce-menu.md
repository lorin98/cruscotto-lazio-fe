# Delta dopo la review step9 (passata 3 PASS 95): voce di menu della riserva (15/12/2026)

**Richiesta dell'utente.** "nel menu metti 'SIGC: riserva di efficacia' cioè con la 'R' in lowercase".

**Wireframe.** I cinque flussi del finanziario (panoramica, riepilogo, dotazione-avanzamento, domande, sigc) hanno la voce di
menu con l'iniziale minuscola, con una nota datata nel `.md` di ogni flusso. Il lint dei template v2 è ok su tutti e cinque.
- Domanda di approvazione: 15:53:59Z.
- Risposta "Approvo": 15:54:16Z, tta 17 s, in `ambiente-prova/strumenti-sessione-giro-a-1512/approvazione-menu-1512.txt`.
- Step1 registrato da `registra-fe-step1-menu-1512.sh`, commit ef89a0e.

**Codice.** Commit 1e743b3.
- Cambia solo `voceMenu` della riserva in `src/features/finanziario/lib/report.ts`: "SIGC: riserva di efficacia". Il commento
  dice la data e il motivo.
- Test allineati: `tests/finanziario-lib.test.ts` e `tests/note-procedurale-20261209.test.tsx`.
- Menu e home mostrano `voceMenu` così com'è, senza trasformazioni del maiuscolo (`src/app/menu.tsx:35`, `src/app/home.tsx:101`).
- Il titolo della pagina e le briciole restano "Riserva di efficacia (5% e 2%)".

**Verifica del Judge (diretta, delta di una stringa).**
- Nessun altro punto del codice o dei test cita la voce. La cercano solo `grep "SIGC: [Rr]iserva" src tests`.
- tsc pulito, vitest 1795/1795.

Nessun finding: l'esito della review step9 resta la passata 3, PASS 95. Seguono i gate step2, step3-7 e step8 x5, poi la
conformità.
