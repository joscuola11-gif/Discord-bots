const test = require('node:test');
const assert = require('node:assert/strict');
const { MessageFlags } = require('discord.js');
const sendKey = require('../src/send-key');

function fakeModalInteraction(values) {
  const replies = [];
  const followUps = [];
  return {
    replies,
    followUps,
    fields: { getTextInputValue: (id) => values[id] },
    reply: async (options) => replies.push(options),
    followUp: async (options) => followUps.push(options),
  };
}

test('il comando si chiama send-key e serializza correttamente', () => {
  const json = sendKey.data.toJSON();
  assert.equal(json.name, 'send-key');
  assert.ok(json.description.length > 0);
});

test('il modulo ha le caselle Delta Key e Arvyn Hub Key, obbligatorie', () => {
  const modal = sendKey.buildModal().toJSON();
  assert.equal(modal.custom_id, sendKey.MODAL_ID);
  assert.equal(modal.components.length, 2);
  const labels = modal.components.map((row) => row.components[0].label);
  assert.deepEqual(labels, ['Delta Key', 'Arvyn Hub Key']);
  for (const row of modal.components) {
    const input = row.components[0];
    assert.equal(input.required, true);
    assert.equal(input.max_length, sendKey.MAX_LENGTH);
  }
});

test('execute mostra il modulo', async () => {
  let shown;
  await sendKey.execute({ showModal: async (m) => (shown = m) });
  assert.equal(shown.toJSON().custom_id, sendKey.MODAL_ID);
});

test('il messaggio per PC ha etichette e testi in blocchi di codice copiabili', () => {
  const msg = sendKey.buildPcMessage({ text1: 'ABC-123', text2: 'segreto' });
  assert.match(msg, /\*\*Delta Key\*\*\n```\nABC-123\n```/);
  assert.match(msg, /\*\*Arvyn Hub Key\*\*\n```\nsegreto\n```/);
});

test('i messaggi per telefono contengono solo il testo, senza formattazione', () => {
  const tricky = '*a*_b_~c~|d|>e `f` @everyone https://x.y/z';
  const messages = sendKey.buildPhoneMessages({ text1: 'ABC-123', text2: tricky });
  assert.deepEqual(messages, ['ABC-123', tricky]);
});

test('un testo con ``` non rompe il blocco di codice del messaggio per PC', () => {
  const block = sendKey.toCodeBlock('a```b');
  // l'unica sequenza di 3 backtick consecutivi deve essere apertura + chiusura
  assert.equal(block.match(/```/g).length, 2);
});

test('due testi da MAX_LENGTH stanno nel limite di 2000 caratteri', () => {
  const long = 'x'.repeat(sendKey.MAX_LENGTH);
  const msg = sendKey.buildPcMessage({ text1: long, text2: long });
  assert.ok(msg.length <= sendKey.DISCORD_MESSAGE_LIMIT, `lunghezza ${msg.length}`);
});

test('testi che dopo l escape superano 2000 caratteri vengono rifiutati in privato', async () => {
  const worst = '```'.repeat(Math.floor(sendKey.MAX_LENGTH / 3));
  const interaction = fakeModalInteraction({ text1: worst, text2: worst });
  await sendKey.handleModalSubmit(interaction);
  assert.equal(interaction.replies.length, 1);
  assert.ok(interaction.replies[0].flags); // ephemeral, niente invio nel canale
  assert.match(interaction.replies[0].content, /troppo lunghi/);
  assert.equal(interaction.followUps.length, 0);
});

test('l invio manda in ordine: messaggio per PC, poi un messaggio per telefono per ogni testo', async () => {
  const interaction = fakeModalInteraction({ text1: '  KEY-DELTA ', text2: 'KEY-ARVYN' });
  await sendKey.handleModalSubmit(interaction);

  assert.equal(interaction.replies.length, 1);
  const [pc] = interaction.replies;
  assert.match(pc.content, /KEY-DELTA/);
  assert.match(pc.content, /KEY-ARVYN/);
  assert.equal(pc.flags, undefined); // pubblico, non ephemeral
  assert.deepEqual(pc.allowedMentions, { parse: [] });

  assert.equal(interaction.followUps.length, 2);
  assert.deepEqual(
    interaction.followUps.map((m) => m.content),
    ['KEY-DELTA', 'KEY-ARVYN'], // spazi attorno rimossi, solo il testo
  );
  for (const message of interaction.followUps) {
    assert.equal(message.flags, MessageFlags.SuppressEmbeds); // pubblici, senza anteprime
    assert.deepEqual(message.allowedMentions, { parse: [] });
  }
});

test('testi fatti solo di spazi vengono rifiutati in modo privato', async () => {
  const interaction = fakeModalInteraction({ text1: '   ', text2: 'due' });
  await sendKey.handleModalSubmit(interaction);
  assert.equal(interaction.replies.length, 1);
  assert.ok(interaction.replies[0].flags); // ephemeral
  assert.doesNotMatch(interaction.replies[0].content, /```/);
  assert.equal(interaction.followUps.length, 0);
});
