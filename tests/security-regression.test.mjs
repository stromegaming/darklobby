import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const contact = await readFile(new URL('../contact.html', import.meta.url), 'utf8');
const dashboardWrapped = await readFile(new URL('../admin/dashboard.html', import.meta.url), 'utf8');
const encoded = dashboardWrapped.match(/atob\("([^"]+)"\)/);
assert.ok(encoded, 'expected dashboard source wrapper');
const dashboard = Buffer.from(encoded[1], 'base64').toString('utf8');

test('contact form HTML-encodes visitor text before persistence', () => {
  assert.match(contact, /function escapeHTML\(value\)/);
  assert.match(contact, /'&': '&amp;'/);
  assert.match(contact, /'<': '&lt;'/);
  assert.match(contact, /'"': '&quot;'/);
  assert.match(contact, /"'": '&#39;'/);
  for (const field of ['rawName', 'rawEmail', 'rawSubject', 'rawMessage']) {
    assert.match(contact, new RegExp('escapeHTML\\(' + field + '\\)'));
  }
});

test('contact form validates visitor input lengths and email format', () => {
  assert.match(contact, /rawName\.length > 100/);
  assert.match(contact, /rawEmail\.length > 254/);
  assert.match(contact, /rawSubject\.length > 150/);
  assert.match(contact, /rawMessage\.length > 5000/);
  assert.match(contact, /\/\^\[\^\\s@\]\+@\[\^\\s@\]\+\\\.\[\^\\s@\]\+\$\//);
});

test('contact form displays Firebase errors as text, not HTML', () => {
  assert.match(contact, /res\.textContent = 'Unable to send your message/);
  assert.doesNotMatch(contact, /res\.innerHTML\s*=\s*['"]Error:/);
});

test('admin contact-message renderers use safe text nodes', () => {
  assert.match(dashboard, /function renderRecentMsgs\(query\)[\s\S]*?name\.textContent = String\(m\.name/);
  assert.match(dashboard, /function renderMsgs\(query\)[\s\S]*?sender\.textContent = String\(m\.name/);
  assert.match(dashboard, /message\.textContent = '> ' \+ String\(m\.message/);
  assert.match(dashboard, /addEventListener\('click', \(\) => toggleReadStatus/);
  assert.doesNotMatch(dashboard, /function renderMsgs\(query\)[\s\S]*?m\.message[\s\S]*?innerHTML \+=/);
});
