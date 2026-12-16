import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchRetry } from '../scripts/lib/http.mjs';

test('réessaie après une coupure réseau', async () => {
  let n = 0;
  const fake = async () => { if (++n < 3) throw new TypeError('fetch failed'); return { ok: true, status: 200 }; };
  assert.equal((await fetchRetry('x', { fetchImpl: fake, delay: 1 })).status, 200);
  assert.equal(n, 3);
});
test('abandonne après 4 essais', async () => {
  const fake = async () => { throw new TypeError('fetch failed'); };
  await assert.rejects(fetchRetry('x', { fetchImpl: fake, delay: 1 }), /fetch failed/);
});
