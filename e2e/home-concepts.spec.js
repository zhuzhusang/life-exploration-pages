import { test, expect } from '@playwright/test';

for(const concept of ['candy','garden','spark']) {
  test(`${concept}: pictorial choices, loading, popup, swapping and starting`,async({page})=>{
    await page.setViewportSize({width:390,height:844});
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto(`/?home=${concept}&legacy=1`);
    await expect(page.getByRole('heading',{name:'体力值',exact:true})).toBeVisible();
    await expect(page.getByRole('heading',{name:'人数',exact:true})).toBeVisible();
    const choices=page.locator('.power-choice, .people-choice');
    await expect(choices).toHaveCount(5);
    expect(await choices.allTextContents()).toEqual(['','','','','']);
    await page.getByRole('button',{name:'体力值：有劲',exact:true}).click();
    await expect(page.getByRole('button',{name:'体力值：有劲',exact:true})).toHaveAttribute('aria-pressed','true');
    await page.getByRole('button',{name:'多人',exact:true}).click();
    await expect(page.getByRole('button',{name:'多人',exact:true})).toHaveAttribute('aria-pressed','true');
    await page.screenshot({path:`test-results/home-${concept}.png`,animations:'disabled'});
    await page.getByRole('button',{name:'抽一张探索卡'}).click();
    await expect(page.getByRole('button',{name:'正在抽卡…'})).toBeDisabled();
    await expect(page.locator('.draw-status')).toContainText(/正在/);
    await expect(page.locator('.home-card-dialog')).toBeVisible();
    await expect(page.locator('.team-note')).toBeVisible();
    const first=await page.locator('.material-card h2').innerText();
    await page.screenshot({path:`test-results/home-${concept}-card.png`,animations:'disabled'});
    await page.getByRole('button',{name:'换一张，不算失败'}).click();
    await expect(page.locator('.home-card-dialog')).toBeVisible();
    await expect(page.locator('.material-card h2')).not.toHaveText(first);
    await page.getByRole('button',{name:'就做这一件小事'}).click();
    await expect(page.locator('.journey-page')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test(`${concept}: close and Escape, no records created by drawing`,async({page})=>{
    await page.goto(`/?home=${concept}&legacy=1`);
    await page.getByRole('button',{name:'抽一张探索卡'}).click();
    await expect(page.locator('.home-card-dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.home-card-dialog')).toHaveCount(0);
    await page.getByRole('button',{name:'抽一张探索卡'}).click();
    await page.getByRole('button',{name:'关闭探索卡'}).click();
    await expect(page.locator('.home-card-dialog')).toHaveCount(0);
    await page.getByRole('button',{name:'我的图鉴',exact:true}).click();
    await expect(page.locator('.collection-item')).toHaveCount(0);
  });
}

test('comparison page presents three working embedded homepages',async({page})=>{
  await page.setViewportSize({width:1440,height:1140});
  await page.goto('/home-concepts.html');
  await expect(page.locator('iframe')).toHaveCount(3);
  for(const letter of ['A','B','C']) await expect(page.frameLocator(`iframe[title^="${letter}"]`).getByRole('button',{name:'抽一张探索卡'})).toBeVisible();
  await page.screenshot({path:'test-results/home-concepts-comparison.png',fullPage:true,animations:'disabled'});
});

test('preferences persist and interrupted loading does not open a stale dialog',async({page})=>{
  await page.goto('/?home=candy&legacy=1');
  await page.getByRole('button',{name:'体力值：一般',exact:true}).click();
  await page.getByRole('button',{name:'多人',exact:true}).click();
  await page.locator('summary').click();
  await page.getByRole('button',{name:'在家',exact:true}).click();
  await page.getByLabel('可用时间').selectOption('30');
  await page.locator('summary').click();
  await page.getByRole('button',{name:'抽一张探索卡'}).click();
  await page.getByRole('button',{name:'我的图鉴',exact:true}).click();
  await page.getByRole('button',{name:'去探索',exact:true}).click();
  await expect(page.locator('.home-card-dialog')).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('button',{name:'体力值：一般',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(page.getByRole('button',{name:'多人',exact:true})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'抽一张探索卡'}).click();
  await expect(page.locator('.card-topline')).toContainText('在家');
});
