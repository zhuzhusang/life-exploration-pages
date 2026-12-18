import test from 'node:test';
import assert from 'node:assert/strict';
import {createStickerFall,fallLimit} from '../src/sticker-fall.js';
import {makeRainItems} from '../src/rain-items.js';

const seeded=initial=>{let seed=initial;return()=>((seed=seed*16807%2147483647)-1)/2147483646;};
test('initial entries appear one second earlier without changing selection, speed or later cycles',()=>{
  const items=makeRainItems({energy:'low',time:10},[],seeded(7),16);
  const original=createStickerFall(items,1388,748,{random:seeded(29),viewportWidth:1440});
  const earlier=createStickerFall(items,1388,748,{random:seeded(29),viewportWidth:1440,initialLead:1});
  try{
    original.step();earlier.step();
    const before=original.objects.find(object=>object.released),after=earlier.objects.find(object=>object.released);
    assert.equal(after.index,before.index);assert.equal(after.speed,before.speed);
    assert.equal(after.angle,before.angle);assert.equal(after.position.x,before.position.x);
    assert.ok(Math.abs(after.position.y-before.position.y-before.speed)<.0001);
    original.completeFall(before.index,0);earlier.completeFall(after.index,0);
    assert.deepEqual(after.position,before.position);
    assert.equal(after.speed,before.speed);assert.ok(after.position.y+earlier.halfBounds(after).y<0);
  }finally{original.destroy();earlier.destroy();}
});
for(const [width,height,viewportWidth] of [[292,712,320],[362,716,390],[1388,748,1440],[800,260,844]]){
  test('random stickers enter above '+width+' × '+height+' and fall continuously through the bottom',()=>{
    const random=seeded(29),items=makeRainItems({energy:'low',time:10},[],random,fallLimit(width,height,viewportWidth));
    const world=createStickerFall(items,width,height,{random,viewportWidth});
    try {
      assert.ok(world.objects.every(object=>object.position.y+world.halfBounds(object).y<0&&!object.released));
      assert.ok(world.objects.every(object=>object.speed>=60&&object.speed<=92));
      const previous=new Map();
      for(let tick=0;tick<3600;tick++){
        world.step();
        for(const object of world.objects){
          const old=previous.get(object.index),half=world.halfBounds(object);
          if(old&&object.cycles===old.cycles&&old.released&&object.released)assert.ok(object.position.y>old.y);
          if(old&&object.cycles>old.cycles){
            assert.ok(old.y-old.half>height+8,'Sticker recycled before clearing the bottom');
            assert.ok(object.position.y+half.y<0,'Sticker reappeared within the frame');
          }
          assert.ok(object.position.x-half.x>=width*.07-.1&&object.position.x+half.x<=width*.93+.1);
          previous.set(object.index,{y:object.position.y,half:half.y,released:object.released,cycles:object.cycles});
        }
      }
      assert.ok(world.objects.every(object=>object.cycles>=1));assert.equal(world.settled,false);
      assert.notDeepEqual(world.events.slice(0,8).map(event=>event.index),[0,1,2,3,4,5,6,7]);
      const gaps=world.events.slice(1).map((event,index)=>event.at-world.events[index].at);
      assert.ok(new Set(gaps.map(gap=>Math.round(gap))).size>3,'Arrivals use an even cadence');
    }finally{world.destroy();}
  });
}

test('resizing preserves progress above and within the frame instead of spawning in the middle',()=>{
  const items=makeRainItems({energy:'low',time:10},[],seeded(7),16);
  const original=createStickerFall(items,1388,748,{random:seeded(29),viewportWidth:1440});
  let resized;
  try {
    for(let tick=0;tick<120;tick++)original.step();
    const positions=original.objects.map(object=>({x:object.position.x/original.width,y:object.position.y/original.height,angle:object.angle,speed:object.speed,released:object.released,cycles:object.cycles}));
    resized=createStickerFall(items,292,712,{viewportWidth:320,positions,random:seeded(7)});
    for(const object of resized.objects){
      assert.equal(object.released,positions[object.index].released);
      assert.ok(Math.abs(object.position.y/resized.height-positions[object.index].y)<.0001);
    }
  }finally{original.destroy();resized?.destroy();}
});

test('reduced motion shows selectable static artwork without a falling animation',()=>{
  const world=createStickerFall(makeRainItems({energy:'low',time:10},[],seeded(7),16),292,712,{reduced:true,viewportWidth:320});
  try {
    assert.equal(world.settled,true);assert.ok(world.objects.every(object=>object.released));
    const before=world.objects.map(object=>({...object.position}));world.step(1000);
    assert.deepEqual(world.objects.map(object=>({...object.position})),before);
    for(const object of world.objects){const half=world.halfBounds(object);assert.ok(object.position.y-half.y>=0&&object.position.y+half.y<=world.height);}
  }finally{world.destroy();}
});

test('a stale browser animation completion cannot recycle a new fall',()=>{
  const world=createStickerFall(makeRainItems({energy:'low',time:10},[],seeded(7),16),362,716,{random:seeded(29),viewportWidth:390});
  try {
    world.step();const object=world.objects.find(object=>object.released),cycle=object.cycles;
    world.completeFall(object.index,cycle);
    assert.equal(object.cycles,cycle+1);assert.equal(object.released,false);
    assert.ok(object.position.y+world.halfBounds(object).y<0);
    world.completeFall(object.index,cycle);assert.equal(object.cycles,cycle+1);
  }finally{world.destroy();}
});
