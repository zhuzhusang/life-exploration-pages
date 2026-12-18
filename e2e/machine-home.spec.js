import {test,expect} from '@playwright/test';
import {cards,categories} from '../src/cards.js';

async function open(page){await page.goto('/?layout=machine');await expect(page.locator('.hotel-device')).toBeVisible();}
async function draw(page){await page.getByRole('button',{name:'抽一张探索卡',exact:true}).click();await expect(page.locator('.home-card-dialog')).toBeVisible();}

test('hotel machine integrates two sliders and keeps one card-pack icon',async({page})=>{
  await page.setViewportSize({width:402,height:874});await open(page);
  await expect(page.locator('.hotel-face input[type=range]')).toHaveCount(2);
  await expect(page.locator('.hotel-reel')).toHaveCount(4);
  await expect(page.getByRole('navigation')).toHaveCount(0);
  await expect(page.locator('.wheel-topbar button')).toHaveCount(1);
  await page.screenshot({path:'test-results/machine-home.png',animations:'disabled'});
});

test('reels settle to the real chosen card, with actual duration and participation',async({page})=>{
  await page.setViewportSize({width:390,height:844});await open(page);
  await page.getByRole('slider',{name:'人数',exact:true}).press('End');
  await page.getByRole('button',{name:'抽一张探索卡',exact:true}).click();
  await expect(page.locator('.machine-home')).toHaveAttribute('data-state','rolling');
  await expect(page.locator('.card-pack-button')).toBeDisabled();
  await expect(page.getByRole('slider',{name:'体力值',exact:true})).toBeDisabled();
  await expect(page.locator('.home-card-dialog')).toBeVisible();
  const id=await page.locator('.material-card').getAttribute('data-card-id');
  const card=cards.find(card=>card.id===id);
  expect(await page.locator('.hotel-reel-window').getAttribute('data-card-id')).toBe(id);
  const values=await page.locator('.hotel-reel-strip>span:last-child').allTextContents();
  expect(values).toEqual([categories[card.category].name,String(card.minutes),card.place==='home'?'在家':'出门','3+']);
  await page.screenshot({path:'test-results/machine-card.png',animations:'disabled'});
  await page.getByRole('button',{name:'关闭探索卡'}).click();
  await page.screenshot({path:'test-results/machine-result.png',animations:'disabled'});
});

test('dragging the physical lever draws once and selecting persists the card pack',async({page})=>{
  await page.setViewportSize({width:390,height:844});await open(page);
  const box=await page.locator('.hotel-lever').boundingBox();
  await page.mouse.move(box.x+35,box.y+24);await page.mouse.down();
  await page.mouse.move(box.x+35,box.y+66,{steps:5});await page.mouse.up();
  await expect(page.locator('.home-card-dialog')).toBeVisible();
  await expect(page.locator('.card-pack-button')).toHaveAttribute('aria-label','卡包，已选 0 张卡片');
  await page.getByRole('button',{name:'就做这一件小事'}).click();
  await expect(page.locator('.journey-page')).toBeVisible();
  await expect(page.locator('.card-pack-button')).toHaveAttribute('aria-label','卡包，已选 1 张卡片');
  await page.reload();await expect(page.locator('.card-pack-button')).toHaveAttribute('aria-label','卡包，已选 1 张卡片');
});

for(const width of [320,390,768])test(`hotel machine stays within ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:844});await open(page);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await draw(page);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('reduced motion and offline drawing still work',async({page,context})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await open(page);
  await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
  await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);await page.reload();await draw(page);
  expect(await page.locator('.hotel-reel-strip').first().evaluate(node=>getComputedStyle(node).animationName)).toBe('none');
  await page.getByRole('button',{name:'关闭探索卡'}).click();await context.setOffline(false);
});
