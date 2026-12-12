const sendKey = require('./send-key');

const commands = [sendKey.data.toJSON()];

// Registra i comandi slash su Discord. Con guildId compaiono subito in quel
// server; senza, sono globali e possono metterci fino a circa un'ora.
// L'operazione sostituisce l'elenco precedente, quindi si può ripetere a ogni avvio.
async function registerCommands(client, guildId) {
  await client.application.commands.set(commands, guildId || undefined);
  return { count: commands.length, scope: guildId ? `server ${guildId}` : 'globale' };
}

module.exports = { registerCommands, commands };
