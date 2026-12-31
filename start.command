#!/bin/sh
# Startet Mietwerk auf dem Mac und hält ihn dabei wach. Beenden: Fenster schließen.
cd "$(dirname "$0")" || exit 1
PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null; then echo "Node fehlt noch. Bitte von https://nodejs.org installieren und noch einmal starten."; exit 1; fi
exec caffeinate -is node werkzeug/server.js
