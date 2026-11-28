import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-ignore Node's strip-types runner loads the explicit TypeScript extension.
import { describeProfileLink, normalizeProfileLink, normalizeProfileLinks } from '../lib/ban-links.ts';

test('an @handle becomes an Instagram link and bare addresses get https', () => {
  assert.equal(normalizeProfileLink('@pedro.berlin'), 'https://instagram.com/pedro.berlin');
  assert.equal(normalizeProfileLink('instagram.com/pedro'), 'https://instagram.com/pedro');
  assert.equal(normalizeProfileLink(' https://www.tiktok.com/@pedro '), 'https://www.tiktok.com/@pedro');
});

test('unsafe or broken links are rejected', () => {
  assert.equal(normalizeProfileLink('javascript:alert(1)'), null);
  assert.equal(normalizeProfileLink('data:text/html,hi'), null);
  assert.equal(normalizeProfileLink('not a link'), null);
  assert.equal(normalizeProfileLink('localhost'), null);
  assert.equal(normalizeProfileLink('https://user:pass@example.com'), null);
});

test('a list keeps up to three unique links and ignores empty boxes', () => {
  assert.deepEqual(normalizeProfileLinks(['@pedro', '', 'instagram.com/pedro']), ['https://instagram.com/pedro']);
  assert.equal(normalizeProfileLinks(['@a', '@b', '@c', '@d']), null);
  assert.equal(normalizeProfileLinks(['@ok', 'javascript:alert(1)']), null);
  assert.equal(normalizeProfileLinks('nope'), null);
});

test('links are labelled by site and handle', () => {
  assert.deepEqual(describeProfileLink('https://instagram.com/pedro.berlin'), { site: 'Instagram', label: '@pedro.berlin' });
  assert.deepEqual(describeProfileLink('https://www.tiktok.com/@pedro'), { site: 'TikTok', label: '@pedro' });
  assert.deepEqual(describeProfileLink('https://example.org/'), { site: 'example.org', label: '' });
});
