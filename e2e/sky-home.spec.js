import {test,expect} from '@playwright/test';
import {stickerDesigns} from '../src/adventure-stickers.js';
import {cards} from '../src/cards.js';

async function open(page){await page.goto('/');await expect(page.getByRole('button',{name:'开始',exact:true})).toBeVisible();await page.evaluate(()=>Promise.all(['meadow.png','brush-mask.svg','setup-ticket.svg','setup-ticket-rule.svg'].map(name=>{const image=new Image();image.src=`/sky/${name}`;return image.decode();})));}
async function launch(page){await page.getByRole('button',{name:'开始',exact:true}).click();expect(await page.locator('.rain-card').count()).toBeGreaterThan(12);await expect(page.locator('.rain-card[data-in-frame=true]').first()).toBeVisible();}
async function settle(page){await expect(page.locator('.sky-home')).toHaveAttribute('data-physics','settled',{timeout:30000});}

for(const [energy,label] of [['low','很懒'],['medium','一般'],['high','有劲']])for(const people of ['solo','team']){
  test('activity table content and filtering: '+energy+'/'+people,async({page})=>{
    await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});await open(page);
    await page.getByRole('radio',{name:label,exact:true}).check();
    await page.getByRole('radio',{name:people==='solo'?'1 人':'2 人',exact:true}).check();
    await launch(page);
    const expected=cards.filter(card=>card.energy===energy&&card.people===people);
    expect(expected).toHaveLength(6);
    const ids=await page.locator('.rain-card').evaluateAll(nodes=>[...new Set(nodes.map(node=>node.dataset.cardId))].sort());
    expect(ids).toEqual(expected.map(card=>card.id).sort());
    for(const card of expected){
      await page.locator('.rain-card[data-card-id="'+card.id+'"][data-in-frame=true]').first().click();
      await expect(page.locator('.sky-card-dialog h2')).toHaveText(card.title);
      await expect(page.locator('.sky-card-dialog .card-task')).toHaveText(card.task);
      await expect(page.locator('.sky-card-dialog .card-preparation')).toHaveText('准备：'+card.preparation);
      await expect(page.locator('.sky-card-dialog .card-outcome')).toHaveText('完成后：'+card.reward);
      await page.getByRole('button',{name:'关闭',exact:true}).click();
      await expect(page.locator('.sky-card-dialog')).toHaveCount(0);
    }
  });
}

for(const [sourceId,energyLabel,peopleLabel] of [['M3','一般','1 人'],['H7','有劲','2 人']]){
  test('table bingo activity '+sourceId+' opens its nine-cell game',async({page})=>{
    await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});await open(page);
    await page.getByRole('radio',{name:energyLabel,exact:true}).check();await page.getByRole('radio',{name:peopleLabel,exact:true}).check();await launch(page);
    const card=cards.find(card=>card.sourceId===sourceId);
    await page.locator('.rain-card[data-card-id="'+card.id+'"][data-in-frame=true]').first().click();
    await page.getByRole('button',{name:'去看看',exact:true}).click();
    await expect(page.locator('.journey-page h1')).toHaveText(card.title);
    await expect(page.locator('.journey-page .page-heading')).toContainText(card.durationLabel);
    await expect(page.locator('.bingo-instruction')).toHaveText(card.task);await expect(page.locator('.bingo-board button')).toHaveCount(9);
    for(const index of [0,1,2])await page.locator('.bingo-board button').nth(index).click();
    await expect(page.locator('.bingo-progress')).toContainText('连成一条线');
  });
}

test('reference palette, center setup and absolutely no falling items before start',async({page})=>{
  await page.setViewportSize({width:390,height:844});await open(page);
  await expect(page.getByRole('group',{name:'强度'})).toBeVisible();await expect(page.getByRole('group',{name:'人数',exact:true})).toBeVisible();
  await expect(page.getByRole('radio')).toHaveCount(5);await expect(page.getByRole('slider')).toHaveCount(0);
  await expect(page.locator('.sky-particle')).toHaveCount(0);
  await expect(page.locator('.sky-home')).toHaveAttribute('data-started','false');
  await expect(page.locator('.sky-intro')).toHaveCount(0);
  await page.getByRole('radio',{name:'2 人',exact:true}).check();
  await expect(page.locator('.sky-particle')).toHaveCount(0);
  await page.evaluate(async()=>{await document.fonts.ready;});
  await page.screenshot({path:'test-results/sky-before-start.png'});
});

