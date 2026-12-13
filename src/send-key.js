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
  { id: 'text1', label: 'Delta Key', placeholder: 'Incolla la Delta Key' },
  { id: 'text2', label: 'Arvyn Hub Key', placeholder: 'Incolla la Arvyn Hub Key' },
];

// Discord accetta messaggi fino a 2000 caratteri: con due testi da max 700
// più etichette e istruzioni si resta sotto il limite.
const MAX_LENGTH = 700;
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

// Mette il testo in un blocco di codice: su Discord da PC ha il pulsante "Copia".
// Se il testo contiene ``` chiuderebbe il blocco in anticipo, quindi in quel
// caso si inserisce uno zero-width space tra i backtick.
function toCodeBlock(text) {
  const safe = text.replaceAll('```', '`\u200b`\u200b`');
  return '```\n' + safe + '\n```';
}

// Messaggio per PC: i due testi in blocchi di codice, con il pulsante "Copia".
function buildPcMessage(values) {
  const blocks = FIELDS.map((field) => `**${field.label}**\n${toCodeBlock(values[field.id])}`);
  const order = FIELDS.map((field) => field.label).join(', poi ');
  return [
    '💻 **Da PC:** usa il pulsante Copia nei blocchi qui sotto',
    ...blocks,
    `📱 **Da telefono:** tieni premuto su ciascun messaggio qui sotto e scegli Copia testo (prima ${order})`,
  ].join('\n');
}

// Messaggi per telefono: uno per testo, con dentro solo il testo. Il tocco
// lungo su un messaggio copia il suo contenuto così com'è, quindi qui non ci
// sono blocchi di codice né etichette che finirebbero nella copia.
function buildPhoneMessages(values) {
  return FIELDS.map((field) => values[field.id]);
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

  const pcMessage = buildPcMessage(values);

  // Succede solo con testi pieni di ```, che l'escape allunga.
  if (pcMessage.length > DISCORD_MESSAGE_LIMIT) {
    await interaction.reply({
      content: 'I testi sono troppo lunghi per stare in un messaggio Discord. Accorciali e riprova.',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  // Messaggi pubblici nel canale dove è stato usato /send-key, in ordine:
  // prima quello per PC, poi uno per ogni testo per il telefono.
  await interaction.reply({
    content: pcMessage,
    allowedMentions: { parse: [] },
  });

  for (const text of buildPhoneMessages(values)) {
    await interaction.followUp({
      content: text,
      allowedMentions: { parse: [] },
      flags: MessageFlags.SuppressEmbeds, // niente anteprime se il testo sembra un link
    });
  }
}

module.exports = {
  COMMAND_NAME,
  MODAL_ID,
  FIELDS,
  MAX_LENGTH,
  DISCORD_MESSAGE_LIMIT,
  data,
  buildModal,
  buildPcMessage,
  buildPhoneMessages,
  toCodeBlock,
  execute,
  handleModalSubmit,
};
