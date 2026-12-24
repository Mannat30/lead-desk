
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb, migrate } from '../server/db.js';
import { createApp } from '../server/app.js';
import { createMailer } from '../server/lib/mailer.js';

test('stats are shared across application instances', async () => {
  const db = openDb(':memory:');
  migrate(db);

  const app1 = createApp({ db, mailer: createMailer(db) });
  const server1 = await new Promise((resolve) => {
    const server = app1.listen(0, () => resolve(server));
  });

  const base1 = `http://127.0.0.1:${server1.address().port}`;

  const response = await fetch(`${base1}/api/leads`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      name: 'Test Lead',
      email: 'test@example.com',
      message: 'Testing shared counter',
    }),
  });

  assert.equal(response.status, 201);
  await new Promise((resolve) => server1.close(resolve));

  // Simulate another server instance using the same database.
  const app2 = createApp({ db, mailer: createMailer(db) });
  const server2 = await new Promise((resolve) => {
    const server = app2.listen(0, () => resolve(server));
  });

  const base2 = `http://127.0.0.1:${server2.address().port}`;
  const statsResponse = await fetch(`${base2}/api/stats`);
  const stats = await statsResponse.json();

  assert.equal(stats.leadsToday, 1);

  await new Promise((resolve) => server2.close(resolve));
  db.close();
});
