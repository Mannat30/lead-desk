
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';

test('repeated submission creates only one lead and sends one email', async () => {
  const t = await startTestServer();

  try {
    const enquiry = {
      name: 'Test Customer',
      email: 'customer@example.com',
      message: 'I am interested in your service',
      team: 'sales',
      submission_id: 'submission-abc-123',
    };

    const firstResponse = await t.request('/api/leads', {
      method: 'POST',
      body: enquiry,
    });

    const secondResponse = await t.request('/api/leads', {
      method: 'POST',
      body: enquiry,
    });

    assert.equal(firstResponse.status, 201);
    assert.equal(secondResponse.status, 200);

    assert.equal(firstResponse.body.id, secondResponse.body.id);
    assert.equal(firstResponse.body.duplicate, false);
    assert.equal(secondResponse.body.duplicate, true);

    const leadCount = t.db.prepare(`
      SELECT COUNT(*) AS count
      FROM leads
      WHERE submission_id = ?
    `).get(enquiry.submission_id);

    assert.equal(leadCount.count, 1);

    const emailCount = t.db.prepare(`
      SELECT COUNT(*) AS count
      FROM outbox
      WHERE to_addr = ?
    `).get(enquiry.email);

    assert.equal(emailCount.count, 1);
  } finally {
    await t.close();
  }
});

test('simultaneous submissions create only one lead and one email', async () => {
  const t = await startTestServer();

  try {
    const enquiry = {
      name: 'Concurrent Customer',
      email: 'concurrent@example.com',
      message: 'Please contact me',
      team: 'sales',
      submission_id: 'submission-concurrent-456',
    };

    const responses = await Promise.all([
      t.request('/api/leads', {
        method: 'POST',
        body: enquiry,
      }),
      t.request('/api/leads', {
        method: 'POST',
        body: enquiry,
      }),
    ]);

    assert.deepEqual(
      responses.map((response) => response.status).sort(),
      [200, 201]
    );

    assert.equal(responses[0].body.id, responses[1].body.id);

    const leadCount = t.db.prepare(`
      SELECT COUNT(*) AS count
      FROM leads
      WHERE submission_id = ?
    `).get(enquiry.submission_id);

    assert.equal(leadCount.count, 1);

    const emailCount = t.db.prepare(`
      SELECT COUNT(*) AS count
      FROM outbox
      WHERE to_addr = ?
    `).get(enquiry.email);

    assert.equal(emailCount.count, 1);
  } finally {
    await t.close();
  }
});

test('submissions without an ID remain independent enquiries', async () => {
  const t = await startTestServer();

  try {
    const enquiry = {
      name: 'Customer Without ID',
      email: 'noid@example.com',
      message: 'Please contact me',
      team: 'sales',
    };

    const firstResponse = await t.request('/api/leads', {
      method: 'POST',
      body: enquiry,
    });

    const secondResponse = await t.request('/api/leads', {
      method: 'POST',
      body: enquiry,
    });

    assert.equal(firstResponse.status, 201);
    assert.equal(secondResponse.status, 201);

    assert.notEqual(firstResponse.body.id, secondResponse.body.id);

    const leadCount = t.db.prepare(`
      SELECT COUNT(*) AS count
      FROM leads
      WHERE email = ?
    `).get(enquiry.email);

    assert.equal(leadCount.count, 2);
  } finally {
    await t.close();
  }
});
