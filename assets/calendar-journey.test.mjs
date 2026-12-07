import test from 'node:test';
import assert from 'node:assert/strict';
import { dayShareDetails, upcomingSections } from './app.js';

test('the favorites poster caption only names selected events, public URL is unchanged', () => {
  const key = '2026-12-31';
  const all = [{summary:'汤姆·里德尔'}, {summary:'钟离生日'}];
  const base = 'https://ics.hackx64.eu.org/';
  const caption = dayShareDetails(key, all.slice(1), base, '2026-12-30', {onlyFavorites:true});
  assert.match(caption.text,/我收藏的日历里，12月31日有 1 个纪念日：钟离生日/);
  assert.doesNotMatch(caption.text, /汤姆/);
  assert.equal(caption.url, dayShareDetails(key, all, base).url);
});

test('upcoming reserves space for confirmed dates even after a busy anniversary day', () => {
  const events = new Map([
    ['2026-12-07',Array.from({length:7},(_,i)=>({summary:`生日 ${i}`,calendarId:'favorites'}))],
    ['2026-12-09',[{summary:'开售',calendarId:'tour',oneOff:true}]],
  ]);
  assert.deepEqual(upcomingSections(events,'2026-12-07',14).map(section => [section.title,section.events.length]),[
    ['演出、开售与新活动',1],['纪念日与生日',5],
  ]);
  const favorites=upcomingSections(events,'2026-12-07',60,event => event.calendarId==='favorites');
  assert.equal(favorites.length,1);
  assert.equal(favorites[0].events.length,6);
});
