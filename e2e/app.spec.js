import { test, expect } from '@playwright/test';

async function open(page) {
  await page.goto('/?legacy=1');
  await expect(page.getByRole('button',{name:'抽一张探索卡'})).toBeVisible();
}
async function draw(page) {
  await page.getByRole('button',{name:'抽一张探索卡'}).click();
  await expect(page.getByRole('button',{name:'就做这一件小事'})).toBeVisible();
}
async function record(page, note='今天发现了窗边的光。') {
  await page.getByRole('button',{name:'就做这一件小事'}).click();
  await page.getByRole('button',{name:'把这次发现记下来'}).click();
  await page.getByLabel('一句话，留给以后的自己').fill(note);
  await page.getByRole('button',{name:'收进我的图鉴'}).click();
  await expect(page.getByRole('heading',{name:'发现已经收好了。'})).toBeVisible();
}

test('draw, swap, complete, record, collection and recap persist through reload',async({page})=>{
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await open(page);await draw(page);
  const first=await page.locator('.exploration-card h2').innerText();
  await page.getByRole('button',{name:'换一张，不算失败'}).click();
  await expect(page.locator('.exploration-card h2')).not.toHaveText(first);
  await record(page);
  await page.getByRole('button',{name:'看看我的图鉴'}).click();
  await expect(page.locator('.collection-item')).toHaveCount(1);
  await expect(page.locator('.collection-info')).toContainText('今天发现了窗边的光。');
  await page.reload();
  await page.getByRole('button',{name:'我的图鉴',exact:true}).click();
  await expect(page.locator('.collection-item')).toHaveCount(1);
  await page.getByRole('button',{name:'本周回顾',exact:true}).click();
  await expect(page.locator('.recap-summary')).toContainText('1 次视角');
  expect(errors).toEqual([]);
});

test('active task and note draft resume after reload without losing progress',async({page})=>{
  await open(page);await draw(page);
  await page.getByRole('button',{name:'就做这一件小事'}).click();
  await page.locator('.step-item').first().click();
  await page.getByRole('button',{name:'把这次发现记下来'}).click();
  await page.getByLabel('一句话，留给以后的自己').fill('写到一半的发现');
  await page.getByRole('button',{name:'先不记录，保留进度'}).click();
  await expect(page.getByRole('button',{name:'继续探索'})).toBeVisible();
  await page.reload();
  await page.getByRole('button',{name:'继续探索'}).click();
  await expect(page.getByLabel('一句话，留给以后的自己')).toHaveValue('写到一半的发现');
  await page.getByRole('button',{name:'回到探索'}).click();
  await expect(page.locator('.step-item').first()).toHaveAttribute('aria-pressed','true');
});

test('public park bingo detects a line, and partial exploration can also be recorded',async({page})=>{
  await open(page);
  await page.getByRole('button',{name:'玩公园宾果'}).click();
  await expect(page.locator('.bingo-board button')).toHaveCount(9);
  for(const index of [0,4,8])await page.locator('.bingo-board button').nth(index).click();
  await expect(page.locator('.bingo-progress')).toContainText('连成一条线了');
  await page.getByRole('button',{name:'把这次发现记下来'}).click();
  await page.getByRole('button',{name:'收进我的图鉴'}).click();
  await expect(page.getByRole('heading',{name:'发现已经收好了。'})).toBeVisible();
});

test('photo processing, export, import deduplication, deletion and invalid backup',async({page})=>{
  await open(page);await draw(page);
  await page.getByRole('button',{name:'就做这一件小事'}).click();
  await page.getByRole('button',{name:'把这次发现记下来'}).click();
  await page.locator('input[type=file]').setInputFiles('public/icons/icon-192.png');
  await expect(page.locator('.photo-preview img')).toBeVisible();
  await page.getByRole('button',{name:'收进我的图鉴'}).click();
  await expect(page.getByRole('heading',{name:'发现已经收好了。'})).toBeVisible();
  await page.getByRole('button',{name:'设置与备份',exact:true}).click();
  const downloaded=page.waitForEvent('download');
  await page.getByRole('button',{name:/导出图鉴备份/}).click();
  const download=await downloaded;
  const file=await download.path();
  await page.locator('input[type=file]').setInputFiles(file);
  await expect(page.getByRole('status')).toContainText('已导入 0 条');
  await page.getByRole('button',{name:'关闭',exact:true}).click();
  await page.getByRole('button',{name:'看看我的图鉴'}).click();
  await page.locator('.collection-item').click();
  await expect(page.locator('.record-detail > img')).toBeVisible();
  await page.getByRole('button',{name:'删除这条发现'}).click();
  await page.getByRole('button',{name:'确认删除'}).click();
  await expect(page.locator('.collection-item')).toHaveCount(0);
  await page.getByRole('button',{name:'设置与备份',exact:true}).click();
  await page.locator('input[type=file]').setInputFiles(file);
  await expect(page.getByRole('status')).toContainText('已导入 1 条');
  await page.locator('input[type=file]').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{"bad":true}')});
  await expect(page.locator('.modal-error')).toContainText('不是有效');
});

