import { test, expect } from '@playwright/test';

async function open(page){await page.goto('/?layout=wheel');await expect(page.getByRole('slider',{name:'体力值',exact:true})).toBeVisible();}
async function spin(page){await page.getByRole('button',{name:'抽一张探索卡',exact:true}).click();await expect(page.locator('.home-card-dialog')).toBeVisible();}

test('default homepage is compact: two sliders, one header icon and no bottom tabs',async({page})=>{
  await page.setViewportSize({width:402,height:874});await open(page);
  await expect(page.getByRole('slider')).toHaveCount(2);
  await expect(page.getByRole('navigation')).toHaveCount(0);
  await expect(page.locator('.wheel-topbar button')).toHaveCount(1);
  await expect(page.locator('.wheel-slot')).toHaveCount(12);
  const bounds=await page.locator('.compact-sliders').boundingBox();expect(bounds.height).toBeLessThan(190);
  await page.screenshot({path:'test-results/wheel-home.png',animations:'disabled'});
});

test('native sliders support keyboard and persist one/two/group participation',async({page})=>{
  await open(page);
  const energy=page.getByRole('slider',{name:'体力值',exact:true});
  const people=page.getByRole('slider',{name:'人数',exact:true});
  await energy.press('End');await expect(energy).toHaveValue('2');await expect(energy).toHaveAttribute('aria-valuetext','有劲');
  await people.press('End');await expect(people).toHaveAttribute('aria-valuetext','多人');
  await people.press('Home');await expect(people).toHaveAttribute('aria-valuetext','1 人');
  await people.press('ArrowRight');await expect(people).toHaveAttribute('aria-valuetext','2 人');
  await spin(page);await expect(page.locator('.team-note')).toBeVisible();
  await page.getByRole('button',{name:'关闭探索卡'}).click();await page.reload();
  await expect(energy).toHaveValue('2');await expect(people).toHaveValue('1');
});

test('wheel stops at the real drawn card and swap performs another correct spin',async({page})=>{
  await page.setViewportSize({width:390,height:844});await open(page);
  await page.getByRole('button',{name:'抽一张探索卡',exact:true}).click();
  await expect(page.locator('.wheel-home')).toHaveAttribute('data-state','spinning');
  await expect(page.getByRole('slider',{name:'体力值',exact:true})).toBeDisabled();
  await expect(page.locator('.card-pack-button')).toBeDisabled();
  await expect(page.locator('.home-card-dialog')).toBeVisible();
  const check=async()=>{
    const stage=page.locator('.wheel-stage');
    const selected=await stage.getAttribute('data-selected-index');
    expect(await stage.getAttribute('data-pointed-index')).toBe(selected);
    const pointed=await page.locator(`.wheel-slot[data-index="${selected}"]`).getAttribute('data-card-id');
    expect(await page.locator('.material-card').getAttribute('data-card-id')).toBe(pointed);
  };
  await check();await page.screenshot({path:'test-results/wheel-card.png',animations:'disabled'});
  await page.getByRole('button',{name:'换一张，不算失败'}).click();
  await expect(page.locator('.home-card-dialog')).toBeVisible();await check();
});

test('only chosen cards enter the card pack; data survives reload and records stay accessible',async({page})=>{
  await open(page);await spin(page);
  await expect(page.locator('.card-pack-button')).toHaveAttribute('aria-label','卡包，已选 0 张卡片');
  await page.getByRole('button',{name:'关闭探索卡'}).click();
  await page.locator('.card-pack-button').click();await expect(page.locator('.pack-empty')).toBeVisible();
  await page.getByRole('button',{name:'关闭',exact:true}).click();await spin(page);
  const title=await page.locator('.material-card h2').innerText();
  await page.getByRole('button',{name:'就做这一件小事'}).click();
  await expect(page.locator('.journey-page')).toBeVisible();
  await expect(page.locator('.card-pack-button')).toHaveAttribute('aria-label','卡包，已选 1 张卡片');
  await page.locator('.card-pack-button').click();await expect(page.locator('.pack-card')).toContainText(title);
  await page.getByRole('button',{name:'查看生活图鉴'}).click();await expect(page.getByRole('heading',{name:'我的生活图鉴'})).toBeVisible();
  await page.getByRole('link',{name:'小小探险，返回首页'}).click();
  await expect(page.getByRole('slider',{name:'人数',exact:true})).toBeVisible();
  await page.reload();await expect(page.locator('.card-pack-button')).toHaveAttribute('aria-label','卡包，已选 1 张卡片');
});

for(const width of [320,390,768])test(`wheel layout stays inside ${width}px viewport`,async({page})=>{
  await page.setViewportSize({width,height:844});await open(page);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await spin(page);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('reduced motion skips spinning choreography but still chooses the matching card',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await open(page);await spin(page);
  const stage=page.locator('.wheel-stage');expect(await stage.getAttribute('data-pointed-index')).toBe(await stage.getAttribute('data-selected-index'));
  expect(await page.locator('.wheel-turntable').evaluate(node=>getComputedStyle(node).transitionDuration)).toBe('0s');
});

test('new homepage and pointer assets load offline, and selection can be recorded',async({page,context})=>{
  await open(page);await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
  await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);await page.reload();await expect(page.getByRole('slider',{name:'体力值',exact:true})).toBeVisible();
  expect(await page.locator('.wheel-pointer').evaluate(image=>image.naturalWidth>0)).toBe(true);
  await spin(page);await page.getByRole('button',{name:'就做这一件小事'}).click();
  await page.getByRole('button',{name:'把这次发现记下来'}).click();await page.getByRole('button',{name:'收进我的图鉴'}).click();
  await expect(page.getByRole('heading',{name:'发现已经收好了。'})).toBeVisible();
  await context.setOffline(false);
});
