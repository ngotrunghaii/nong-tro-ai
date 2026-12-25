import assert from 'node:assert/strict';
import test from 'node:test';
import { formatArea } from '../src/utils/formatUtils.js';

for (const [size, unit, expected] of [
  [0.2, 'ha', '0,2 ha'],
  [0.3, 'ha', '0,3 ha'],
  [0.5, 'ha', '0,5 ha'],
  [1.5, 'ha', '1,5 ha'],
  [10, 'ha', '10 ha'],
  [0.0001, 'ha', '0,0001 ha'],
  ['0.25', 'ha', '0,25 ha'],
  [200, 'm2', '200 m²'],
  [1000, 'm2', '1.000 m²'],
  [1234.56, 'm2', '1.234,56 m²'],
]) {
  test(`Dashboard displays ${size} ${unit} as ${expected}`, () => {
    assert.equal(formatArea(size, unit), expected);
  });
}

test('Dashboard handles missing and invalid areas safely', () => {
  for (const size of [null, undefined, NaN, Infinity, -1, '', '  ', 'abc', true, [], {}]) {
    assert.equal(formatArea(size, 'ha'), 'Chưa cập nhật', String(size));
  }
});
