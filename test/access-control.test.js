
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, addUser } from './helpers.js';

test('manager can only list leads from their own team', async () => {
  const t = await startTestServer();

  try {
    addUser(t.db, { id: 1, role: 'manager', team: 'sales' });

    t.db.prepare(`
      INSERT INTO leads (name, email, message, team)
      VALUES (?, ?, ?, ?)
    `).run('Sales Lead', 'sales@example.com', 'Hello', 'sales');

    t.db.prepare(`
      INSERT INTO leads (name, email, message, team)
      VALUES (?, ?, ?, ?)
    `).run('Accounts Lead', 'accounts@example.com', 'Hello', 'accounts');

    const response = await t.request('/api/leads', { userId: 1 });

    assert.equal(response.status, 200);
    assert.equal(response.body.length, 1);
    assert.equal(response.body[0].team, 'sales');
  } finally {
    await t.close();
  }
});

test('manager cannot view another team lead directly', async () => {
  const t = await startTestServer();

  try {
    addUser(t.db, { id: 1, role: 'manager', team: 'sales' });

    const result = t.db.prepare(`
      INSERT INTO leads (name, email, message, team)
      VALUES (?, ?, ?, ?)
    `).run('Accounts Lead', 'accounts@example.com', 'Hello', 'accounts');

    const leadId = Number(result.lastInsertRowid);

    const response = await t.request(`/api/leads/${leadId}`, {
      userId: 1,
    });

    assert.equal(response.status, 404);
  } finally {
    await t.close();
  }
});

test('manager cannot add notes to another team lead', async () => {
  const t = await startTestServer();

  try {
    addUser(t.db, { id: 1, role: 'manager', team: 'sales' });

    const result = t.db.prepare(`
      INSERT INTO leads (name, email, message, team)
      VALUES (?, ?, ?, ?)
    `).run('Accounts Lead', 'accounts@example.com', 'Hello', 'accounts');

    const leadId = Number(result.lastInsertRowid);

    const response = await t.request(`/api/leads/${leadId}/notes`, {
      method: 'POST',
      userId: 1,
      body: { text: 'Unauthorized note' },
    });

    assert.equal(response.status, 404);

    const noteCount = t.db.prepare(`
      SELECT COUNT(*) AS count
      FROM notes
      WHERE lead_id = ?
    `).get(leadId);

    assert.equal(noteCount.count, 0);
  } finally {
    await t.close();
  }
});
