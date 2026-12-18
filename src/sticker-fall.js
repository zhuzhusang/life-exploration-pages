import {particleSize} from './rain-items.js';
import {stickerDesigns} from './adventure-stickers.js';

export function fallLimit(width,height,viewportWidth){
  const area=stickerDesigns.reduce((sum,design)=>{const size=particleSize(design,viewportWidth);return sum+size.width*size.height;},0)/stickerDesigns.length;
  return Math.max(16,Math.min(32,Math.round(width*height/area*.3)));
}

/** Random arrivals above the mask, continuous downward travel, no collisions. */
export function createStickerFall(items,width,height,{random=Math.random,reduced=false,viewportWidth=width,positions=[],initialLead=0}={}){
  let elapsed=0,nextRelease=0;
  const sidePadding=Math.max(18,width*.07),events=[];
  const objects=items.map((item,index)=>{
    const design=stickerDesigns.find(design=>design.shape===item.shape);
    const natural=particleSize(item,viewportWidth),scale=natural.width/design.width;
    const fit=Math.min(1,(width-sidePadding*2-12)/(natural.width+36*scale),height*.72/(natural.height+40*scale));
    const object={item,index,size:{width:natural.width*fit,height:natural.height*fit},angle:0,position:{x:0,y:0},speed:0,released:false,cycles:0,releasedAt:null};
    prepare(object);
    const previous=positions[index];
    if(previous&&!reduced){
      object.angle=previous.angle;object.speed=previous.speed;object.released=previous.released;object.cycles=previous.cycles;
      object.position={x:previous.x*width,y:previous.y*height};keepSideMargins(object);
    }
    return object;
  });

  function halfBounds(object){
    const design=stickerDesigns.find(design=>design.shape===object.item.shape),scale=object.size.width/design.width;
    const cos=Math.abs(Math.cos(object.angle)),sin=Math.abs(Math.sin(object.angle));
    return {x:(object.size.width/2+16*scale)*cos+(object.size.height/2+20*scale)*sin,y:(object.size.width/2+16*scale)*sin+(object.size.height/2+20*scale)*cos};
  }
  function keepSideMargins(object){
    const half=halfBounds(object).x,min=sidePadding+half,max=width-sidePadding-half;
    object.position.x=min<=max?Math.max(min,Math.min(max,object.position.x)):width/2;
  }
  function prepare(object){
    object.angle=(random()-.5)*.28;object.speed=60+random()*32;
    const half=halfBounds(object),min=sidePadding+half.x,max=width-sidePadding-half.x;
    object.position={x:min<=max?min+random()*(max-min):width/2,y:-half.y-12-random()*36};
  }

  if(reduced){
    const columns=viewportWidth<600?2:Math.max(3,Math.min(6,Math.floor(width/180)));
    const rows=Math.ceil(objects.length/columns),cellWidth=(width-sidePadding*2)/columns,cellHeight=Math.max(1,height-72)/rows;
    for(const object of objects){
      object.angle=0;
      const half=halfBounds(object),fit=Math.min(1,(cellWidth-10)/(half.x*2),(cellHeight-10)/(half.y*2));
      object.size.width*=fit;object.size.height*=fit;
      object.position={x:sidePadding+cellWidth*(object.index%columns+.5),y:36+cellHeight*(Math.floor(object.index/columns)+.5)};
      object.released=true;
    }
  }

  return {
    objects,width,height,events,
    get settled(){return reduced;},
    halfBounds,
    completeFall(index,cycle){
      const object=objects[index];
      if(!reduced&&object.released&&object.cycles===cycle){object.released=false;object.cycles++;prepare(object);}
    },
    step(delta=1000/60){
      if(reduced)return;
      elapsed+=delta;
      for(const object of objects){
        if(!object.released)continue;
        object.position.y+=object.speed*delta/1000;
        if(object.position.y-halfBounds(object).y>height+12){
          object.released=false;object.cycles++;prepare(object);
        }
      }
      if(elapsed>=nextRelease){
        const waiting=objects.filter(object=>!object.released);
        if(waiting.length){
          const object=waiting[Math.floor(random()*waiting.length)];
          // Advance only the first entry; speed, arrival spacing and recycling stay the same.
          if(object.cycles===0&&!positions[object.index])object.position.y+=object.speed*initialLead;
          object.released=true;object.releasedAt=elapsed;
          events.push({index:object.index,at:elapsed,cycle:object.cycles});if(events.length>64)events.shift();
          nextRelease=elapsed+350+random()*550;
        }
      }
    },
    destroy(){objects.length=0;},
  };
}
