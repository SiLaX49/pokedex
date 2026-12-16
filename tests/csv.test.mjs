import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv } from '../scripts/lib/csv.mjs';

test('parseCsv gère guillemets, virgules et retours ligne', () => {
  assert.deepEqual(parseCsv('a,b\n1,"x, ""y""\nz"\r\n2,w\n'), [['1', 'x, "y"\nz'], ['2', 'w']]);
});
