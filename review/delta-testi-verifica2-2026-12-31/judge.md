# Review step9 FULL, delta "testi dalla seconda verifica indipendente del Word" (31/12/2026)

Delta: `git diff b3a4d2f..HEAD -- src tests wireframes`. Feature col codice: finanziario, elenco-operativo, procedurale e
fisico. Istituzionale solo rigata, perche' tema.css e' in `shared`.

Origine: la seconda verifica indipendente del Word delle evidenze ha trovato difetti di testo dell'app visibili nelle foto:
tre lettori nuovi in sola lettura (`lavori/revisioni-cruscotto/2026-12-31-correzioni-word-evidenze/VERIFICA-INDIPENDENTE.md`,
sezione della seconda verifica). L'utente ha scelto "Correggo ora".

Backend invariato (ec380443): contratto, handover e pin non cambiano. Nessuna regola di calcolo, API o dipendenza toccata.

Approvazione dei sei wireframe (`APPROVAZIONE.md`, lint wireframe-v2 pass): 11:08:27Z, tta 45.

Lenti (fedelta' al wireframe, architettura FSD, accessibilita', antagonista) e judge: tutte della sessione che ha scritto il
codice, non di revisori separati.

## Fedelta' al wireframe

- Fisico superfici:
  - la nota del pannello non nomina piu' il permesso (csr.tx-0018.read) ne' il campo "anni";
  - "KPI" diventa "gli indicatori";
  - TX-0060 resta come riferimento della fonte, come in tutta l'app.
- Procedurale:
  - "nessuna determina valida" al posto di "nessuna determina aperta" in criteri, grafici, stati e panoramica;
  - "determina attuale" al posto di "determina corrente" nella fonte delle Domande ammesse e nella nota delle ammesse;
  - la nota dell'anno senza "anniRaccolta";
  - il titolo "Determine valide, dalla più recente" con la classe `ui-titolo-sezione`.
- Finanziario avanzamento:
  - "l'eccedenza può essere coperta da top-up e risorse regionali; dotazione top-up degli interventi selezionati n";
  - "L'impegnato comprende n di top-up, fuori dalla dotazione: la dotazione residua si calcola senza il top-up".

  Il testo del codice perde "(Allegato V del PSP)", come nel wireframe approvato: l'Allegato V e' la fonte della dotazione
  top-up, non del top-up compreso nell'impegnato.
- Elenco operativo, scheda Determine: importi assenti "non indicato nella determina", come la pagina Determine del procedurale.
- Resta "nessuna determina aperta" nell'anteprima dell'elenco delle domande: il wireframe domande non e' cambiato e la riga non
  era fra i rilievi.

## Architettura

- `cellaImportoDetermina` e `NON_INDICATO_NELLA_DETERMINA` in `features/elenco-operativo/lib/formato.ts`, funzioni pure.
  Un'assenza con un motivo diverso da NON_VALORIZZATO resta quella di `cellaImporto`.
- `shared/ui/tema.css`:
  - `.ui-titolo-sezione` (1,35rem, piu' piccolo dell'h1 a 1,85rem);
  - campo di ricerca delle tabelle con `min-width: min(100%, 26rem)`, che non sfora sugli schermi stretti.
- Nessuna dipendenza nuova; i file restano LF.

## Accessibilita'

- Il titolo resta un h2 con l'id della sezione (aria-labelledby invariato); cambia solo la dimensione.
- Testi in parole, senza nomi tecnici di permessi o campi.
- axe: 0 violazioni su 143 run per tutte e cinque le feature.

## Antagonista

- Giro di 24 pagine nel browser, dettagli compresi: nessun `pageerror` ne' errore catturato. L'unico 404 e' quello solito del
  login di Keycloak, prima delle pagine.
- Test aggiornati e nuovi:
  - importi assenti della scheda Determine (tre celle "non indicato nella determina", nessun "non valorizzato");
  - classe e regola CSS del titolo;
  - testi nuovi di note, voci e caselle del procedurale e del finanziario.
- tsc ed eslint puliti; vitest 1888/1888.

## Gate

- Gate step2 e step3-7 PASS: `ambiente-prova/log/fe-gate-step2-3112-e-<feature>.out` e `fe-gate-step3-7-3112-e-<feature>.out`
  per finanziario, elenco-operativo, fisico e procedurale.
- Gate step8 11/11 per le cinque feature dopo l'ultimo commit di codice (`ambiente-prova/log/fe-gate-step8-3112-e.out`):
  - vitest 1888 verdi;
  - copertura L90,39 S90,53 F91,34 B83,32;
  - axe 0.

Passata 1: nessun finding aperto, punteggio 100.
