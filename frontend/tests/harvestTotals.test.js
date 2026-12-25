import assert from 'node:assert/strict';
import test from 'node:test';
import { formatHarvestQuantitySummary, summarizeHarvestQuantities } from '../src/utils/harvestUnits.js';

// Shared by Tổng quan, Hồ sơ, Chi phí & Thu hoạch and Báo cáo.
for (const [rows, expected] of [
  [[], '0 kg'],
  [[[1500, 'kg']], '1.500 kg'],
  [[[1.5, 'ton']], '1.500 kg'],
  [[[1, 'ton'], [500, 'kg']], '1.500 kg'],
  [[[2, 'quintal'], [300, 'kg']], '500 kg'],
  [[[1500, 'kg'], [2, 'bag']], '1.500 kg + 2 bao'],
  [[[2, 'bag']], '2 bao'],
  [[[3, 'bag'], [1250, 'piece'], [2.5, 'other']], '3 bao + 1.250 trái + 2,5 đơn vị khác'],
  [[[0.1, 'kg'], [0.2, 'kg']], '0,3 kg'],
  [[[0.4, 'kg']], '0,4 kg'],
  [[[2.45, 'ton']], '2.450 kg'],
  [[[987654.321, 'ton']], '987.654.321 kg'],
  [[[1250.5, undefined], [2, null]], '1.252,5 kg'],
]) {
  test(`Harvest total of ${JSON.stringify(rows)} is ${expected}`, () => {
    assert.equal(formatHarvestQuantitySummary(summarizeHarvestQuantities(rows.map(([quantity, unit]) => ({ quantity, unit })))), expected);
  });
}
