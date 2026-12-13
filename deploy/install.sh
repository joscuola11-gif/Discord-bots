#!/usr/bin/env bash
# Installa (o aggiorna) il bot Discord /send-key su un server Ubuntu o Debian
# e lo fa partire come servizio, anche dopo un riavvio del server.
#
# Uso, da root o con sudo:
#   curl -fsSL https://raw.githubusercontent.com/joscuola11-gif/Discord-bots/claude/relaxed-cannon-kry1vq/deploy/install.sh | sudo bash
#
# Lo script chiede DISCORD_TOKEN e GUILD_ID. Se li passi già come variabili
# d'ambiente, o se esiste già un .env di una installazione precedente, non
# chiede nulla. Si può rilanciare senza problemi per aggiornare.
set -euo pipefail

REPO_URL="${REPO_URL:-https://github.com/joscuola11-gif/Discord-bots.git}"
BRANCH="${BRANCH:-claude/relaxed-cannon-kry1vq}"
APP_DIR="${APP_DIR:-/opt/discord-bots}"
APP_USER="discordbot"
SERVICE="discord-bot"
NODE_MAJOR=22

log() { printf '\n==> %s\n' "$*"; }
die() { printf '\nERRORE: %s\n' "$*" >&2; exit 1; }

[ "$(id -u)" -eq 0 ] || die "Esegui lo script come root (davanti a bash metti sudo)."
command -v apt-get >/dev/null || die "Questo script supporta solo Ubuntu e Debian (serve apt-get)."

# ---------- 1. Dati di configurazione ----------
ask() { # ask NOME "domanda" [nascosto]
  local name="$1" prompt="$2" hidden="${3:-}" value=""
  if [ -n "${!name:-}" ]; then return; fi
  { : </dev/tty; } 2>/dev/null || die "Nessun terminale per fare domande. Passa $name come variabile d'ambiente."
  if [ -n "$hidden" ]; then
    read -r -s -p "$prompt" value </dev/tty; echo
  else
    read -r -p "$prompt" value </dev/tty
  fi
  value="$(printf '%s' "$value" | tr -d '[:space:]')"
  printf -v "$name" '%s' "$value"
}

# Rilancio per aggiornare: se esiste già una configurazione e non ne passi una
# nuova, si riusa quella salvata e non si chiede più nulla.
if [ -z "${DISCORD_TOKEN:-}" ] && [ -z "${GUILD_ID:-}" ] && [ -f "$APP_DIR/.env" ]; then
  DISCORD_TOKEN="$(sed -n 's/^DISCORD_TOKEN=//p' "$APP_DIR/.env" | head -n1)"
  GUILD_ID="$(sed -n 's/^GUILD_ID=//p' "$APP_DIR/.env" | head -n1)"
  echo "Trovata una configurazione esistente in $APP_DIR/.env: la riuso."
fi

ask DISCORD_TOKEN "Incolla il DISCORD_TOKEN (non si vede mentre scrivi) e premi Invio: " hidden
ask GUILD_ID "Incolla l'ID del server (GUILD_ID) e premi Invio: "
DISCORD_TOKEN="$(printf '%s' "$DISCORD_TOKEN" | tr -d '[:space:]')"
GUILD_ID="$(printf '%s' "$GUILD_ID" | tr -d '[:space:]')"

[ -n "$DISCORD_TOKEN" ] || die "Il token è vuoto."
[ "${#DISCORD_TOKEN}" -ge 50 ] || die "Il token sembra troppo corto (${#DISCORD_TOKEN} caratteri): controlla di averlo copiato intero."
case "$GUILD_ID" in
  ''|*[!0-9]*) die "GUILD_ID deve contenere solo cifre (è l'ID del server)." ;;
esac
echo "Token ricevuto (${#DISCORD_TOKEN} caratteri), server $GUILD_ID."

# ---------- 2. Pacchetti di base ----------
log "Installo i pacchetti di base"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y --no-install-recommends git curl ca-certificates xz-utils

# ---------- 3. Node.js (serve >= 20.12) ----------
node_ok() {
  command -v node >/dev/null || return 1
  local major minor
  major="$(node -p 'process.versions.node.split(".")[0]')"
  minor="$(node -p 'process.versions.node.split(".")[1]')"
  [ "$major" -gt 20 ] || { [ "$major" -eq 20 ] && [ "$minor" -ge 12 ]; }
}

