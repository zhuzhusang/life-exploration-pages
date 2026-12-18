import {useEffect,useRef} from 'react';
import {createStickerFall} from './sticker-fall';

/** Browser-driven transforms keep the fall smooth without rewriting styles each frame. */
export default function useParticleWorld(items,stage,elementRefs,paused,onStateChange){
  const controller=useRef(null),pausedRef=useRef(paused),stateRef=useRef(onStateChange);
  pausedRef.current=paused;stateRef.current=onStateChange;
  useEffect(()=>{
    if(!items.length||!stage.current)return;
    const media=window.matchMedia('(prefers-reduced-motion: reduce)'),animations=new Map();
    let width=stage.current.clientWidth,height=stage.current.clientHeight;
    let world=null,previous=0,frame=null,alive=true,assetsReady=false;
    const focused=()=>stage.current?.contains(document.activeElement)&&document.activeElement.matches(':focus-visible');
    const transform=(object,y)=>'translate3d('+(object.position.x-object.size.width/2)+'px,'+(y-object.size.height/2)+'px,0) rotate('+(object.angle*180/Math.PI)+'deg)';
    const data=(node,name,value)=>{value=String(value);if(node.dataset[name]!==value)node.dataset[name]=value;};
    const cancel=index=>{const record=animations.get(index);if(record){record.animation.onfinish=null;record.animation.cancel();animations.delete(index);}};
    const paint=()=>{
      for(const object of world.objects){
        const node=elementRefs.current.get(object.item.id);if(!node)continue;
        const record=animations.get(object.index);
        if(!object.painted){node.style.width=object.size.width+'px';node.style.height=object.size.height+'px';node.style.transform=transform(object,object.position.y);object.painted=true;}
        if(record&&(!object.released||record.cycle!==object.cycles))cancel(object.index);
        if(object.released&&!media.matches&&!animations.has(object.index)){
          const end=height+world.halfBounds(object).y+16,owner=world,cycle=object.cycles;
          const from=transform(object,object.position.y);node.style.transform=from;
          const animation=node.animate([{transform:from},{transform:transform(object,end)}],{duration:(end-object.position.y)/object.speed*1000,easing:'linear',fill:'both'});
          animation.onfinish=()=>{if(alive&&world===owner&&animations.get(object.index)?.animation===animation)owner.completeFall(object.index,cycle);};
          animations.set(object.index,{animation,cycle});
        }else if(!object.released&&object.lastReleased){node.style.transform=transform(object,object.position.y);}
        const visibility=object.released?'visible':'hidden';if(node.style.visibility!==visibility)node.style.visibility=visibility;
        data(node,'angle',object.angle*180/Math.PI);data(node,'cycles',object.cycles);data(node,'released',object.released);
        const inFrame=object.released&&object.position.y>height*.08&&object.position.y<height*.94;
        data(node,'inFrame',inFrame);const tabIndex=inFrame?0:-1;if(node.tabIndex!==tabIndex)node.tabIndex=tabIndex;
        object.lastReleased=object.released;
      }
    };
    const stop=()=>{
      if(frame!==null)cancelAnimationFrame(frame);frame=null;previous=0;
      for(const {animation} of animations.values())if(animation.playState==='running')animation.pause();
    };
    const tick=timestamp=>{
      frame=null;if(!alive||pausedRef.current||document.hidden||focused())return;
      world.step(previous?timestamp-previous:1000/60);previous=timestamp;paint();
      frame=requestAnimationFrame(tick);
    };
    const start=()=>{
      if(!alive||!assetsReady||media.matches||frame!==null||pausedRef.current||document.hidden||focused())return;
      for(const {animation} of animations.values())if(animation.playState==='paused')animation.play();
      previous=0;frame=requestAnimationFrame(tick);
    };
    const rebuild=(preserve=false)=>{
      stop();
      const positions=preserve&&!media.matches?world.objects.map(object=>({x:object.position.x/world.width,y:object.position.y/world.height,angle:object.angle,speed:object.speed,released:object.released,cycles:object.cycles})):[];
      for(const index of [...animations.keys()])cancel(index);
      world?.destroy();world=createStickerFall(items,width,height,{reduced:media.matches,viewportWidth:innerWidth,positions,initialLead:preserve?0:1});
      stateRef.current?.(media.matches);paint();start();
    };
    controller.current={start,stop};
    const visibility=()=>document.hidden?stop():start();
    const motionChange=()=>rebuild();
    const focusIn=()=>{if(focused())stop();},focusOut=()=>queueMicrotask(start);
    const node=stage.current;
    document.addEventListener('visibilitychange',visibility);media.addEventListener('change',motionChange);
    node.addEventListener('focusin',focusIn);node.addEventListener('focusout',focusOut);
    const observer=new ResizeObserver(()=>{
      if(!stage.current||!alive)return;
      const nextWidth=stage.current.clientWidth,nextHeight=stage.current.clientHeight;
      if(nextWidth===width&&nextHeight===height)return;
      width=nextWidth;height=nextHeight;rebuild(true);
    });
    rebuild();observer.observe(node);
    Promise.all([...node.querySelectorAll('img')].map(image=>image.decode().catch(()=>null))).then(()=>{if(alive){assetsReady=true;start();}});
    return()=>{
      alive=false;stop();observer.disconnect();for(const index of [...animations.keys()])cancel(index);world.destroy();
      document.removeEventListener('visibilitychange',visibility);media.removeEventListener('change',motionChange);
      node.removeEventListener('focusin',focusIn);node.removeEventListener('focusout',focusOut);controller.current=null;
    };
  },[items,stage,elementRefs]);
  useEffect(()=>{if(paused)controller.current?.stop();else controller.current?.start();},[paused]);
}