test('Figma setup options retain keyboard selection and persistence',async({page})=>{
  await page.setViewportSize({width:390,height:844});await open(page);
  const energy=page.getByRole('group',{name:'强度'}),people=page.getByRole('group',{name:'人数',exact:true});
  await expect(energy.getByRole('radio',{name:'很懒'})).toBeChecked();
  await energy.getByRole('radio',{name:'很懒'}).focus();await page.keyboard.press('ArrowRight');
  await expect(energy.getByRole('radio',{name:'一般'})).toBeChecked();
  await people.getByRole('radio',{name:'2 人',exact:true}).check();
  await expect.poll(()=>page.evaluate(()=>new Promise((resolve,reject)=>{
    const request=indexedDB.open('little-exploration',1);
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{const db=request.result,read=db.transaction('data').objectStore('data').get('settings');read.onsuccess=()=>{resolve(read.result?.partySize);db.close();};read.onerror=()=>{reject(read.error);db.close();};};
  }))).toBe(2);
  await page.reload();await expect(page.getByRole('button',{name:'开始',exact:true})).toBeVisible();
  await expect(energy.getByRole('radio',{name:'一般'})).toBeChecked();await expect(people.getByRole('radio',{name:'2 人',exact:true})).toBeChecked();
  await expect(page.locator('.sky-option-input:checked')).toHaveCount(2);
  await expect(page.locator('.sky-option-label,.sky-setup-ticket')).toHaveCount(0);
  await expect(page.locator('.sky-setup .sky-option')).toHaveCount(5);await expect(page.locator('.sky-setup .sky-start-button')).toHaveCount(1);
  expect(await page.locator('.sky-option').first().evaluate(node=>getComputedStyle(node).fontFamily)).toContain('Smiley');
  await page.screenshot({path:'test-results/sticker-options-mobile.png'});
  await launch(page);await page.getByRole('button',{name:'重新开始'}).click();
  await expect(energy.getByRole('radio',{name:'一般'})).toBeChecked();await expect(people.getByRole('radio',{name:'2 人',exact:true})).toBeChecked();
});

test('meadow uses an irregular brush mask with a pink edge and green field',async({page})=>{
  await page.setViewportSize({width:1440,height:900});await open(page);
  const style=await page.evaluate(()=>{
    const home=getComputedStyle(document.querySelector('.sky-home'));
    const shell=getComputedStyle(document.querySelector('.app-shell'));
    const view=getComputedStyle(document.querySelector('.sky-brush-view'));
    const frame=getComputedStyle(document.querySelector('.sky-brush-frame'));
    return {base:shell.backgroundColor,scene:home.backgroundColor,image:view.backgroundImage,mask:view.maskImage,borderMask:frame.maskImage,border:frame.backgroundColor,pointer:frame.pointerEvents};
  });
  expect(style.base).toBe('rgb(192, 250, 8)');
  expect(style.scene).toBe('rgba(0, 0, 0, 0)');
  expect(style.image).toContain('/sky/meadow.png');expect(style.mask).toContain('/sky/brush-mask.svg');
  expect(style.borderMask).toContain('/sky/brush-mask.svg');expect(style.border).toBe('oklch(0.863248 0.0825583 355.69)');expect(style.pointer).toBe('none');
  await expect(page.locator('.sky-binocular-frame,.sky-binocular-view')).toHaveCount(0);
  await expect(page.getByRole('link',{name:'小小探险，返回首页'})).toHaveCount(0);
  for(const asset of ['meadow.png','brush-mask.svg']){
    const response=await page.request.get(`/sky/${asset}`);expect(response.ok()).toBe(true);expect((await response.body()).length).toBeGreaterThan(1000);
  }
  await launch(page);
  expect(await page.getByRole('button',{name:'重新开始',exact:true}).evaluate(node=>getComputedStyle(node).borderRadius)).toBe('100px');
  await page.screenshot({path:'test-results/brush-desktop.png'});
});

