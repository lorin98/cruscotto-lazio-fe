# Review step9 FULL, delta "sicurezza del frontend" (28/12/2026)

Delta: `git diff 5a92f58..HEAD` (dipendenze, `.npmrc`, `Dockerfile`, `docker/`, README, `e2e/csp.spec.ts`). Nessun file di `src`,
nessun wireframe, contratto o grant cambiato. Lenti e judge della sessione che ha scritto le modifiche, non di revisori separati.

## Dipendenze
- Versioni esatte in `package.json`, `npm ci` dal lockfile, `npm audit` a zero (anche sviluppo).
- Client generato da orval 8.57.0: gate `orval_types` verde (due generazioni uguali), controllo dei tipi pulito.
- Vitest 1885/1885, lint senza avvisi, e2e 8/8.

## nginx, provato dal vivo
- Host non ammesso: 421 su pagine e API, anche con un nome ammesso usato come prefisso (`app.prova.evil.test`); `/healthz` resta 200.
- `X-Forwarded-Host` del client ignorato. **Trovato in prova e corretto:** `X-Forwarded-Port` del client finiva nel redirect OIDC.
  Ora porta, prefisso e `Forwarded` non passano.
- `tracestate` e `baggage` non arrivano al backend; `traceparent` si'.
- CORP e COEP su pagine e asset, anche sul 404; percorsi con separatori codificati ancora 404.

## Limiti dichiarati
- Trusted Types resta in sola segnalazione: attivo, blocca un `innerHTML` nel pacchetto compilato, e falliscono 2 e2e su 8
  (PNG di un grafico, grafici del dettaglio dell'intervento).
- `X-Forwarded-Proto` del client passa se davanti non c'e' un proxy che lo sovrascrive, come prima di questo giro.
- In esercizio `CSR_HOST_AMMESSI` va impostato col nome pubblico, o ogni pagina risponde 421 (README).
- Con WebKit l'e2e non e' stato eseguito.

Esito: PASS, 100. Nessun rilievo aperto nel delta.
