# Review step9 FULL del frontend, delta "due profili" (28/12/2026)

**Repo:** `C:/Users/lorin/Desktop/Lorenzo/sian-ng/progetti/arsial/arsial-cruscotto/cruscotto-lazio-fe`.
**Perimetro:** `git diff 8252f02 HEAD` (circa 50 file: mock `src/shared/api/mock/fixtures/auth-status.json`, test, commenti),
più `handover/authz-catalog.json` e `specs/authz-catalog.json` non ancora committati (copie di quello del backend).
**Intensità:** FULL, perché le feature hanno authz e scoping. Feature: finanziario, elenco-operativo, fisico, istituzionale, procedurale.

**Riferimenti**
- Catalogo rev. 5: `../cruscotto-lazio-be/authz-catalog.json`; scenari `../cruscotto-lazio-be/acceptance/<slice>-scenarios.json`.
- Requisiti: `../cruscotto-lazio-spec/reqpack` (pack 1.6.0, decisioni MIN-20261228, DP-01 e seguenti).
- Uiplan: `uiplan.json` e `plan/<feature>/uiplan.json`. Route: `route-manifest.json`, `plan/<feature>/route-manifest.json`, `src/app/route-table.json`.

**Modello approvato dall'utente (non è un finding):** i profili passano da sette a due, `consultazione` e `caricamento`, con le
stesse 56 letture e nessuna scrittura; `sistema-acquisizione` è un'utenza tecnica. Il codice del perimetro ADA resta ma è
inattivo (DP-05). La pagina "Caricamenti" e il caricamento Excel sono la fase 2, fuori perimetro.

**Da valutare:** residui dei sette profili che cambiano un comportamento; grant del codice assenti dal catalogo o viceversa;
mock diverso dal catalogo; test indeboliti o che non possono fallire; commenti falsi; cose che un utente `consultazione` o
`caricamento` vede e che gli danno 403.

**Regole:** sola lettura, nessuna modifica ai file, niente suite completa, niente build (altri gate girano sullo stesso repo).
Niente rete esterna. Ogni finding: severità (CRITICO, MAGGIORE, MINORE, COSMETICO), `file:riga`, prova, correzione. Segnala solo
ciò che hai verificato; zero finding è un esito valido.
