const { Client, Events, GatewayIntentBits, MessageFlags } = require('discord.js');
const sendKey = require('./send-key');

const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error('Manca DISCORD_TOKEN. Copia .env.example in .env e compilalo.');
  process.exit(1);
}

// Per i comandi slash non servono intent speciali.
const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once(Events.ClientReady, (readyClient) => {
  console.log(`Bot online come ${readyClient.user.tag}`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    if (interaction.isChatInputCommand() && interaction.commandName === sendKey.COMMAND_NAME) {
      await sendKey.execute(interaction);
    } else if (interaction.isModalSubmit() && interaction.customId === sendKey.MODAL_ID) {
      await sendKey.handleModalSubmit(interaction);
    }
  } catch (error) {
    console.error(error);
    const reply = { content: 'Si è verificato un errore.', flags: MessageFlags.Ephemeral };
    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(reply).catch(() => {});
    } else {
      await interaction.reply(reply).catch(() => {});
    }
  }
});

client.login(token);
