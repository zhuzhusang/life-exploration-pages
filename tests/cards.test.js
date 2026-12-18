import test from 'node:test';
import assert from 'node:assert/strict';
import { cards, categories, eligibleCards, drawCard, hasBingo, shuffle, startOfWeek } from '../src/cards.js';
import { validateBackup } from '../src/storage.js';
import {readFileSync} from 'node:fs';

test('all 36 cards reproduce the activity table content', () => {
  assert.equal(cards.length,36);assert.equal(new Set(cards.map(card=>card.id)).size,36);
  const rows=readFileSync(new URL('../CARD-CANDIDATES.md',import.meta.url),'utf8').split(String.fromCharCode(10)).filter(line=>['| L','| M','| H'].some(prefix=>line.startsWith(prefix))).map(line=>line.split('|').slice(1,-1).map(cell=>cell.trim()));
  assert.equal(rows.length,36);
  for(const row of rows){
    const card=cards.find(card=>card.sourceId===row[0].split(' ')[0]);assert.ok(card);
    assert.equal(card.title,row[3]);assert.equal(card.task,row[4]);assert.equal(card.preparation,row[5]);assert.equal(card.durationLabel,row[6]);assert.equal(card.reward,row[7]);
  }
  for (const card of cards) {
    assert.ok(card.title&&card.task&&card.reward&&card.preparation&&categories[card.category]);
    assert.ok(card.steps.length>=2);assert.ok(card.minutes>=card.minMinutes&&card.minMinutes>0);
    if(card.people==='team'){assert.equal(card.partySize,2);assert.equal(card.team,card.task);}else assert.equal(card.partySize,1);
  }
});
test('each strength and person choice matches exactly its six table activities',()=>{
  for(const energy of ['low','medium','high'])for(const people of ['solo','team']){
    const pool=eligibleCards({energy,people,time:180});assert.equal(pool.length,6);
    assert.ok(pool.every(card=>card.energy===energy&&card.people===people));
  }
  assert.equal(eligibleCards({energy:'high',people:'team',partySize:3,time:180}).length,0);
});
test('the two table bingo activities expose a playable nine-cell board',()=>{
  assert.deepEqual(cards.filter(card=>card.bingo).map(card=>card.sourceId),['M3','H7']);
  assert.ok(cards.filter(card=>card.bingo).every(card=>card.bingo.length===9&&new Set(card.bingo).size===9));
});
test('low energy caps duration at ten minutes, five-minute filter works', () => {
  const low = eligibleCards({energy:'low',time:180});
  assert.ok(low.length > 0); assert.ok(low.every(card=>card.minutes <= 10));
  assert.ok(eligibleCards({energy:'high',time:5}).every(card=>card.minutes<=5));
});
test('rain excludes all outdoor tasks, conflicting preferences yield no tasks', () => {
  assert.ok(eligibleCards({energy:'high',time:180,weather:'rain'}).every(card=>card.place==='home'));
  assert.equal(eligibleCards({energy:'low',time:15,weather:'rain',place:'outside'}).length,0);
});
test('draw favors unseen cards, never swaps to same card', () => {
  const prefs={energy:'low',place:'home',time:15};
  const pool=eligibleCards(prefs);
  const next=drawCard(prefs,pool.slice(0,-1).map(card=>card.id),pool[0].id,()=>0);
  assert.equal(next.id,pool.at(-1).id);
  assert.notEqual(drawCard(prefs,pool.map(card=>card.id),pool[0].id,()=>0).id,pool[0].id);
});
test('all 8 bingo lines detected, incomplete grids not completed', () => {
  for(const line of [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]) assert.ok(hasBingo(line));
  assert.equal(hasBingo([0,1,4,5]),false);
});
test('shuffle preserves original array and contents', () => {
  const original=[1,2,3,4]; const shuffled=shuffle(original,()=>0);
  assert.deepEqual(original,[1,2,3,4]); assert.deepEqual([...shuffled].sort(),original);
});
test('week starts on local Monday, Sunday belongs to previous Monday', () => {
  assert.equal(startOfWeek(new Date(2026,11,13,20)).getDate(),7);
  assert.equal(startOfWeek(new Date(2026,11,14,20)).getDate(),14);
  assert.equal(startOfWeek().getHours(),0);
});
test('backup validates records, rejects unsafe photos and duplicates', () => {
  const record={id:'one',title:'一处光',note:'不错',category:'treasure',date:'2026-12-14T08:00:00Z',energy:'low'};
  const input={app:'little-exploration',version:1,records:[record]};
  assert.equal(validateBackup(input).length,1);
  assert.throws(()=>validateBackup({...input,records:[{...record,photo:'javascript:alert(1)'}]}));
  assert.throws(()=>validateBackup({...input,records:[record,record]}));
  assert.throws(()=>validateBackup({records:[]}));
  assert.throws(()=>validateBackup({...input,records:[{...record,date:'no'}]}));
});