test('starting streams reference stickers; clicking opens one card with integrated black buttons',async({page})=>{
  await page.setViewportSize({width:390,height:844});await open(page);await launch(page);
  await expect(page.locator('.sky-launch')).toHaveCount(0);
  await expect(page.locator('.rain-guidance,.rain-category,.rain-card-stamp')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'重新开始',exact:true})).toBeVisible();
  await expect(page.locator('.sky-bottom-bar')).toHaveText('重新开始');
  await expect(page.locator('.rain-sticker')).toHaveCount(0);
  expect(await page.locator('.adventure-sticker-face').count()).toBeGreaterThan(12);
  await expect(page.locator('.rain-title')).toHaveCount(0);
  expect(await page.locator('.rain-card').evaluateAll(nodes=>new Set(nodes.map(node=>node.dataset.cardId)).size)).toBe(6);
  for(const design of stickerDesigns)expect(await page.locator('.rain-card.shape-'+design.shape).count()).toBeGreaterThan(0);
  for(const design of stickerDesigns){
    const images=page.locator('.sticker-'+design.shape+' img');
    expect(await images.evaluateAll(nodes=>[...new Set(nodes.map(node=>new URL(node.src).pathname))])).toEqual(['/sky/stickers/'+design.asset]);
  }
  expect(await page.locator('.adventure-sticker-face').evaluateAll(nodes=>[...new Set(nodes.map(node=>node.className.split(' ').at(-1)))].sort())).toEqual(stickerDesigns.map(design=>'sticker-'+design.shape).sort());
  const assets=await page.locator('.adventure-sticker-face img').evaluateAll(images=>Promise.all(images.map(image=>image.decode().then(()=>image.naturalWidth>0))));
  expect(assets.every(Boolean)).toBe(true);
  await expect(page.locator('.sky-home')).toHaveAttribute('data-physics','falling');
  await expect(page.locator('.rain-card[data-in-frame=true]').first()).toBeInViewport();
  await page.screenshot({path:'test-results/sky-after-start.png'});
  const visibleIndex=await page.locator('.rain-card').evaluateAll(nodes=>nodes.findIndex(node=>{const r=node.getBoundingClientRect();return document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.closest('.rain-card')===node;}));
  expect(visibleIndex).toBeGreaterThanOrEqual(0);
  const first=page.locator('.rain-card').nth(visibleIndex);const id=await first.getAttribute('data-card-id');
  await first.focus();await page.keyboard.press('Enter');
  await expect(page.locator('.sky-card-dialog')).toBeVisible();
  await expect(page.locator('.material-card')).toHaveAttribute('data-card-id',id);
  await expect(page.locator('.sky-card-dialog .card-topline,.sky-card-dialog .reward')).toHaveCount(0);
  await expect(page.locator('.sky-card-dialog .draw-dialog-head')).toHaveCount(0);
  await expect(page.locator('.sky-card-dialog > article')).toHaveCount(1);
  await expect(page.locator('.sky-card-dialog > .draw-dialog-actions')).toHaveCount(0);
  await expect(page.locator('.sky-card-dialog article .draw-dialog-actions')).toHaveCount(1);
  await expect(page.locator('.sky-card-dialog')).not.toContainText('探索卡');
  await expect(page.locator('.sky-card-dialog')).not.toContainText('不算失败');
  await expect(page.locator('.sky-card-dialog')).not.toContainText('分钟');
  await expect(page.getByRole('button',{name:'换一张',exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'去看看',exact:true})).toHaveCSS('background-color','rgb(0, 0, 0)');
  await expect(page.getByRole('button',{name:'换一张',exact:true})).toHaveCSS('border-top-color','rgb(0, 0, 0)');
  await page.getByRole('button',{name:'换一张',exact:true}).click();
  await expect(page.locator('.sky-card-dialog > article')).toHaveCount(1);
  expect(await page.locator('.material-card').getAttribute('data-card-id')).not.toBe(id);
  await page.locator('.material-card').evaluate(node=>Promise.all(node.getAnimations().map(animation=>animation.finished)));
  await page.screenshot({path:'test-results/sky-card-expanded.png'});
});

test('objects actually descend after start rather than appearing as a static layout',async({page})=>{
  await open(page);await launch(page);
  const first=page.locator('.rain-card[data-in-frame=true]').first();await expect(first).toBeVisible();
  const before=await first.evaluate(node=>getComputedStyle(node).transform);
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))));
  expect(await first.evaluate(node=>getComputedStyle(node).transform)).not.toBe(before);
});

