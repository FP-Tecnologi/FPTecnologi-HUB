#!/usr/bin/env bash
# Arma en $1 el paquete listo para cPanel (Passenger) a partir de `NEXT_STANDALONE=1 npm run build`.
# La app va dentro de app/ porque el Node.js Selector de CloudLinux no admite una carpeta node_modules en la raíz.
set -euo pipefail
DESTINO="$1"
[ -f .next/standalone/server.js ] || { echo "Falta .next/standalone/server.js: compila con NEXT_STANDALONE=1." >&2; exit 1; }
rm -rf "$DESTINO/app" && mkdir -p "$DESTINO/app/.next"
cp -r .next/standalone/. "$DESTINO/app/"
cp -r .next/static "$DESTINO/app/.next/static"
cp -r public "$DESTINO/app/public"
# HOSTNAME lo define el servidor con el nombre de la máquina; server.js de Next lo usaría como dirección de escucha.
printf "process.env.HOSTNAME = '0.0.0.0';\nrequire('./app/server.js');\n" > "$DESTINO/server.cjs"
printf '{ "name": "imaninki-web-paquete", "private": true }\n' > "$DESTINO/package.json"
