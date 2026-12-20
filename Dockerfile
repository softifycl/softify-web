FROM nginx:alpine

# Publicación estática completa de softify-web.
# Cada carpeta del repo se publica por hostname (ver docker/nginx.conf)
# y docs/ queda bajo /docs/ (ej. https://softify.cl/docs/sami/).
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf

COPY eboletas.softify.cl /usr/share/nginx/html/eboletas.softify.cl
COPY freshstockfifo.softify.cl /usr/share/nginx/html/freshstockfifo.softify.cl
COPY softify.cl /usr/share/nginx/html/softify.cl
COPY sami.softify.cl /usr/share/nginx/html/sami.softify.cl
COPY bot.softify.cl /usr/share/nginx/html/bot.softify.cl
COPY docs /usr/share/nginx/html/docs

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