test('all eight fixed stickers have transparent exterior pixels and keep their cream borders',async({page})=>{
  await open(page);
  const results=await page.evaluate(async assets=>Promise.all(assets.map(async asset=>{
    const image=new Image();image.src='/sky/stickers/'+asset;await image.decode();
    const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
    const context=canvas.getContext('2d');context.drawImage(image,0,0);
    const pixels=context.getImageData(0,0,canvas.width,canvas.height).data;
    let transparent=0,opaque=0,cream=0;
    for(let p=0;p<pixels.length;p+=4){if(pixels[p+3]===0)transparent++;if(pixels[p+3]>250)opaque++;if(pixels[p]===255&&pixels[p+1]===253&&pixels[p+2]===247&&pixels[p+3]===255)cream++;}
    const corners=[0,canvas.width-1,(canvas.height-1)*canvas.width,canvas.width*canvas.height-1].map(index=>pixels[index*4+3]);
    const interior=[[.35,.55],[.5,.5],[.6,.6]].map(([x,y])=>pixels[(Math.floor(y*canvas.height)*canvas.width+Math.floor(x*canvas.width))*4+3]);
    return {asset,transparent:transparent/(canvas.width*canvas.height),opaque:opaque/(canvas.width*canvas.height),cream,corners,interior};
  })),stickerDesigns.map(design=>design.asset));
  for(const result of results){expect(result.corners.every(alpha=>alpha<8)).toBe(true);expect(result.transparent).toBeGreaterThan(.1);expect(result.opaque).toBeGreaterThan(.25);}
  expect(results.find(result=>result.asset==='selected/note.svg').cream).toBeGreaterThan(100);
  for(const result of results.filter(result=>/heart|orbit/.test(result.asset)))expect(result.interior.every(alpha=>alpha>=250)).toBe(true);
});

