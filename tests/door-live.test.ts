import test from 'node:test';
import assert from 'node:assert/strict';
// @ts-ignore Node strip-types runner uses explicit extensions.
import { guestParty } from '../lib/door-live.ts';
// @ts-ignore Node strip-types runner uses explicit extensions.
import { admissionCount } from '../lib/door-preview.ts';
// @ts-ignore Node strip-types runner uses explicit extensions.
import { staffRoles } from '../lib/staff-roles.ts';
test('legacy guests preserve admission totals and imported notes', () => {
  const party = guestParty({ id: 8, name: 'Sample +2', guest_type: 'Artists', host: 'PDA', note: 'Existing note', allocation: 3, checked_in: 2, updated_at: '2026-09-24T12:00:00Z', door_people: null, door_version: 0 });
  assert.equal(admissionCount([party]), 2);
  assert.equal(party.people.length, 3);
  assert.equal(party.note, 'Existing note');
  assert.equal(party.people[0].events[0].staff, 'Previous check-in');
});
test('door roles can check and count; Garderobe and Club Manager are view only', () => {
  assert.equal(Object.hasOwn(staffRoles, 'bouncer'), false);
  const viewOnly = ['garderobe', 'club-manager'];
  for (const [key, role] of Object.entries(staffRoles) as [string, { permissions: readonly string[] }][]) {
    assert.ok(role.permissions.includes('read'), key);
    assert.equal(role.permissions.includes('check'), !viewOnly.includes(key), key);
    assert.equal(role.permissions.includes('counter'), !viewOnly.includes(key), key);
  }
  assert.deepEqual([...staffRoles.garderobe.permissions], ['read']);
  assert.deepEqual([...staffRoles['club-manager'].permissions], ['read']);
  assert.equal(staffRoles.manager.credentialRole, 'admin');
  assert.equal(staffRoles.downstairs.credentialRole, 'bouncer');
  assert.equal(staffRoles.picker.credentialRole, 'bouncer');
  assert.equal(staffRoles.awareness.credentialRole, 'bouncer');
});
