import test from 'node:test';
import assert from 'node:assert/strict';
import { phoneNotificationsAvailable, applyPhonePlan, phonePermission } from './phoneNotificationsHost.js';

test('on the website the host does nothing and never loads the plugin', async () => {
  assert.equal(phoneNotificationsAvailable(), false);
  assert.deepEqual(await applyPhonePlan([{ id: 1, at: Date.now() + 1e6, title: 'x', body: 'y', route: 'news' }]), { scheduled: 0 });
  assert.equal(await phonePermission(), 'unavailable');
});
