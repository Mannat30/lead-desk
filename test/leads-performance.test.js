
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, addUser } from './helpers.js';

test('leads list returns owner name and notes count correctly', async () => {
  const t = await startTestServer();

  addUser(t.db, { id: 1, role: 'admin', team: 'sales' });

  const lead = t.db.prepare(`
    INSERT INTO leads (name, email, message, team, owner_id)
    VALUES (?, ?, ?, ?, ?)
  `).run('Test Lead', 'test@example.com', 'Hello', 'sales', 1);

  const leadId = Number(lead.lastInsertRowid);

  t.db.prepare(`
    INSERT INTO notes (lead_id, author_id, body, content)
    VALUES (?, ?, ?, ?)
  `).run(leadId, 1, 'First note', 'First note');

  t.db.prepare(`
    INSERT INTO notes (lead_id, author_id, body, content)
    VALUES (?, ?, ?, ?)
  `).run(leadId, 1, 'Second note', 'Second note');

  const response = await t.request('/api/leads', { userId: 1 });

  assert.equal(response.status, 200);
  assert.equal(response.body.length, 1);
  assert.equal(response.body[0].owner_name, 'User 1');
  assert.equal(response.body[0].notes_count, 2);

  await t.close();
});
