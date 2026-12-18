import { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronRight, Clock, RotateCw, Settings, Sparkles, Users, X } from './icons';
import { categories } from './cards';
import { Buddies, CandyJar, EyeSticker, FireSpark, GrowingPlant, HomeScene, SunSticker } from './HomeArtwork';
import './home-concepts.css';

export const homeConcepts = {
  candy: { name:'软糖补给', title:'给今天，补一点甜。', loading:'正在摇出一张小探险…', Art:CandyJar },
  garden: { name:'小芽生长', title:'让好奇心，冒个芽。', loading:'一张小探险，正在发芽…', Art:GrowingPlant },
  spark: { name:'小火花', title:'点亮一场小探险。', loading:'正在点亮你的下一张卡…', Art:FireSpark },
};

export function MaterialCardDialog({ card, people, onClose, onStart, onSwap, error, origin, className='' }) {
  const ref = useRef();
  const [choosing,setChoosing]=useState(false);
  const choosingRef=useRef(false);
  choosingRef.current=choosing;
  const titleId = useId();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(()=>{
    const dialog=ref.current;
    dialog.showModal();
    let expansion;
    const paper=dialog.querySelector('.material-card');
    if(origin&&paper&&typeof paper.animate==='function'&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      const target=paper.getBoundingClientRect();
      expansion=paper.animate([{transform:`translate(${origin.x-target.left-target.width/2}px,${origin.y-target.top-target.height/2}px) rotate(${origin.angle||0}deg) scale(${origin.width/target.width},${origin.height/target.height})`,borderRadius:origin.shape==='disc'?'50%':'14px'},{transform:'translate(0,0) rotate(0deg) scale(1,1)',borderRadius:'16px'}],{duration:420,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'});
    }
    const cancel=event=>{if(choosingRef.current)event.preventDefault();else closeRef.current();};
    dialog.addEventListener('cancel',cancel);
    return()=>{expansion?.cancel();dialog.removeEventListener('cancel',cancel);dialog.close();};
  },[]);
  const tone={treasure:'aqua',collect:'lime',senses:'white',perspective:'white',create:'peach',archaeology:'white',experiment:'yellow',explore:'aqua'}[card.category];
  const sky=className.split(' ').includes('sky-card-dialog');
  const choose=async()=>{if(choosing)return;setChoosing(true);try{await onStart();}finally{setChoosing(false);}};
  const actions=<div className="draw-dialog-actions"><button className="home-draw-button" onClick={choose} disabled={choosing}>{choosing?'正在选择…':sky?'去看看':'就做这一件小事'}<ArrowRight size={18}/></button><button className="text-button" onClick={onSwap} disabled={choosing}>{!sky&&<RotateCw size={17}/>}换一张</button></div>;
  return <dialog ref={ref} className={`home-card-dialog ${className}`} aria-labelledby={titleId} onClick={event=>{if(event.target===ref.current&&!choosing)onClose();}}>
    {!sky&&<div className="draw-dialog-head"><span>你的探索卡</span><button className="icon-button" aria-label="关闭探索卡" disabled={choosing} onClick={onClose}><X size={21}/></button></div>}
    <article className="exploration-card material-card" data-tone={tone} data-card-id={card.id}>
      {sky&&<button className="icon-button sky-card-close" aria-label="关闭" disabled={choosing} onClick={onClose}><X size={21}/></button>}
      <div className="material-grain" aria-hidden="true"/>
      {!sky&&<div className="card-topline"><span>{categories[card.category].name}卡</span><span><Clock size={14}/>{card.minutes} 分钟 · {card.place==='home'?'在家':'出门'}</span></div>}
      <h2 id={titleId}>{card.title}</h2><span className="printed-rule" aria-hidden="true"/>
      <p className="card-task">{card.task}</p>
      {card.preparation&&<p className="card-preparation"><strong>准备：</strong>{card.preparation}</p>}
      {sky&&card.sourceId&&<p className="card-outcome"><strong>完成后：</strong>{card.reward}</p>}
      <div className="material-sticker">{tone==='white'?<SunSticker/>:<EyeSticker/>}</div>
      {!sky&&<div className="reward"><Sparkles size={16}/><div><small>这次你会带走</small><p>{card.reward}</p></div></div>}
      {!sky&&people==='team'&&<p className="team-note"><Users size={16}/>{card.team}</p>}
      {sky&&actions}
      {sky&&error&&<p className="draw-error" role="alert">{error}</p>}
    </article>
    {!sky&&actions}
    {!sky&&error&&<p className="draw-error" role="alert">{error}</p>}
  </dialog>;
}

export default function HomeConcept({ concept, settings, onSettingChange, onDraw, onStart, card, extraPreferences, draftAvailable, onResume, storageError }) {
  const [drawing,setDrawing]=useState(false);
  const [open,setOpen]=useState(Boolean(card));
  const timer=useRef();
  const titleId=useId();
  const peopleId=useId();
  const spec=homeConcepts[concept];
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  const draw=()=>{
    if(drawing)return;
    setOpen(false);setDrawing(true);
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    timer.current=setTimeout(()=>{const next=onDraw();setDrawing(false);if(next)setOpen(true);},reduced?450:1150);
  };
  return <div className={`home-concept concept-${concept}`} data-concept={concept} aria-busy={drawing}>
    <section className="power-section" aria-labelledby={titleId}>
      <div className="home-control-heading"><h2 id={titleId}>体力值</h2><details className="home-extra"><summary aria-label="调整场景、时间和天气"><Clock size={18}/><span className="sr-only">探索偏好</span></summary><div className="home-extra-panel">{extraPreferences}</div></details></div>
      <div className="power-choices" role="group" aria-label="体力值">{[['low','很懒'],['medium','一般'],['high','有劲']].map(([value,label],index)=><button key={value} className={`power-choice ${settings.energy===value?'is-selected':''}`} aria-label={`体力值：${label}`} title={label} aria-pressed={settings.energy===value} disabled={drawing} onClick={()=>onSettingChange('energy',value)}><spec.Art level={index}/><span className="picture-choice-check" aria-hidden="true">{settings.energy===value?<Check size={12}/>:null}</span></button>)}</div>
    </section>
    <section className="people-section" aria-labelledby={peopleId}><div className="home-control-heading"><h2 id={peopleId}>人数</h2></div><div className="people-choices" role="group" aria-label="人数">{['solo','team'].map(value=><button key={value} className={`people-choice ${settings.people===value?'is-selected':''}`} aria-label={value==='solo'?'单人':'多人'} title={value==='solo'?'单人':'多人'} aria-pressed={settings.people===value} disabled={drawing} onClick={()=>onSettingChange('people',value)}><Buddies team={value==='team'} concept={concept}/><span className="picture-choice-check" aria-hidden="true">{settings.people===value?<Check size={12}/>:null}</span></button>)}</div></section>
    <div className="home-stage"><HomeScene concept={concept} drawing={drawing}/></div>
    <div className="home-action"><h1 className="home-headline">{spec.title}</h1><button className="home-draw-button" onClick={draw} disabled={drawing}><Sparkles size={21}/><span>{drawing?'正在抽卡…':'抽一张探索卡'}</span>{!drawing&&<ArrowRight size={21}/>}</button><div className="draw-status" role={drawing?'status':undefined} aria-live="polite">{drawing?spec.loading:'换一张也没关系，想停就停。'}</div></div>
    {draftAvailable?.card&&<div className="home-resume"><Clock size={16}/><span>「{draftAvailable.card.title}」的进度已保留</span><button onClick={onResume} disabled={drawing}>继续探索<ChevronRight size={15}/></button></div>}
    {storageError&&<p className="home-error" role="alert">{storageError}</p>}
    {open&&card&&<MaterialCardDialog card={card} people={settings.people} onClose={()=>setOpen(false)} onStart={async()=>{const success=await onStart();if(success!==false)setOpen(false);}} onSwap={draw}/>}
  </div>;
}
