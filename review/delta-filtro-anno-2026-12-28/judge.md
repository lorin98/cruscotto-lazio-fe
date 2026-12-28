# Review step9 FULL, delta "filtro anno in tutti gli ambiti" (28/12/2026)

Delta: `git diff fb17848..HEAD`. Feature: procedurale, fisico, istituzionale (solo la nota del pannello), entities/filtri.
Wireframe dei sette flussi approvati dall'utente il 28/12/2026 alle 16:18:45Z (tta 257), con impronte uguali alle bozze.
Backend sigillato a ec380443: contratti di procedurale e fisico dall'handover.

Lenti (fedelta' ai wireframe, architettura FSD, accessibilita', antagonista) e judge: tutte della sessione che ha scritto il
codice, non di revisori separati.

## Fedelta' ai wireframe

- procedurale/panoramica:
  - il gruppo "Anno di raccolta" a caselle, con le voci di TX-0024 `anniRaccolta` e la nota del wireframe parola per parola,
    sta prima dello stato;
  - un chip per anno, fra il programma e lo stato;
  - l'anno va in tutte le letture e nei file.
- procedurale/stati:
  - con `motivoNonRilasciate` il KPI "Di cui non rilasciate" vale 0 e dice "con il filtro Anno di raccolta non si contano:
    non hanno l'anno";
  - nella tabella la parte non rilasciata e' 0 (In compilazione 0, come la risposta del backend);
  - i link verso l'elenco portano l'anno.
- Link dello uiplan: i 18 link verso l'elenco hanno `anno` in coda alla query, gli 8 link interni prima dello stato;
  `LINK_ELENCO` coincide con lo uiplan (controllo per id).
- fisico/superfici:
  - Anno di raccolta a caselle con le voci di TX-0060 `anni`, che restano tutte anche con anni scelti;
  - KPI, barre per intervento e verifica incrociata dell'anno piu' recente fra quelli scelti che ha superfici;
  - la serie mostra gli anni scelti, e con un solo anno non si disegna ("scegli più anni o togli il filtro Anno di raccolta
    per vedere la serie");
  - la mini linea dell'anteprima segue la stessa regola, col testo del wireframe;
  - clic su un punto: filtro su quell'anno;
  - un indirizzo salvato con `campagna=` apre la pagina senza filtro.
- fisico/output-regionale e fisico/unit-amount, istituzionale/verifica-smp-sigc e verifica-smp-non-sigc: la nota del pannello
  del wireframe, prima di Azzera.

## Architettura

- Il codice comune sta in entities/filtri: `GruppoAnnoRaccolta` e la lib dell'anno. Le due feature lo importano, nessuna importa
  l'altra. La nota sull'anno e' una prop facoltativa del pannello comune.
- Le regole sono nella lib e senza React: `campagnaDiRiferimento`, `esitoSuperfici`, `graficoPerCampagna`, `kpiDegliStati`,
  `indirizzoElenco`.
- Il contratto viene dai tipi generati da orval. `contratto.ts` del procedurale verifica a compile time che criteri e DTO
  coincidano.

## Accessibilita'

- Le caselle hanno un'etichetta e il gruppo ha un titolo. Ogni chip ha il nome accessibile "Togli il filtro Anno di raccolta
  2025".
- axe senza violazioni sul pannello delle superfici, test di componente esistente con le caselle nuove.
- Le foto del 28/12 a 1600 px (pannelli a 2000 px di altezza) mostrano gruppi e note leggibili.

## Antagonista

- Un anno scelto che TX-0060 o TX-0024 non hanno resta fra le voci, cosi' si puo' togliere. Senza i valori il gruppo dice
  "Anni di raccolta non disponibili".
- Con piu' anni e l'anno piu' recente senza superfici, la pagina mostra quello piu' recente fra gli scelti che ne ha, e non lo
  stato vuoto (test di lib).
- Nella fixture del procedurale le domande hanno l'anno e le non rilasciate no, come nel backend. Test di pagina su panoramica
  (pannello, letture, chip) e stati (KPI, tabella, link).
- Verifica sull'app locale col backend vero (PG locale, dati simulati): le 62 foto "dopo" del documento delle evidenze rifatte
  e confrontate pixel per pixel con quelle consegnate. 35 ritagli identici, uno identico dopo averlo ritagliato come allora, due
  diversi di sotto-pixel. Nelle pagine cambiano solo il nome dell'utente in testata (giro dei due profili) e il sottotitolo della
  serie per campagna delle superfici (questo giro). Nessuna regressione.
- vitest 1885/1885, tsc ed eslint puliti.

## Finanziario ed elenco operativo

Il giro tocca il codice comune di entities/filtri: un componente nuovo e una prop facoltativa del pannello comune. Le due
feature non usano nessuno dei due e la prop, se assente, non cambia nulla. Il pannello del finanziario ha un suo gruppo
locale con lo stesso nome, a chip (D-15), che non e' stato toccato (`git diff fb17848..HEAD -- src/features/finanziario` vuoto). Per conformita' sono state riaperte da step8 e hanno
rifatto il gate: 11/11 x2 (`ambiente-prova/log/fe-gate-step8-2812-anno-2.out`). Le loro foto nel documento delle evidenze,
rifatte e confrontate, sono identiche a parte il nome dell'utente in testata.

Passata 1: nessun finding aperto, punteggio 100.
