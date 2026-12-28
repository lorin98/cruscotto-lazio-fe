# =============================================================================
# Immagine del frontend del Cruscotto CSR: si costruisce con Node, si serve con nginx
# =============================================================================
# Modellata sui Dockerfile di fascazieterr-fe e terreni-silenti-fe: stessa immagine
# nginx non privilegiata (uid 101, porta 8080), pinnata per digest.
#
# Si costruisce con un `docker build` NUDO dalla radice del repository: niente
# --build-arg, niente --secret, niente funzioni di BuildKit.
#   docker build -t cruscotto-csr-fe .
#
# Topologia: un'origine sola per il browser. Questa immagine serve la SPA E inoltra
# /api e /auth al backend (BFF), come fa il dev server con `npm run dev:be`: cookie di
# sessione, redirect OIDC e controllo dell'origine restano sulla stessa origine.
# L'indirizzo del backend si sceglie a RUNTIME con CSR_BE_UPSTREAM
# (predefinito http://csr-be:8080, il nome del container sulla rete Docker); nginx lo
# risolve all'avvio, quindi il backend deve essere gia' raggiungibile.
# Gli host ammessi si scelgono a runtime con CSR_HOST_AMMESSI (predefinito localhost e 127.0.0.1).
#   docker run --rm --network csr-rete -p 127.0.0.1:8088:8080 cruscotto-csr-fe
# =============================================================================

# ---- Fase 1: build della SPA ------------------------------------------------
# Node 24: package.json richiede ^24.15.0 e .npmrc ha engine-strict (npm ci fallisce
# con una versione diversa). 24.21.0 e' la versione delle postazioni.
FROM node:24.21.0-bookworm-slim@sha256:d6aa754f16b3197301076f047b5def2f02ea1dbbc2ca920407d46d7ec7f87b20 AS build
WORKDIR /app

# Prima i manifest: il livello delle dipendenze si riusa finche' non cambiano.
COPY package.json package-lock.json .npmrc ./
RUN npm ci --no-audit --no-fund

# Il client delle API (src/shared/api/generated) non e' versionato: si genera da specs/
# con orval, come fa `npm run api:generate` sulle postazioni, prima della build.
COPY . .
RUN npm run api:generate && npm run build

# ---- Fase 2: nginx statico, NON privilegiato ---------------------------------
FROM nginxinc/nginx-unprivileged:1.31.7-alpine-slim@sha256:a8cb0f33d51fa107c96fd2bd3a71aaf564ec131e9d2bdf8700944f0ed8b170d7 AS runtime

# Correzioni di sicurezza di Alpine uscite dopo la pubblicazione dell'immagine di base.
USER root
RUN apk upgrade --no-cache

# Indirizzo del backend. Il template viene risolto all'avvio dallo script envsubst
# dell'immagine (20-envsubst-on-templates.sh), che scrive /etc/nginx/conf.d/default.conf:
# sostituisce SOLO le variabili d'ambiente definite, non quelle di nginx ($host, $uri...).
ENV CSR_BE_UPSTREAM=http://csr-be:8080
# Host ai quali l'app risponde, separati da spazi, senza porta (server_name di nginx): in esercizio il nome pubblico.
# Gli altri ricevono 421. Il predefinito vale per le prove in locale.
ENV CSR_HOST_AMMESSI="localhost 127.0.0.1"

COPY docker/nginx.conf.template /etc/nginx/templates/default.conf.template
# Fuori da conf.d: tutto cio' che sta li' viene incluso a livello http.
COPY docker/intestazioni-sicurezza.conf /etc/nginx/snippets/intestazioni-sicurezza.conf
COPY --from=build /app/dist /usr/share/nginx/html

USER 101
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --retries=3 CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
STOPSIGNAL SIGQUIT
