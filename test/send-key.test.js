const test = require('node:test');
const assert = require('node:assert/strict');
const sendKey = require('../src/send-key');

function fakeModalInteraction(values) {
  const calls = [];
  return {
    calls,
    fields: { getTextInputValue: (id) => values[id] },
    reply: async (options) => calls.push(options),
  };
}

test('il comando si chiama send-key e serializza correttamente', () => {
  const json = sendKey.data.toJSON();
  assert.equal(json.name, 'send-key');
  assert.ok(json.description.length > 0);
});

test('il modulo ha due caselle di testo obbligatorie', () => {
  const modal = sendKey.buildModal().toJSON();
  assert.equal(modal.custom_id, sendKey.MODAL_ID);
  assert.equal(modal.components.length, 2);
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

test('il messaggio contiene i due testi in blocchi di codice copiabili', () => {
  const msg = sendKey.buildMessage({ text1: 'ABC-123', text2: 'segreto' });
  assert.match(msg, /```\nABC-123\n```/);
  assert.match(msg, /```\nsegreto\n```/);
});

test('un testo con ``` non rompe il blocco di codice', () => {
  const block = sendKey.toCodeBlock('a```b');
  // l'unica sequenza di 3 backtick consecutivi deve essere apertura + chiusura
  assert.equal(block.match(/```/g).length, 2);
});

test('due testi da MAX_LENGTH stanno nel limite di 2000 caratteri', () => {
  const long = 'x'.repeat(sendKey.MAX_LENGTH);
  assert.ok(sendKey.buildMessage({ text1: long, text2: long }).length <= sendKey.DISCORD_MESSAGE_LIMIT);
});

test('testi che dopo l escape superano 2000 caratteri vengono rifiutati in privato', async () => {
  const worst = '```'.repeat(sendKey.MAX_LENGTH / 3);
  const interaction = fakeModalInteraction({ text1: worst, text2: worst });
  await sendKey.handleModalSubmit(interaction);
  assert.equal(interaction.calls.length, 1);
  assert.ok(interaction.calls[0].flags); // ephemeral, niente invio nel canale
  assert.match(interaction.calls[0].content, /troppo lunghi/);
});

test('l invio del modulo risponde pubblicamente nel canale con i due testi', async () => {
  const interaction = fakeModalInteraction({ text1: 'uno', text2: 'due' });
  await sendKey.handleModalSubmit(interaction);
  assert.equal(interaction.calls.length, 1);
  const [reply] = interaction.calls;
  assert.match(reply.content, /uno/);
  assert.match(reply.content, /due/);
  assert.equal(reply.flags, undefined); // non ephemeral
  assert.deepEqual(reply.allowedMentions, { parse: [] });
});

test('testi fatti solo di spazi vengono rifiutati in modo privato', async () => {
  const interaction = fakeModalInteraction({ text1: '   ', text2: 'due' });
  await sendKey.handleModalSubmit(interaction);
  assert.equal(interaction.calls.length, 1);
  assert.ok(interaction.calls[0].flags); // ephemeral
  assert.doesNotMatch(interaction.calls[0].content, /```/);
});
