const test = require('node:test');
const assert = require('node:assert/strict');
const { registerCommands } = require('../src/register-commands');

function fakeClient() {
  const calls = [];
  return {
    calls,
    application: { commands: { set: async (...args) => calls.push(args) } },
  };
}

test('con GUILD_ID registra /send-key in quel server', async () => {
  const client = fakeClient();
  const result = await registerCommands(client, '123');
  assert.equal(client.calls.length, 1);
  const [commands, guildId] = client.calls[0];
  assert.equal(commands[0].name, 'send-key');
  assert.equal(guildId, '123');
  assert.equal(result.count, 1);
});

test('senza GUILD_ID (anche vuoto) registra il comando globalmente', async () => {
  for (const empty of [undefined, '']) {
    const client = fakeClient();
    await registerCommands(client, empty);
    assert.equal(client.calls[0][1], undefined);
  }
});
