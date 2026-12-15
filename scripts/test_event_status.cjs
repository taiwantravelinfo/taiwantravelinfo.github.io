const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');

const source = fs.readFileSync('js/event_status.js', 'utf8');
const context = vm.createContext({});
vm.runInContext(source, context);
const timeline = vm.runInContext('EventTimeline', context);
const event = (start, end) => ({ StartDateTime: start, EndDateTime: end });
const now = '2026-12-15T12:00:00+08:00';

test('status boundaries match the App at the exact start and end', () => {
  const item = event('2026-12-15T12:00:00+08:00', '2026-12-15T13:00:00+08:00');
  assert.equal(timeline.statusOf(item, { now: '2026-12-15T11:59:59.999+08:00' }).status, 'upcoming');
  assert.equal(timeline.statusOf(item, { now }).status, 'ongoing');
  assert.equal(timeline.statusOf(item, { now: '2026-12-15T12:59:59.999+08:00' }).status, 'ongoing');
  assert.equal(timeline.statusOf(item, { now: '2026-12-15T13:00:00+08:00' }).status, 'ended');
});

test('ended activities remain visible for exactly seven days and expire one millisecond later', () => {
  const item = event('2026-12-01T12:00:00+08:00', '2026-12-08T12:00:00+08:00');
  assert.equal(timeline.statusOf(item, { now }).visible, true);
  assert.equal(timeline.filterVisibleEvents([item], { now }).length, 1);
  assert.equal(timeline.filterVisibleEvents([item], { now: '2026-12-15T12:00:00.001+08:00' }).length, 0);
});

test('date-only start and end use the whole Taiwan calendar day', () => {
  const range = timeline.parseEventDateRange('2026/12/15', '2026-12-15');
  assert.equal(range.start.toISOString(), '2026-12-14T16:00:00.000Z');
  assert.equal(range.end.toISOString(), '2026-12-15T15:59:59.000Z');
  assert.equal(timeline.statusOf(event('2026-12-15', '2026-12-15'), { now }).status, 'ongoing');
  assert.equal(timeline.parseEventDate('2026年12月15日').toISOString(), range.start.toISOString());
  assert.equal(timeline.parseEventDate('2026/12/15 09：30').toISOString(), '2026-12-15T01:30:00.000Z');
});

test('missing, malformed, impossible and reversed date ranges stay visible as unknown', () => {
  const items = [event(null, null), event('', '2026-01-01'), event('not a date', '2026-12-16'),
    event('2026-02-30', '2026-03-01'), event('2026-12-16', '2026-12-15'),
    event('2026-12-15T25:00:00', '2026-12-16'), event('2026-12-15', undefined)];
  for (const item of items) {
    const result = timeline.statusOf(item, { now });
    assert.equal(result.status, 'unknown');
    assert.equal(result.label, '時間未知');
    assert.equal(result.visible, true);
  }
  assert.equal(timeline.filterVisibleEvents(items, { now }).length, items.length);
  assert.equal(timeline.parseEventDate('2024-02-29').toISOString(), '2024-02-28T16:00:00.000Z');
  assert.equal(timeline.parseEventDate('2026-02-29'), null);
});

test('future activities have no horizon limit and no unrequested year or cancellation filter', () => {
  const items = [event('2028-01-01', '2028-01-02'), event('2126-01-01', '2126-01-02'),
    { ...event('2026-12-14', '2026-12-16'), EventStatus: 'EventCancelled' }];
  assert.equal(timeline.prepareEvents(items, { now }).length, 3);
  assert.equal(timeline.statusOf(items[2], { now }).status, 'ongoing');
});

test('sort order is ongoing → upcoming → ended → unknown, preserving order within groups', () => {
  const ongoing = event('2026-12-14', '2026-12-16');
  const upcoming = event('2027-01-01', '2027-01-03');
  const ended = event('2026-12-10', '2026-12-11');
  const unknown = event('', '');
  const expired = event('2025-01-01', '2025-01-02');
  const upcoming2 = event('2028-01-01', '2028-01-02');
  const input = [unknown, upcoming, ended, ongoing, expired, upcoming2];
  const output = Array.from(timeline.prepareEvents(input, { now }));
  assert.deepEqual(output, [ongoing, upcoming, upcoming2, ended, unknown]);
  assert.equal(input[0], unknown);
  assert.ok(!('status' in ongoing));
});

test('App start/end aliases, explicit ISO offsets and Taiwan-local timestamps agree', () => {
  const item = { start: '2026-12-15T10:00:00', end: '2026-12-15T13:00:00' };
  assert.equal(timeline.statusOf(item, { now }).status, 'ongoing');
  for (const text of ['2026-12-15T10:00:00+08:00', '2026-12-15T02:00:00Z', '2026-12-14T21:00:00-05:00']) {
    assert.equal(timeline.parseEventDate(text).toISOString(), '2026-12-15T02:00:00.000Z');
  }
});

test('date interpretation is identical in browsers with different system timezones', () => {
  const script = `${source}\nprocess.stdout.write(EventTimeline.parseEventDate('2026-12-15').toISOString());`;
  for (const timezone of ['UTC', 'Asia/Taipei', 'America/Los_Angeles']) {
    const result = execFileSync(process.execPath, ['-e', script], { env: { ...process.env, TZ: timezone }, encoding: 'utf8' });
    assert.equal(result, '2026-12-14T16:00:00.000Z');
  }
});

test('all 12 site languages have status labels and requested semantic colors', () => {
  for (const lang of ['zh-TW', 'en', 'ja', 'ko', 'th', 'vi', 'ms', 'fil', 'hi', 'id', 'es', 'de']) {
    for (const status of ['upcoming', 'ongoing', 'ended', 'unknown']) assert.ok(timeline.label(status, lang));
  }
  assert.equal(timeline.label('unknown', 'vi'), 'Không rõ thời gian');
  assert.equal(timeline.label('upcoming', 'zh'), '尚未開始');
  assert.equal(timeline.label('ongoing', 'unsupported'), 'Ongoing');
  assert.equal(timeline.COLORS.upcoming, '#24344A');
  assert.equal(timeline.COLORS.ongoing, '#647653');
  assert.equal(timeline.COLORS.ended, '#C84938');
});