test('service worker caches all assets, offline reload and offline recording work',async({page,context})=>{
  await open(page);
  await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
  await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
  const cached=await page.evaluate(async()=>{const keys=await caches.keys();const cache=await caches.open(keys[0]);return (await cache.keys()).map(request=>request.url);});
  expect(cached.some(url=>url.includes('/assets/')&&url.endsWith('.js'))).toBe(true);
  expect(cached.some(url=>url.endsWith('icon-512.png'))).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('button',{name:'抽一张探索卡'})).toBeVisible();
  await draw(page);await record(page,'离线时也能留下发现');
  await page.getByRole('button',{name:'看看我的图鉴'}).click();
  await expect(page.locator('.collection-info')).toContainText('离线时也能留下发现');
  await context.setOffline(false);
});

for(const width of [320,375,390,768,1440])test(`responsive layout at ${width}px, no horizontal overflow`,async({page})=>{
  await page.setViewportSize({width,height:844});await open(page);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(width<640) {
    const action=await page.getByRole('button',{name:'抽一张探索卡'}).boundingBox();
    const nav=await page.locator('.sidebar').boundingBox();
    expect(action.y).toBeGreaterThan(0);
    expect(action.y+action.height).toBeLessThanOrEqual(nav.y);
  }
  if(width===390)await page.screenshot({path:'test-results/mobile-home.png',animations:'disabled'});
  if(width===1440)await page.screenshot({path:'test-results/desktop-home.png',fullPage:true,animations:'disabled'});
  await draw(page);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(width===390)await page.screenshot({path:'test-results/mobile-card.png',fullPage:true,animations:'disabled'});
  await page.getByRole('button',{name:'就做这一件小事'}).click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.getByRole('button',{name:'我的图鉴',exact:true}).click();
  await expect(page.getByRole('heading',{name:'我的生活图鉴'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('companion controls remain available within optional preferences',async({page})=>{
  await open(page);
  await page.getByRole('button',{name:'多人',exact:true}).click();
  await draw(page);
  await expect(page.locator('.team-note')).toContainText('各自找一个细节');
  await page.getByRole('button',{name:'就做这一件小事'}).click();
  await expect(page.locator('.companion-tip')).toContainText('TA 不想参与');
});

test('redesigned screens support landscape, enlarged text and reduced motion',async({page})=>{
  await page.setViewportSize({width:812,height:375});
  await page.emulateMedia({reducedMotion:'reduce'});
  await open(page);await draw(page);
  expect(await page.locator('.exploration-card').evaluate(element=>getComputedStyle(element).animationName)).toBe('none');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.setViewportSize({width:375,height:812});
  await page.addStyleTag({content:'p, button, label, summary, small { font-size: 20px !important; }'});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.getByRole('button',{name:'就做这一件小事'}).click();
  await expect(page.getByRole('button',{name:'把这次发现记下来'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('gallery and recap use actual records and produce responsive visual captures',async({page})=>{
  await page.setViewportSize({width:390,height:844});await open(page);
  await draw(page);await record(page,'在熟悉的地方，找到了一个新视角。');
  await page.getByRole('button',{name:'看看我的图鉴'}).click();
  await expect(page.locator('.collection-category')).toHaveCount(1);
  await page.screenshot({path:'test-results/mobile-collection.png',fullPage:true,animations:'disabled'});
  await page.getByRole('button',{name:'本周回顾',exact:true}).click();
  await expect(page.locator('.keepsake')).toHaveCount(1);
  await page.screenshot({path:'test-results/mobile-recap.png',fullPage:true,animations:'disabled'});
});

test('rain + outdoor preferences explain empty deck and never draw an unsafe outdoor task',async({page})=>{
  await open(page);
  await page.locator('summary').click();
  await page.getByRole('button',{name:'出门',exact:true}).click();
  await page.getByLabel('现在天气').selectOption('rain');
  await page.getByRole('button',{name:'抽一张探索卡'}).click();
  await expect(page.getByRole('alert')).toContainText('这个组合暂时没有合适的卡');
  await page.getByRole('button',{name:'在家',exact:true}).click();
  await draw(page);
  await expect(page.locator('.card-topline')).toContainText('在家');
});
