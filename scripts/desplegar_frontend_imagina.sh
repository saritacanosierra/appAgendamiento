#!/bin/bash
# Pegar en cPanel → Git → "Script de despliegue":
#   scripts/desplegar_frontend_imagina.sh
set -euo pipefail
DEST="${HOME}/public_html"
mkdir -p "$DEST"
# Apache suele preferir index.php; si queda el de Brand New, la app no se ve.
rm -f "$DEST/index.php"
cp -Rf frontend/dist/. "$DEST/"
echo "OK: frontend publicado en $DEST"
