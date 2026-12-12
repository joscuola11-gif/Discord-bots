# Discord-bots

Bot Discord con il comando **`/send-key`**.

## Come funziona

1. Scrivi `/send-key` in un canale.
2. Si apre un modulo con **due caselle di testo**.
3. Premi **Invia**: il bot pubblica nel canale dove hai usato il comando un messaggio con i due testi, ciascuno in un blocco di codice, così hanno il pulsante **Copia** di Discord.

Il comando si registra da solo a ogni avvio del bot: non serve nessun passaggio manuale.

## Configurazione

Il bot usa due variabili:

| Variabile | A cosa serve |
|---|---|
| `DISCORD_TOKEN` | Token del bot (Developer Portal → Bot → Reimposta token). Obbligatoria. |
| `GUILD_ID` | ID del tuo server. Con questo il comando compare subito. Se manca, il comando è globale e può metterci fino a circa un'ora. |

In locale si mettono in un file `.env` (copia di `.env.example`). Su un hosting si inseriscono dal pannello del servizio. Non condividere mai il token.

Il bot deve essere stato invitato nel server con gli scope `bot` e `applications.commands` e i permessi `View Channels` e `Send Messages`.

## Avvio

Serve Node.js 20.12 o superiore.

### Sul tuo computer

```bash
npm install
cp .env.example .env     # poi compila DISCORD_TOKEN e GUILD_ID
npm start
```

Deve stampare `Bot online come ...` e `Registrati 1 comandi (...)`.

### Su un hosting che esegue Node.js

Collega la repo (branch `claude/relaxed-cannon-kry1vq`), imposta `DISCORD_TOKEN` e `GUILD_ID` come variabili d'ambiente e usa come comando di avvio `npm start`. Il bot non apre porte: va configurato come processo in background (worker), non come sito web.

### Su un server Linux (VPS) con Ubuntu o Debian

Il bot si collega a Discord in uscita: non servono porte aperte e l'IP del server non va scritto da nessuna parte. Serve solo per accedere via SSH. Sul server:

```bash
# Node.js 22 e git
sudo apt update && sudo apt install -y git curl
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs

# Codice e dipendenze
sudo useradd --system --no-create-home --shell /usr/sbin/nologin discordbot
sudo git clone -b claude/relaxed-cannon-kry1vq https://github.com/joscuola11-gif/Discord-bots.git /opt/discord-bots
cd /opt/discord-bots
sudo npm install --omit=dev

# Configurazione: compila DISCORD_TOKEN e GUILD_ID, poi salva
sudo cp .env.example .env
sudo nano .env
sudo chown -R discordbot:discordbot /opt/discord-bots
sudo chmod 600 .env

# Avvio automatico, anche dopo un riavvio del server
sudo cp deploy/discord-bot.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now discord-bot
```

Per vedere cosa fa il bot: `sudo journalctl -u discord-bot -f`. Per aggiornarlo dopo una modifica: `cd /opt/discord-bots && sudo git pull && sudo npm install --omit=dev && sudo systemctl restart discord-bot`.

## Personalizzazione

In `src/send-key.js`, l'array `FIELDS` contiene le etichette delle due caselle ("Testo 1" e "Testo 2") e le loro descrizioni: cambiale come preferisci. Ogni testo può essere lungo al massimo 900 caratteri (`MAX_LENGTH`).

## Test

```bash
npm test
```
