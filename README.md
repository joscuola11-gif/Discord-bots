# Discord-bots

Bot Discord con il comando **`/send-key`**.

## Come funziona

1. Scrivi `/send-key` in un canale.
2. Si apre un modulo con **due caselle di testo**.
3. Premi **Invia**: il bot pubblica nel canale dove hai usato il comando un messaggio con i due testi, ciascuno in un blocco di codice, così hanno il pulsante **Copia** di Discord.

## Setup

Serve Node.js 20.6 o superiore.

1. Vai su <https://discord.com/developers/applications> e crea una **New Application**.
2. In **Bot** premi *Reset Token* e copia il token. In **General Information** copia l'**Application ID**.
3. Invita il bot nel server da *OAuth2 → URL Generator*: scope `bot` e `applications.commands`, permessi `Send Messages` e `View Channels`.
4. Prepara la configurazione:

   ```bash
   npm install
   cp .env.example .env   # poi compila DISCORD_TOKEN, CLIENT_ID e (consigliato) GUILD_ID
   ```

5. Registra il comando su Discord (da rifare solo se cambi la definizione del comando):

   ```bash
   npm run deploy
   ```

   Con `GUILD_ID` il comando compare subito in quel server. Senza, è globale e può metterci fino a circa un'ora.

6. Avvia il bot:

   ```bash
   npm start
   ```

## Personalizzazione

In `src/send-key.js`, l'array `FIELDS` contiene le etichette delle due caselle ("Testo 1" e "Testo 2") e le loro descrizioni: cambiale come preferisci. Ogni testo può essere lungo al massimo 900 caratteri (`MAX_LENGTH`).

## Test

```bash
npm test
```
