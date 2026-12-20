# BITÁCORA — Softify Web (bot.softify.cl)

Registro de decisiones y estado. Entradas nuevas arriba.

## 2026-12-16 (19:42) — Publicación completa: Dockerfile, deploy repetible, SAMI y docs en vivo

- **Dockerfile:** ahora copia todas las carpetas del repo (`eboletas.softify.cl`, `freshstockfifo.softify.cl`, `softify.cl`, `sami.softify.cl`, `bot.softify.cl`, `docs`) y usa `docker/nginx.conf` con un server block por hostname y `/docs/` en softify.cl. (No probado con `docker build`: docker no está instalado en el droplet.)
- **Deploy repetible:** nuevo `scripts/deploy-softify-web.ps1`: backup remoto en `/root/backups/softify-web-<ts>.tar.gz` (sitios + `etc/nginx/sites-*`), tar+scp→`/var/www` sin borrar archivos solo-en-vivo, extracción con `--no-same-permissions` + `chmod -R go-w`, y verificación `sha256sum -c` local vs live. Llave por defecto `.secrets/luis_digitalocean_ed25519`.
- **DNS:** creado `A sami` → `159.223.98.208` ttl 600 en GoDaddy vía API (`godaddy_api.json`; dominio de Inversiones ECP SpA). Verificado con Google DoH (`sami.softify.cl. A 159.223.98.208`) y `getent` en el droplet.
- **Droplet:** deploy ejecutado → backup `/root/backups/softify-web-20261216-193138.tar.gz` (49 MB), `EXTRACT_OK`, `ALL_MATCH` (68 archivos). Permisos normalizados a 644/755.
- **nginx:** nuevo vhost `sites-available/sami.softify.cl` → `sites-enabled` (HTTPS con certbot 2.1.0, Let's Encrypt, expira 2027-03-16; 80→301). Copia de referencia en `nginx/sami.softify.cl.conf`. En `sites-available/factura` (server block HTTPS de `softify.cl`) se agregó `location /docs/ { alias /var/www/docs/; index index.html; }` (líneas 134–137).
- **docs/sami:** enlaces "Softify" corregidos de `../../softify.cl/index.html` a `https://softify.cl/` (2 por archivo, 5 archivos) para que funcionen bajo `/docs/sami/`.
- **Verificación HTTP (200):** softify.cl, eboletas.softify.cl, freshstockfifo.softify.cl, freshstockfifo.softify.cl/docs/, `.../docs/conteo-fisico-por-lote.html`, bot.softify.cl, sami.softify.cl (https; http 301→https), softify.cl/docs/sami/ + guia-rapida, changelog, analitica-eventos, runbook-despliegue-rollback. Hashes live = local en `softify.cl/index.html` (8614e0…), `sami.softify.cl/index.html` (7aec7f…), `docs/sami/index.html` (a4e8be…) y docs de FreshStock/eboletas sin cambios.
- **Observaciones:** el resolver DNS del equipo Windows mantiene caché negativa tras crear el registro (DoH y `--resolve` OK); warning preexistente de nginx `conflicting server name "bot.softify.cl" on 0.0.0.0:80` no tocado.

## 2026-12-16 (19:15) — Conteo físico por lote publicado en freshstockfifo.softify.cl

- **Deploy:** scp selectivo al droplet `159.223.98.208`: `docs/conteo-fisico-por-lote.html` (nuevo, 45.168 bytes), `docs/index.html` (guía en sidebar, card destacada y TOC) y `index.html` (card en portada).
- **Verificación:** hashes SHA-256 live = local en los 3 archivos; `GET https://freshstockfifo.softify.cl/docs/conteo-fisico-por-lote.html` → 200; enlaces presentes en `/docs/`. Backup live: `index.html.bak_20261216` y `docs/index.html.bak_20261216`.
- **Base:** live coincidía con HEAD antes del cambio (hash de ambos `index.html` verificado). No se tocó SAMI (`docs/sami/`, `sami.softify.cl/` siguen sin deploy) ni `softify.cl/index.html`.


## 2026-11-12 (12:05) — Guía SAMI/FreshStock publicada en docs, con bloqueo de contenedor

- **Contenido:** guía nueva enlazada desde `docs/index.html` (sidebar, TOC y tarjeta destacada) y con banda "Guía nueva" en la portada de FreshStock.
- **Bloqueo de publicación:** el `Dockerfile` del repo solo copia `eboletas.softify.cl` a nginx. Para que `sami.softify.cl`, `docs/sami/` y el artículo salgan en vivo hay que sumar las carpetas al contenedor o crear el vhost.
- **Decisión tomada:** no se tocó infraestructura. Pendiente autorización para cambiar Dockerfile + vhost.

## 2026-11-06 — v1.2.1 publicado y verificado en vivo

- Commit `bb180a8` en `softifycl/softify-web` (main), pusheado con el token de Programa Emprender porque `alejandrochungp` no tiene push en esa org.
- Páginas: index (badge "WhatsApp + Instagram en vivo + Messenger", tarjeta multi-canal con la ventana de 24 h, sección de seguimiento de leads 1h/12h/24h/48h), documentacion (3 secciones nuevas, TOC renumerado 1–13, 3 FAQ), changelog (v1.2.1 y v1.2.0), roadmap ("Hecho v1.2"), politicas (fix de comillas en el nav).
- Deploy: el droplet `159.223.98.208` tenía el working tree sucio en otros sitios y `git pull` abortaba → se copiaron los 5 archivos por `scp` con `luis_digitalocean_ed25519`; verificado por MD5 local vs remoto y por fetch de las páginas en vivo.
- **Lección:** `scripts/deploy-softify-web.ps1` apunta a `.secrets/digitalocean_ssh.key`, que ya no existe. Para este repo usar scp selectivo; nunca `git pull` a ciegas en `/var/www`.
- Regla asociada (AGENTS.md): changelog obligatorio el mismo día en `docs/CHANGELOG-OPS.md` del repo del bot + resumen semanal por correo con `templates/email-resumen-semanal-bot.md`.
- Repo del bot: nuevo `docs/ESTADO-PRODUCTO-2026-11.md`; rama `dot/docs-estado-producto-2026-11-06` → **PR #31** (revisión de Luis).
