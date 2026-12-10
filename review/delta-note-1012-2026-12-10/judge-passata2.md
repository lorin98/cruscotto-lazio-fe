# Judge, review step9 FULL passata 2 mirata (10/12/2026, 15:09)

Perimetro: `git diff a751fe9 8daa47a` (correzioni di J1-J24; J2 e J8 rinviati per procedura). Verifica di un revisore
indipendente in `verifica-passata2.json`: 20 J CHIUSI, 2 APERTI (J16 MINORE: la regola della differenza nel riepilogo solo nel
nome accessibile della colonna; J21 COSMETICO: il test non usava il vero Azzera), 6 nuovi. Il kit condiviso non cambia per
finanziario, fisico, istituzionale ed elenco (asse con un solo argomento identico; la prop `nota` la passa solo `CardArea`).

## Finding accettati (tutti corretti nello stesso giro)
| id | severita' | finding | correzione |
|----|-----------|---------|------------|
| J16 | MINORE | regola della differenza non visibile nel riepilogo | `NOTA_DIFFERENZA` in una riga sotto la tabella del riepilogo |
| J21 | COSMETICO | il test F1 non provava il vero Azzera | il test apre il pannello e preme Azzera con `?intervento=SRA01` (Azzera non tocca il filtro SIGC) |
| N1 | MINORE | la colonna temporanea dell'altro stato (correzione di X5) contraddice il wireframe approvato (`stati.md`: dal 10/12 gli altri stati non hanno colonne) e la nota "non ha una colonna" | colonna tolta (torna il comportamento approvato); X5 si chiude dicendo nella nota che il numero per intervento e' nell'anteprima della riga (che elenca anche gli altri stati) e nei file; `domandeAltroStato` tolta |
| N2 | MINORE | i test di J7 e J17 provavano funzione e componente, non le pagine | test di pagina: dettaglio senza differenza, panoramica con la differenza; J17 riscritto sulla tabella senza colonna |
| N3 | COSMETICO | test di J1 asimmetrico | entrambi i grant e le due azioni, in visibility e azioni di tutte le rotte |
| N4 | COSMETICO | commento della prop `nota` superato | aggiornato (solo vista Grafico, anche nel PNG) |
| N5 | COSMETICO | regola della differenza ricopiata nella fonte di `CardAmmesse` | la fonte usa `NOTA_DIFFERENZA` |
| N6 | COSMETICO | l'anteprima del riepilogo separava la differenza, il wireframe approvato la vuole dentro "Contributo ammesso" | di nuovo dentro, "(differenza: ...)" coi due punti (niente accordo sbagliato con "non valorizzato") |

Nessun finding contestato. Residuo dichiarato: il `plan/procedurale/route-manifest.json` committato ha ancora le sottofasi
finche' il gate step3-7 non lo riproietta (dopo l'handover-refresh, J2): prima di registrare step8 e step9 `check-ui-authz` deve
dare pass.

Punteggio meccanico (`review-score.sh FULL`, `findings-passata2.json`): 0 CRITICO, 0 MAGGIORE, 3 MINORE, 5 COSMETICO,
**score 86, verdict pass**.
