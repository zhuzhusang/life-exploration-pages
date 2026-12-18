import test from 'node:test';
import assert from 'node:assert/strict';
import { wheelCards, stopRotation, pointedIndex } from '../src/wheel.js';

test('rotation always stops with the requested card under the fixed pointer',()=>{
  for(const current of [0,10,300,1440,1790,3620])for(let index=0;index<12;index++){
    const target=stopRotation(current,index);
    assert.ok(target>=current+1440);
    assert.equal(pointedIndex(target),index);
  }
});
test('wheel holds 12 eligible cards and handles an empty deck safely',()=>{
  const cards=wheelCards({energy:'low',place:'home',time:5},()=>.2);
  assert.equal(cards.length,12);
  assert.ok(cards.every(card=>card.place==='home'&&card.minutes<=5));
  assert.ok(wheelCards({energy:'low',place:'outside',time:5,weather:'rain'}).every(card=>card===null));
});
