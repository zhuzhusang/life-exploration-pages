import test from 'node:test';
import assert from 'node:assert/strict';
import {makeRainItems,particleSize} from '../src/rain-items.js';
import {eligibleCards} from '../src/cards.js';
import {stickerDesigns} from '../src/adventure-stickers.js';

test('the falling choices use only the eight selected reference types',()=>{
  const items=makeRainItems({energy:'low',time:10});
  assert.equal(items.length,8);
  assert.ok(items.every(item=>item.kind==='card'));
  assert.equal(new Set(items.map(item=>item.id)).size,8);
  assert.equal(new Set(items.map(item=>item.card.id)).size,6);
  assert.deepEqual(new Set(items.map(item=>item.shape)),new Set(['note','seal','stars','label','sun','heart','orbit','burst']));
  assert.notDeepEqual(items.map(item=>item.shape),stickerDesigns.map(design=>design.shape));
  assert.ok(new Set(items.map(item=>JSON.stringify(particleSize(item,390)))).size>=8);
  assert.ok(items.filter(item=>item.kind==='card').every(item=>item.card.minutes<=10));
});
test('unseen cards take priority; empty or rainy settings do not produce unsafe cards',()=>{
  const settings={energy:'low',time:10,weather:'rain'};
  const pool=eligibleCards(settings),history=pool.slice(0,2).map(card=>card.id);
  const cards=makeRainItems(settings,history,()=>.5).filter(item=>item.kind==='card');
  assert.ok(cards.every(item=>item.card.place==='home'));
  assert.ok(cards.slice(0,pool.length-history.length).every(item=>!history.includes(item.card.id)));
  assert.deepEqual(makeRainItems({...settings,place:'outside'}),[]);
});
test('selected reference silhouettes keep their proportions on mobile',()=>{
  for(const design of stickerDesigns){
    const compact=particleSize({shape:design.shape},320),desktop=particleSize({shape:design.shape},1440);
    assert.ok(Math.abs(compact.width/compact.height-design.width/design.height)<.03);
    assert.ok(compact.width<desktop.width&&compact.height<desktop.height);
  }
});

test('long queues repeat eligible adventures with distinct sticker ids',()=>{
  const items=makeRainItems({energy:'low',time:10,weather:'rain'},[],()=>.5,160);
  assert.equal(items.length,160);assert.equal(new Set(items.map(item=>item.id)).size,160);
  assert.ok(items.every(item=>item.card.place==='home'&&item.card.minutes<=10));
  assert.equal(new Set(items.map(item=>item.shape)).size,8);
});
