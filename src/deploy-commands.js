// Registra i comandi slash su Discord. Va rieseguito ogni volta che cambia
// la definizione di un comando (non serve per modifiche alla logica).
const { REST, Routes } = require('discord.js');
const sendKey = require('./send-key');

const { DISCORD_TOKEN, CLIENT_ID, GUILD_ID } = process.env;
if (!DISCORD_TOKEN || !CLIENT_ID) {
  console.error('Servono DISCORD_TOKEN e CLIENT_ID nel file .env.');
  process.exit(1);
}

const commands = [sendKey.data.toJSON()];
const rest = new REST().setToken(DISCORD_TOKEN);

(async () => {
  // Con GUILD_ID il comando compare subito in quel server (ideale per provare).
  // Senza, viene registrato globalmente (può metterci fino a ~1 ora).
  const route = GUILD_ID
    ? Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID)
    : Routes.applicationCommands(CLIENT_ID);

  await rest.put(route, { body: commands });
  console.log(`Registrati ${commands.length} comandi ${GUILD_ID ? `nel server ${GUILD_ID}` : 'globalmente'}.`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