test('native linear animation moves smoothly at the slower speed without per-frame style writes',async({page})=>{
  await page.setViewportSize({width:1440,height:900});await open(page);await launch(page);
  const result=await page.locator('.rain-card[data-in-frame=true]').first().evaluate(node=>new Promise(resolve=>{
    const animation=node.getAnimations()[0],timing=animation.effect.getTiming(),keyframes=animation.effect.getKeyframes();
    const y=frame=>Number(frame.transform.match(/translate3d\([^,]+,([^p]+)px/)[1]);
    const speed=(y(keyframes.at(-1))-y(keyframes[0]))/timing.duration*1000;
    let mutations=0,last=null,frames=0,zero=0,start=null,distance=0,duration=0;
    const observer=new MutationObserver(records=>mutations+=records.length);observer.observe(node,{attributes:true,attributeFilter:['style']});
    function sample(time){
      const top=node.getBoundingClientRect().top;frames++;start??=time;
      if(last){const dy=top-last.top,dt=time-last.time;distance+=dy;duration+=dt;if(dy===0)zero++;}
      last={top,time};
      if(time-start>=1600){observer.disconnect();resolve({frames,zero,mutations,speed,actualSpeed:distance/duration*1000,easing:timing.easing,playState:animation.playState});}
      else requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  }));
  expect(result.easing).toBe('linear');expect(result.playState).toBe('running');
  expect(result.speed).toBeGreaterThanOrEqual(59.9);expect(result.speed).toBeLessThanOrEqual(92.1);
  expect(Math.abs(result.actualSpeed-result.speed)).toBeLessThan(4);expect(result.mutations).toBe(0);
  expect(result.frames).toBeGreaterThan(20);expect(result.zero/result.frames).toBeLessThan(.1);
  await page.screenshot({path:'test-results/sticker-fall-desktop.png'});
});

test('native fall begins above the matching brush mask and recycles only after clearing the bottom',async({page})=>{
  await page.setViewportSize({width:390,height:844});await open(page);await launch(page);
  const layers=await page.evaluate(()=>{
    const particles=document.querySelector('.sky-particle-frame'),photo=document.querySelector('.sky-brush-view');
    const a=particles.getBoundingClientRect(),b=photo.getBoundingClientRect();
    const startPositions=[...document.querySelectorAll('.rain-card')].filter(node=>node.getAnimations().length).map(node=>{
      const animation=node.getAnimations()[0],initial=animation.effect.getKeyframes()[0];
      return Number(initial.transform.match(/translate3d\([^,]+,([^p]+)px/)[1]);
    });
    return {mask:getComputedStyle(particles).maskImage,dx:a.left-b.left,dy:a.top-b.top,width:a.width-b.width,height:a.height-b.height,startPositions};
  });
  expect(layers.mask).toContain('/sky/brush-mask.svg');expect(layers.dx).toBe(0);expect(layers.dy).toBe(0);expect(layers.width).toBe(0);expect(layers.height).toBe(0);
  expect(layers.startPositions.every(y=>y<0)).toBe(true);
  const target=page.locator('.rain-card[data-in-frame=true]').first();
  const id=await target.getAttribute('data-rain-id');
  const animationTarget=page.locator('.rain-card[data-rain-id="'+id+'"]');
  const cycle=Number(await animationTarget.getAttribute('data-cycles'));
  await animationTarget.evaluate(node=>{
    const animation=node.getAnimations()[0];animation.play();animation.currentTime=animation.effect.getTiming().duration-80;
  });
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const cleared=await animationTarget.evaluate(node=>node.querySelector('img').getBoundingClientRect().top>document.querySelector('.sky-particle-stage').getBoundingClientRect().bottom);
  expect(cleared).toBe(true);
  await expect.poll(async()=>Number(await animationTarget.getAttribute('data-cycles'))).toBeGreaterThan(cycle);
  const reset=await animationTarget.evaluate(node=>node.querySelector('img').getBoundingClientRect().bottom<document.querySelector('.sky-particle-stage').getBoundingClientRect().top+4);
  expect(reset).toBe(true);await expect(page.locator('.sky-home')).toHaveAttribute('data-physics','falling');
  await page.screenshot({path:'test-results/sticker-fall-mobile.png'});
});

test('resizing keeps the side margins and preserves native animation',async({page})=>{
  await page.setViewportSize({width:1440,height:900});await open(page);await launch(page);
  await page.setViewportSize({width:320,height:844});
  await expect.poll(()=>page.locator('.rain-card[data-released=true]').evaluateAll(nodes=>{
    const stage=document.querySelector('.sky-particle-stage').getBoundingClientRect();
    return nodes.filter(node=>{const r=node.querySelector('img').getBoundingClientRect();return r.left<stage.left-1||r.right>stage.right+1;}).length;
  })).toBe(0);
  expect(await page.locator('.rain-card[data-released=true]').evaluateAll(nodes=>nodes.every(node=>node.getAnimations().some(animation=>animation.effect.getTiming().easing==='linear')))).toBe(true);
  await expect(page.locator('.sky-home')).toHaveAttribute('data-physics','falling');
  await page.screenshot({path:'test-results/sticker-fall-resized.png'});
});

test('card expansion pauses the world; selected card and record persist',async({page})=>{
  await page.setViewportSize({width:390,height:844});await open(page);await launch(page);
  const first=page.locator('.rain-card[data-in-frame=true]').first();await expect(first).toBeVisible();
  await first.focus();await page.keyboard.press('Enter');await expect(page.locator('.sky-card-dialog')).toBeVisible();
  const before=await page.locator('.sky-particle').evaluateAll(nodes=>nodes.map(node=>getComputedStyle(node).transform));
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const after=await page.locator('.sky-particle').evaluateAll(nodes=>nodes.map(node=>getComputedStyle(node).transform));expect(after).toEqual(before);
  expect(await page.locator('.sky-particle').evaluateAll(nodes=>nodes.flatMap(node=>node.getAnimations()).every(animation=>animation.playState!=='running'))).toBe(true);
  await page.getByRole('button',{name:'去看看',exact:true}).click();await expect(page.locator('.journey-page')).toBeVisible();
  await expect(page.locator('.card-pack-button')).toHaveAttribute('aria-label','卡包，已选 1 张卡片');
  await page.getByRole('button',{name:'把这次发现记下来'}).click();
  await page.getByLabel('一句话，留给以后的自己').fill('从卡片雨里选到的小发现');
  await page.getByRole('button',{name:'收进我的图鉴'}).click();
  await expect(page.getByRole('heading',{name:'发现已经收好了。'})).toBeVisible();
  await page.reload();
  await page.locator('.card-pack-button').click();await page.getByRole('button',{name:'查看生活图鉴'}).click();
  await expect(page.locator('.collection-info')).toContainText('从卡片雨里选到的小发现');
});

test('reset and returning home remove the world without changing preferences',async({page})=>{
  await open(page);await page.getByRole('radio',{name:'有劲',exact:true}).check();await launch(page);
  await page.getByRole('button',{name:'重新开始'}).click();await expect(page.locator('.sky-particle')).toHaveCount(0);
  await expect(page.getByRole('radio',{name:'有劲',exact:true})).toBeChecked();
  await launch(page);await page.getByRole('button',{name:'重新开始'}).click();
  await expect(page.getByRole('button',{name:'开始',exact:true})).toBeVisible();await expect(page.locator('.sky-particle')).toHaveCount(0);
});

for(const width of [320,390,1440])test(`sky scene stays within ${width}px before and after launch`,async({page})=>{
  await page.setViewportSize({width,height:844});await open(page);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const choices=await page.locator('.sky-option').evaluateAll(nodes=>nodes.map(node=>{
    const face=node.querySelector('.sky-option-face'),icons=node.querySelector('.sky-option-icons');
    return {width:node.offsetWidth,height:node.offsetHeight,overflow:icons.scrollWidth>face.clientWidth};
  }));
  expect(choices.every(choice=>choice.width>=44&&choice.height>=44&&!choice.overflow)).toBe(true);
  await launch(page);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const clipped=await page.locator('.rain-card').evaluateAll(nodes=>nodes.filter(node=>{
    const title=node.querySelector('.rain-title');if(!title)return false;
    const label=title.getBoundingClientRect(),body=node.getBoundingClientRect();
    return label.left<body.left-2||label.right>body.right+2||label.top<body.top-2||label.bottom>body.bottom+2||title.scrollWidth>title.clientWidth+1;
  }).map(node=>({title:node.textContent,shape:node.className})));
  expect(clipped).toEqual([]);
  await expect(page.locator('.sky-title')).toHaveCount(1);await expect(page.locator('.sky-title')).toBeVisible();
  const geometry=await page.evaluate(()=>{
    const title=document.querySelector('.sky-title').getBoundingClientRect();
    const frame=document.querySelector('.sky-brush-frame').getBoundingClientRect();
    const pack=document.querySelector('.card-pack-button').getBoundingClientRect();
    // The mask's center upper edge is ~3% below its frame bounds.
    const edge=frame.top+frame.height*.03;
    return {top:title.top,bottom:title.bottom,edge,overlapPack:title.right>pack.left&&title.left<pack.right&&title.top<pack.bottom&&title.bottom>pack.top};
  });
  expect(geometry.top).toBeLessThan(geometry.edge);expect(geometry.bottom).toBeGreaterThan(geometry.edge);
  expect(geometry.bottom-geometry.edge).toBeLessThan(35);expect(geometry.overlapPack).toBe(false);
});

test('Figma setup remains usable in a short landscape viewport',async({page})=>{
  await page.setViewportSize({width:844,height:390});await open(page);
  await page.getByRole('radio',{name:'有劲',exact:true}).check();await page.getByRole('radio',{name:'2 人',exact:true}).check();
  await launch(page);await expect(page.locator('.sky-title')).toBeVisible();
});

test('reduced motion places cards without falling, and offline launch works',async({page,context})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await open(page);await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
  await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);await page.reload();await expect(page.getByRole('button',{name:'开始',exact:true})).toBeVisible();
  await launch(page);await settle(page);
  const stickerAssets=await page.locator('.adventure-sticker-face img').evaluateAll(images=>Promise.all([...new Set(images.map(image=>image.src))].map(async url=>{
    const response=await fetch(url);return response.ok&&(await response.arrayBuffer()).byteLength>0;
  })));
  expect(stickerAssets).toHaveLength(8);expect(stickerAssets.every(Boolean)).toBe(true);
  const assets=await page.evaluate(async()=>Promise.all(['meadow.png','brush-mask.svg','setup-ticket.svg','setup-ticket-rule.svg'].map(async name=>{
    const response=await fetch(`/sky/${name}`);return response.ok&&(await response.arrayBuffer()).byteLength>500;
  })));
  expect(assets).toEqual([true,true,true,true]);
  const first=page.locator('.rain-card[data-in-frame=true]').first();await first.focus();await page.keyboard.press('Enter');await expect(page.locator('.sky-card-dialog')).toBeVisible();
  await page.getByRole('button',{name:'关闭',exact:true}).click();await context.setOffline(false);
});
