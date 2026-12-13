# Discord-bots

Bot Discord con il comando **`/send-key`**.

## Come funziona

1. Scrivi `/send-key` in un canale.
2. Si apre un modulo con due caselle di testo: **Delta Key** e **Arvyn Hub Key**.
3. Premi **Invia**: il bot pubblica nel canale dove hai usato il comando tre messaggi:
   - **per PC**: le due chiavi in blocchi di codice, con il pulsante **Copia** di Discord;
   - **per telefono**: un messaggio per chiave, con dentro solo la chiave in testo semplice. Tieni premuto sul messaggio e scegli **Copia testo**: si copia esattamente quella chiave, senza altri caratteri. Sul telefono i blocchi di codice non hanno il pulsante Copia.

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

Il bot si collega a Discord in uscita: non servono porte aperte e l'IP del server non va scritto da nessuna parte. Serve solo per accedere al server (SSH o console web del provider).

Sul server, da root o con `sudo`, incolla questa riga:

```bash
curl -fsSL https://raw.githubusercontent.com/joscuola11-gif/Discord-bots/claude/relaxed-cannon-kry1vq/deploy/install.sh | sudo bash
```

Lo script (leggibile in `deploy/install.sh`) installa Node.js se manca, scarica il bot in `/opt/discord-bots`, ti chiede `DISCORD_TOKEN` e `GUILD_ID` e lo avvia come servizio systemd, anche dopo un riavvio del server. Se sei già root e `sudo` non esiste, togli `sudo` dalla riga. Rilanciando la stessa riga aggiorni il bot all'ultima versione: la configurazione già salvata viene riusata e non chiede più nulla. Per cambiare token o ID del server, modifica `/opt/discord-bots/.env` e riavvia con `sudo systemctl restart discord-bot`.

Comandi utili dopo l'installazione:

```bash
sudo journalctl -u discord-bot -f      # vedere cosa fa il bot
sudo systemctl restart discord-bot     # riavviarlo
sudo systemctl stop discord-bot        # fermarlo
```

## Personalizzazione

In `src/send-key.js`, l'array `FIELDS` contiene le etichette delle due caselle ("Delta Key" e "Arvyn Hub Key") e i loro suggerimenti: cambiali come preferisci. Ogni testo può essere lungo al massimo 700 caratteri (`MAX_LENGTH`).

## Test

```bash
npm test
```
