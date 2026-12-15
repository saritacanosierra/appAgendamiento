#!/bin/bash
# Script de despliegue para cPanel / Imagina (campo "Script de despliegue").
# Copia el build ya generado (frontend/dist) a la raíz pública del dominio.
set -e
DEPLOYPATH="/home/sites/42b/a/a7378e7271/public_html"
mkdir -p "$DEPLOYPATH"
cp -Rf frontend/dist/. "$DEPLOYPATH/"
echo "Despliegue listo en $DEPLOYPATH"
