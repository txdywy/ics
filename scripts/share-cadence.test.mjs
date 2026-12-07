import test from 'node:test';
import assert from 'node:assert/strict';
import { calendarShareSpec, shareSpecs } from './share.mjs';

const url = 'https://ics.hackx64.eu.org/';
const demo = {title: '测试', eventCount: 4, share: {slug: 'demo', url: url + 'demo.html'}};
test('share specs invalidate portraits and OG images only when one-off metadata changes', () => {
  const annual = calendarShareSpec(demo);
  assert.equal(Object.hasOwn(annual, 'oneOffCount'), false);
  assert.equal(annual.hash, calendarShareSpec({...demo, oneOffCount: 0}).hash);
  const oneOff = calendarShareSpec({...demo, oneOffCount: 1});
  assert.equal(oneOff.oneOffCount, 1);
  assert.notEqual(annual.hash, oneOff.hash);
  assert.notEqual(oneOff.hash, calendarShareSpec({...demo, oneOffCount: 4}).hash);
  assert.equal(shareSpecs({calendars: [demo]}, url)[0].hash,
    shareSpecs({calendars: [{...demo, oneOffCount: 1}]}, url)[0].hash);
});