if node_ok; then
  log "Node.js già presente: $(node -v)"
else
  log "Installo Node.js $NODE_MAJOR (binari ufficiali da nodejs.org)"
  case "$(uname -m)" in
    x86_64) arch=x64 ;;
    aarch64|arm64) arch=arm64 ;;
    *) die "Architettura non supportata: $(uname -m)" ;;
  esac
  base="https://nodejs.org/dist/latest-v${NODE_MAJOR}.x"
  tmp="$(mktemp -d)"
  trap 'rm -rf "$tmp"' EXIT
  curl -fsSL "$base/SHASUMS256.txt" -o "$tmp/SHASUMS256.txt"
  file="$(awk -v a="linux-$arch.tar.xz" '$2 ~ a"$" {print $2}' "$tmp/SHASUMS256.txt")"
  [ -n "$file" ] || die "Non trovo il pacchetto Node.js per linux-$arch."
  curl -fsSL "$base/$file" -o "$tmp/$file"
  (cd "$tmp" && grep " $file\$" SHASUMS256.txt | sha256sum -c -) || die "Controllo di integrità di Node.js fallito."
  tar -xJf "$tmp/$file" -C /usr/local --strip-components=1 --no-same-owner
  hash -r
  node_ok || die "Installazione di Node.js non riuscita."
  log "Installato Node.js $(node -v)"
fi

# ---------- 4. Utente, codice e dipendenze ----------
log "Scarico il codice in $APP_DIR (branch $BRANCH)"
id -u "$APP_USER" >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin "$APP_USER"

# safe.directory: la cartella appartiene a $APP_USER, git altrimenti rifiuta di lavorarci come root.
if [ -d "$APP_DIR/.git" ]; then
  git -c safe.directory="$APP_DIR" -C "$APP_DIR" fetch --depth 1 origin "$BRANCH"
  git -c safe.directory="$APP_DIR" -C "$APP_DIR" checkout -q -B "$BRANCH" FETCH_HEAD
else
  [ ! -e "$APP_DIR" ] || [ -z "$(ls -A "$APP_DIR")" ] || die "$APP_DIR esiste già e non è una copia del bot."
  git clone --depth 1 -b "$BRANCH" "$REPO_URL" "$APP_DIR"
fi

log "Installo le dipendenze"
(cd "$APP_DIR" && npm install --omit=dev --no-audit --no-fund)

umask 077
printf 'DISCORD_TOKEN=%s\nGUILD_ID=%s\n' "$DISCORD_TOKEN" "$GUILD_ID" > "$APP_DIR/.env"
chown -R "$APP_USER:$APP_USER" "$APP_DIR"
chmod 600 "$APP_DIR/.env"

# ---------- 5. Servizio systemd ----------
if [ ! -d /run/systemd/system ]; then
  log "systemd non è attivo su questa macchina: il bot è installato ma non è stato avviato."
  echo "Avvialo a mano con: cd $APP_DIR && sudo -u $APP_USER node src/index.js"
  exit 0
fi

log "Configuro l'avvio automatico"
sed "s|^ExecStart=.*|ExecStart=$(command -v node) src/index.js|; s|/opt/discord-bots|$APP_DIR|g" \
  "$APP_DIR/deploy/discord-bot.service" > "/etc/systemd/system/$SERVICE.service"
systemctl daemon-reload
systemctl enable "$SERVICE" >/dev/null 2>&1
systemctl restart "$SERVICE"

log "Controllo che sia partito"
sleep 6
if systemctl is-active --quiet "$SERVICE"; then
  echo "Servizio attivo. Ultime righe del log:"
  journalctl -u "$SERVICE" -n 8 --no-pager || true
  printf '\nFatto. Cerca "Bot online come ..." qui sopra e prova /send-key su Discord.\n'
else
  journalctl -u "$SERVICE" -n 20 --no-pager || true
  die "Il servizio non è partito. Guarda il log qui sopra."
fi
echo "Per seguire il log: journalctl -u $SERVICE -f"
