import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-ignore Node's strip-types runner loads the explicit TypeScript extension.
import { guestsFromLines } from '../lib/guest-import.ts';

test('pasted names become guests in one selected group and keep plus allocations', () => {
  const guests = guestsFromLines('Ana\nMaria\n• Rosario + 1\n\n', 'Friends');
  assert.deepEqual(guests.map(({ name, type, allocation }) => ({ name, type, allocation })), [
    { name: 'Ana', type: 'Friends', allocation: 1 },
    { name: 'Maria', type: 'Friends', allocation: 1 },
    { name: 'Rosario + 1', type: 'Friends', allocation: 2 },
  ]);
});

test('pasted names can be separated by commas, new lines, or both', () => {
  const guests = guestsFromLines('Ana, Maria ,Rosario + 1\nLuis,\n, Sofia', 'Friends');
  assert.deepEqual(guests.map(({ name, allocation }) => ({ name, allocation })), [
    { name: 'Ana', allocation: 1 },
    { name: 'Maria', allocation: 1 },
    { name: 'Rosario + 1', allocation: 2 },
    { name: 'Luis', allocation: 1 },
    { name: 'Sofia', allocation: 1 },
  ]);
});

test('subgroups come from the host, ignoring the PDA and Door defaults', async () => {
  // @ts-ignore Node's strip-types runner loads the explicit TypeScript extension.
  const { subgroupOf, subgroupsIn } = await import('../lib/guest-import.ts');
  assert.equal(subgroupOf('Lewis'), 'Lewis');
  assert.equal(subgroupOf(' door '), '');
  assert.equal(subgroupOf('PDA'), '');
  assert.equal(subgroupOf(null), '');
  assert.deepEqual(subgroupsIn(['Lewis', 'Door', 'maria', 'Lewis', 'PDA', '']), ['Lewis', 'maria']);
});

test('list totals count every +1 as a person', async () => {
  // @ts-ignore Node's strip-types runner loads the explicit TypeScript extension.
  const { countLabel, peopleCount } = await import('../lib/guest-import.ts');
  assert.equal(peopleCount([{ allocation: 1 }, { allocation: 2 }, { allocation: 4 }]), 7);
  assert.equal(peopleCount([{ allocation: 0 }]), 1);
  assert.equal(countLabel(7, 3), '7 people · 3 names');
  assert.equal(countLabel(2, 2), '2 people');
  assert.equal(countLabel(1, 1), '1 person');
});
