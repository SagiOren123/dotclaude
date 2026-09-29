import test from 'node:test'; import assert from 'node:assert/strict';
import { isoDay, daysBetween } from './dates.js';
const d = (s) => new Date(s + 'T00:00:00Z');
test('iso pads', () => assert.equal(isoDay(d('2026-03-05')), '2026-03-05'));
test('iso month', () => assert.equal(isoDay(d('2026-12-31')), '2026-12-31'));
test('days forward', () => assert.equal(daysBetween(d('2026-01-01'), d('2026-01-11')), 10));
test('days backward', () => assert.equal(daysBetween(d('2026-01-11'), d('2026-01-01')), -10));
