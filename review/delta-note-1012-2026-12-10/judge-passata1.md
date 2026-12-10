# Judge, review step9 FULL passata 1 (10/12/2026)

Pool: `lente-V-passata1.json` (10), `lente-H-passata1.json` (11), `lente-A-passata1.json` (5), `antagonista-passata1.json` (9).
Gate non declassabile (punto 2 dello step9): la lente V ha proiettato la route-table come lo step6 e `check-ui-authz` da'
`visibility_drift` su `/procedurale/interventi/:codice`; il `route-manifest` committato del procedurale ha ancora la rotta delle
sottofasi. E' **CRITICO non declassabile** (J1) anche se oggi nessun profilo del catalogo ha 0031/0032 senza 0024.

Accorpamenti: J1 = V1+H1+A1+A2+H2; J2 = V2+H3+X6; J6 = V6+X1 (l'antagonista corregge V6: le dieci voci di RF025 arrivano a 0,
non null, quindi oggi si disegnano dieci barre vuote); J10 = H5+V9; J16 = X4+X7; J20 = H10+A4.

Parti respinte (criterio di accuratezza): in J14 il "formato compatto" dell'asse (conteggi al piu' migliaia, il kit non ha un
formato compatto dei conteggi); in J20 `FONTI.SOTTOFASI_DOMANDA` (valore dell'enum del contratto, la traduzione resta); in J23
il maiuscolo di pannello e chip (lo vuole il wireframe approvato: etichette del grafico in minuscolo, descrizioni del backend
nel pannello). J8 accettato ma rinviato: il wireframe approvato si corregge solo con una nuova approvazione.

Finding accettati: `findings-passata1.json` (24). `review-score.sh FULL`: 1 CRITICO, 0 MAGGIORE, 16 MINORE, 7 COSMETICO,
**score 5, verdict fail**. Correzioni di tutti tranne J8 (rinviato) e J2 (procedura: handover-refresh dopo il sigillo del
backend), poi passata 2 mirata.
