import {stickerDesigns} from './adventure-stickers.js';

const artwork=new Map();

export function preloadStickerArtwork(baseURL='/'){
  return Promise.all(stickerDesigns.map(design=>{
    const url=baseURL+'sky/stickers/'+design.asset;
    if(!artwork.has(url)){
      const image=new Image();
      image.src=url;
      artwork.set(url,image.decode().then(()=>image).catch(()=>null));
    }
    return artwork.get(url);
  }));
}
