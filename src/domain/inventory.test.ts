import { expect, test } from 'vitest';
import { backupInventory, MAX_RELICS, parseInventory, referenceWarnings, formatStat } from './inventory';

export const relicFixture = { _uid: '1', set_id: '102', name: 'Musketeer of Wild Wheat', slot: 'Hands', rarity: 5, level: 15, mainstat: 'ATK', substats: [{ key: 'SPD', value: 2.59999 }], preview_substats: [{ key: 'HP', value: 38 }], reroll_substats: [{ key: 'SPD', value: 6.1 }], location: '', lock: false, discard: true };
export const scannerFixture = { source: 'reliquary_archiver', version: 4, relics: [relicFixture] };
test('legacy schema-1 backups remain readable without inventing an import time', () => {
  const legacy = parseInventory(JSON.stringify({format:'orbit-inventory', schemaVersion:1, scanner:scannerFixture}));
  expect(legacy.importedAt).toBeNull();
  expect(parseInventory(backupInventory(legacy))).toEqual(legacy);
});
test('reference metadata and import time survive backup; missing owners remain visible', () => {
  const raw = { ...scannerFixture, relics: [{ ...relicFixture, location: '1308' }], characters: [{ id: '1308', name: 'Acheron' }], light_cones: [{ id: '23024', _uid: 'cone1', name: 'Along the Passing Shore', location: '1308' }] };
  const parsed = parseInventory(JSON.stringify(raw));
  expect(referenceWarnings(parsed)).toEqual([]);
  expect(parseInventory(backupInventory(parsed))).toEqual(parsed);
  expect(referenceWarnings({ ...parsed, characters: [] })).toHaveLength(1);
  expect(() => parseInventory(JSON.stringify({ ...raw, characters: [{ id: '1308' }] }))).toThrow('characters[0].name');
  expect(() => parseInventory(JSON.stringify({ ...raw, light_cones: [...raw.light_cones, ...raw.light_cones] }))).toThrow('duplicate reference');
  expect(() => parseInventory(JSON.stringify({ ...raw, relics: [{ ...relicFixture, substats: [{ key: 'ATK', value: 20 }] }] }))).toThrow('duplicates main stat');
});
test('schema-derived exports preserve all items, precision and alternative rolls', () => {
  for (const source of ['reliquary_archiver', 'HSR-Scanner']) {
    const result = parseInventory(JSON.stringify({ ...scannerFixture, source, relics: [relicFixture, { ...relicFixture, _uid: '2', location: '1308', lock: true }] }));
    expect(result.relics).toHaveLength(2);
    expect(result.relics[0].substats[0].value).toBe(2.59999);
    expect(result.relics[0].preview[0].key).toBe('HP');
    expect(result.relics[0].reroll[0].value).toBe(6.1);
    expect(result.relics[0].discarded).toBe(true);
    expect(result.precision).toBe(source === 'HSR-Scanner' ? 'ocr' : 'packet');
    expect(parseInventory(backupInventory(result))).toEqual(result);
  }
});
test('InitialScan is supported without accepting other events or unknown versions', () => {
  expect(parseInventory(JSON.stringify({ event: 'InitialScan', data: scannerFixture })).relics).toHaveLength(1);
  for (const raw of [{ ...scannerFixture, source: 'Enka' }, { ...scannerFixture, version: 5 }, { event: 'UpdateRelics', data: scannerFixture }, { format: 'orbit-inventory', schemaVersion: 2 }]) expect(() => parseInventory(JSON.stringify(raw))).toThrow();
});
test('invalid records identify their path and never silently skip or deduplicate', () => {
  for (const change of [{ level: 16 }, { rarity: 1 }, { mainstat: 'SPD' }, { lock: 'false' }, { slot: 'Unknown' }, { substats: [{ key: 'unknown', value: 1 }] }, { substats: [{ key: 'SPD', value: -1 }] }]) {
    expect(() => parseInventory(JSON.stringify({ ...scannerFixture, relics: [relicFixture, { ...relicFixture, _uid: '2', ...change }] }))).toThrow(/relics\[1\]/);
  }
  expect(() => parseInventory(JSON.stringify({ ...scannerFixture, relics: [relicFixture, relicFixture] }))).toThrow('duplicate scanner ID');
  expect(() => parseInventory('{')).toThrow('invalid JSON');
  expect(() => parseInventory(JSON.stringify({ ...scannerFixture, relics: Array(MAX_RELICS + 1).fill(relicFixture) }))).toThrow('10,000');
  expect(() => parseInventory(' '.repeat(20 * 1024 * 1024 + 1))).toThrow('20 MiB');
});

test('stat display drops float32 noise without rounding away hidden SPD decimals', () => {
  expect(formatStat({ key: 'CRIT Rate_', value: 6.480000019073486 })).toEqual(['CRIT Rate', '6.48%']);
  expect(formatStat({ key: 'SPD', value: 2.299999952316284 })).toEqual(['SPD', '2.3']);
  expect(formatStat({ key: 'SPD', value: 4.612 })).toEqual(['SPD', '4.612']);
});
