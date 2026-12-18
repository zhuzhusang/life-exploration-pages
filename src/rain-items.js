import {eligibleCards,shuffle} from './cards.js';
import {stickerDesigns} from './adventure-stickers.js';

export function makeRainItems(settings,history=[],random=Math.random,count=stickerDesigns.length){
  const pool=eligibleCards(settings);
  const fresh=pool.filter(card=>!history.includes(card.id));
  const ordered=[...shuffle(fresh,random),...shuffle(pool.filter(card=>history.includes(card.id)),random)];
  if(!ordered.length)return [];
  const chosen=Array.from({length:count},(_,index)=>ordered[index%ordered.length]);
  const designs=Array.from({length:Math.ceil(count/stickerDesigns.length)},()=>shuffle(stickerDesigns,random)).flat();
  return chosen.map((card,index)=>({
    id:'card-'+card.id+'-'+index,kind:'card',card,
    shape:designs[index].shape,
    scale:[1,.94,1.03,.98,1.04,.96,1.02,1][index%stickerDesigns.length],
  }));
}

export function particleSize(item,viewportWidth){
  const design=stickerDesigns.find(design=>design.shape===item.shape)||stickerDesigns[0];
  const scale=(viewportWidth<340?.54:viewportWidth<600?.64:.94)*(item.scale||1);
  return{width:Math.round(design.width*scale),height:Math.round(design.height*scale)};
}

