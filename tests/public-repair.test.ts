import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'node:http';
import express from 'express';
import { usersProxy } from '../services/api-gateway/src/users.js';
import { portraitForExpert } from '../packages/ui/src/expert-portraits.js';
import { choosePresenters, eventSeedSql, sqlValue } from '../scripts/demo/seed-home-events.mjs';

test('public search works through the owner during an index outage, with filters, locale and pagination', async () => {
  const key = 'test-only-internal-key-'.padEnd(64, 'x');
  const old = { ...process.env };
  let searchCalls = 0;
  const specialist = '61000000-0000-4000-8000-000000000001';
  const experts = Array.from({ length: 101 }, (_, index) => ({
    code: 'D21E' + String(index + 1).padStart(9, '0'),
    slug: 'expert-' + index,
    profile: { display_name: index === 0 ? 'علی کریمی' : 'مریم رضایی' },
    languages: [{ code: index === 0 ? 'en' : 'fa', level: 'NATIVE' }],
    specialties: [{ id: specialist, label: { en: 'Family', fa: 'خانواده' } }],
    services: [{ fields: { title: 'Family counselling' } }],
  }));
  const owner = createServer((req, res) => {
    assert.equal(req.headers['x-internal-key'], key);
    const url = new URL(req.url!, 'http://localhost');
    res.setHeader('content-type', 'application/json');
    if (url.pathname === '/api/v2/search/experts') {
      searchCalls++;
      res.writeHead(url.searchParams.get('q') === 'forbidden' ? 403 : 503);
      res.end(JSON.stringify({ error: { code: 'SEARCH_UNAVAILABLE' } }));
    } else if (url.pathname === '/internal/principal') {
      res.writeHead(401);
      res.end(JSON.stringify({ error: { code: 'UNAUTHORIZED' } }));
    } else if (url.pathname.startsWith('/api/v2/languages/')) {
      if (!['fa', 'en'].includes(url.pathname.split('/').at(-1)!)) res.writeHead(404);
      res.end(JSON.stringify({ data: {}, error: { code: 'NOT_FOUND' } }));
    } else if (url.pathname === '/internal/discovery/projection') {
      assert.ok(['fa', 'en'].includes(url.searchParams.get('locale')!));
      const offset = Number(url.searchParams.get('offset'));
      res.end(
        JSON.stringify({
          data: {
            items: experts.slice(offset, offset + 100),
            next_offset: offset === 0 ? 100 : null,
          },
        }),
      );
    } else {
      res.writeHead(404);
      res.end('{}');
    }
  });
  await new Promise<void>((resolve) => owner.listen(0, '127.0.0.1', resolve));
  const ownerUrl = 'http://127.0.0.1:' + (owner.address() as { port: number }).port;
  Object.assign(process.env, {
    AUTH_INTERNAL_KEY: key,
    SEARCH_SERVICE_URL: ownerUrl,
    TAXONOMY_SERVICE_URL: ownerUrl,
    SCHOLAR_SERVICE_URL: ownerUrl,
    IDENTITY_SERVICE_URL: ownerUrl,
  });
  const app = express();
  app.use('/api/v2', usersProxy());
  const gateway = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => gateway.once('listening', resolve));
  const gatewayUrl = 'http://127.0.0.1:' + (gateway.address() as { port: number }).port;
  async function read(query: string) {
    const response = await fetch(gatewayUrl + '/api/v2/search/experts?' + query, {
      headers: { 'x-internal-key': key },
    });
    return { status: response.status, body: await response.json() };
  }
  try {
    let result = await read('language=fa&limit=50');
    assert.equal(result.status, 200);
    assert.equal(result.body.data.items.length, 50);
    assert.equal(result.body.data.next_offset, 50);
    assert.equal(searchCalls, 0);
    result = await read('language=en&offset=100&limit=50');
    assert.equal(result.body.data.items.length, 1);
    assert.equal(result.body.data.next_offset, null);
    result = await read(
      'language=fa&q=' +
        encodeURIComponent('علي كريمي') +
        '&spoken_language=en&specialty=' +
        specialist,
    );
    assert.equal(result.status, 200);
    assert.equal(result.body.data.items.length, 1);
    result = await read('language=fa&q=nothing-matches');
    assert.deepEqual(result.body.data.items, []);
    result = await read('language=fa&q=forbidden');
    assert.equal(result.status, 403);
    result = await read('language=fa&specialty=invalid');
    assert.equal(result.status, 400);
    result = await read('language=zzz');
    assert.equal(result.status, 404);
    const response = await fetch(gatewayUrl + '/api/v2/experts/admin', {
      headers: { 'x-internal-key': key },
    });
    assert.equal(response.status, 401);
  } finally {
    await Promise.all([
      new Promise<void>((resolve) => owner.close(() => resolve())),
      new Promise<void>((resolve) => gateway.close(() => resolve())),
    ]);
    for (const name of [
      'AUTH_INTERNAL_KEY',
      'SEARCH_SERVICE_URL',
      'TAXONOMY_SERVICE_URL',
      'SCHOLAR_SERVICE_URL',
      'IDENTITY_SERVICE_URL',
    ]) {
      if (old[name] === undefined) delete process.env[name];
      else process.env[name] = old[name];
    }
  }
});

test('portraits remain attached to the seeded identity after reordering', () => {
  const female = new Set([2, 4, 6, 9, 11, 13, 15]);
  const codes = Array.from({ length: 20 }, (_, i) => 'D21E' + String(i + 1).padStart(9, '0'));
  for (const code of codes.toReversed())
    assert.equal(female.has(portraitForExpert(code)!), Number(code.slice(-2)) % 2 === 1);
  assert.equal(portraitForExpert('UNKNOWN_REAL_ACCOUNT'), null);
});

test('event seeds use verified existing IDs and never create users or reset registrations', () => {
  const experts = [1, 2, 3].map((i) => ({
    public_id: 'D21E' + String(i).padStart(9, '0'),
    account_id: '20000000-0000-4000-8000-' + String(i).padStart(12, '0'),
  }));
  assert.equal(
    choosePresenters(
      experts,
      experts.map((e) => ({ id: e.account_id, public_id: e.public_id })),
    ).length,
    3,
  );
  assert.equal(
    choosePresenters(experts, [{ id: 'wrong-id', public_id: experts[0].public_id }]).length,
    0,
  );
  const sql = eventSeedSql(experts);
  assert.equal((sql.match(/INSERT INTO webinars\(/g) ?? []).length, 6);
  assert.ok(sql.includes("r.role<>'PRESENTER'"));
  assert.ok(!sql.includes('VIANEXPERT'));
  assert.ok(!sql.includes('INSERT INTO identity_accounts'));
  assert.equal(sqlValue("O'Brien"), "'O''Brien'");
  assert.throws(() => eventSeedSql([]));
});
