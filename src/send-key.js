const {
  ActionRowBuilder,
  MessageFlags,
  ModalBuilder,
  SlashCommandBuilder,
  TextInputBuilder,
  TextInputStyle,
} = require('discord.js');

const COMMAND_NAME = 'send-key';
const MODAL_ID = 'send-key-modal';

// Le due caselle di testo del modulo. Cambia qui le etichette se vuoi.
const FIELDS = [
  { id: 'text1', label: 'Testo 1', placeholder: 'Scrivi il primo testo' },
  { id: 'text2', label: 'Testo 2', placeholder: 'Scrivi il secondo testo' },
];

// Discord accetta messaggi fino a 2000 caratteri: con due testi da max 900
// più le intestazioni si resta sempre sotto il limite.
const MAX_LENGTH = 900;
const DISCORD_MESSAGE_LIMIT = 2000;

const data = new SlashCommandBuilder()
  .setName(COMMAND_NAME)
  .setDescription('Apre un modulo con due caselle di testo e invia i testi nel canale');

function buildModal() {
  const modal = new ModalBuilder().setCustomId(MODAL_ID).setTitle('Invia chiave');

  for (const field of FIELDS) {
    const input = new TextInputBuilder()
      .setCustomId(field.id)
      .setLabel(field.label)
      .setPlaceholder(field.placeholder)
      .setStyle(TextInputStyle.Paragraph)
      .setMinLength(1)
      .setMaxLength(MAX_LENGTH)
      .setRequired(true);
    modal.addComponents(new ActionRowBuilder().addComponents(input));
  }

  return modal;
}

// Mette il testo in un blocco di codice: su Discord ha il pulsante "Copia".
// Se il testo contiene ``` chiuderebbe il blocco in anticipo, quindi in quel
// caso si inserisce uno zero-width space tra i backtick.
function toCodeBlock(text) {
  const safe = text.replaceAll('```', '`​`​`');
  return '```\n' + safe + '\n```';
}

function buildMessage(values) {
  return FIELDS.map((field) => `**${field.label}**\n${toCodeBlock(values[field.id])}`).join('\n');
}

async function execute(interaction) {
  await interaction.showModal(buildModal());
}

async function handleModalSubmit(interaction) {
  const values = {};
  for (const field of FIELDS) {
    values[field.id] = interaction.fields.getTextInputValue(field.id).trim();
  }

  if (FIELDS.some((field) => values[field.id] === '')) {
    await interaction.reply({
      content: 'Entrambi i testi devono contenere almeno un carattere.',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const content = buildMessage(values);

  // Succede solo con testi pieni di ```, che l'escape allunga.
  if (content.length > DISCORD_MESSAGE_LIMIT) {
    await interaction.reply({
      content: 'I testi sono troppo lunghi per stare in un messaggio Discord. Accorciali e riprova.',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  // Messaggio pubblico nel canale dove è stato usato /send-key.
  await interaction.reply({
    content,
    allowedMentions: { parse: [] },
  });
}

module.exports = {
  COMMAND_NAME,
  MODAL_ID,
  FIELDS,
  MAX_LENGTH,
  DISCORD_MESSAGE_LIMIT,
  data,
  buildModal,
  buildMessage,
  toCodeBlock,
  execute,
  handleModalSubmit,
};
