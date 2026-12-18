import { useEffect, useRef, useState } from 'react';
import { Check, RotateCw } from './icons';
import { EyeSticker } from './HomeArtwork';
import { MaterialCardDialog } from './HomeConcepts';
import { pointedIndex, stopRotation, wheelCards } from './wheel';
import './wheel-home.css';

const levels = ['low', 'medium', 'high'];
const levelNames = ['很懒', '一般', '有劲'];

function Muscle({ count = 1 }) {
  return <span className="muscle-meter" aria-hidden="true">{Array.from({length:count},(_,index)=><svg key={index} width="19" height="21" viewBox="0 0 24 25"><path d="M7 19C2 17 4 12 7 9L10 4C11 2 15 2 17 4L19 7C20 9 18 11 16 10L14 8L13 12C20 11 23 15 20 20C17 25 10 23 7 19Z" fill="oklch(.8 .13 55)"/><path d="M13 12L10 16M16 14Q20 16 17 20" fill="none" stroke="oklch(.54 .12 48)" strokeWidth="1.5" strokeLinecap="round"/></svg>)}</span>;
}

export default function WheelHome({ settings, onSettingChange, onDraw, onStart, card, error, draftAvailable, onResume, onBusyChange }) {
  const [slots,setSlots] = useState(()=>wheelCards(settings));
  const [rotation,setRotation] = useState(0);
  const [selected,setSelected] = useState(null);
  const [state,setState] = useState('idle');
  const [open,setOpen] = useState(Boolean(card));
  const run = useRef(0);
  const finishTimer = useRef();
  const revealTimer = useRef();
  const pending = useRef(null);
  const initialized = useRef(false);
  const locked = state !== 'idle';
  useEffect(()=>{onBusyChange?.(locked);return()=>onBusyChange?.(false);},[locked,onBusyChange]);
  const energy = Math.max(0,levels.indexOf(settings.energy));
  const party = settings.people==='solo'?0:settings.partySize===3?2:1;

  useEffect(()=>{
    setSlots(wheelCards(settings));setSelected(null);setRotation(0);
    if(initialized.current)setOpen(false);
    initialized.current=true;
  },[settings.energy,settings.place,settings.time,settings.weather]);
  useEffect(()=>()=>{run.current++;clearTimeout(finishTimer.current);clearTimeout(revealTimer.current);},[]);

  const finish = () => {
    const active = pending.current;
    if(!active || active.finished || active.run!==run.current)return;
    active.finished=true;clearTimeout(finishTimer.current);
    setSelected(active.index);setState('settling');
    revealTimer.current=setTimeout(()=>{
      if(active.run!==run.current)return;
      setState('idle');setOpen(true);
    },window.matchMedia('(prefers-reduced-motion: reduce)').matches?80:320);
  };

  const spin = () => {
    if(locked)return;
    setOpen(false);
    const next=onDraw();
    if(!next)return;
    const updated=[...slots];
    let index=updated.findIndex(item=>item?.id===next.id);
    if(index<0){index=Math.floor(Math.random()*updated.length);updated[index]=next;}
    const target=stopRotation(rotation,index,updated.length,4);
    const id=++run.current;
    clearTimeout(finishTimer.current);clearTimeout(revealTimer.current);
    pending.current={run:id,index,finished:false};
    setSlots(updated);setSelected(null);setState('spinning');setRotation(target);
    finishTimer.current=setTimeout(finish,window.matchMedia('(prefers-reduced-motion: reduce)').matches?120:2450);
  };

  return <div className="wheel-home" data-state={state}>
    <h1 className="wheel-heading">来做点什么吧！</h1>
    <section className="compact-sliders" aria-label="探索条件">
      <label className="slider-label" htmlFor="energy-slider">体力值</label>
      <div className="illustrated-slider energy-slider" style={{'--fill':`${energy*50}%`}}>
        <div className="slider-stations" aria-hidden="true">{[1,2,3].map(count=><Muscle key={count} count={count}/>)}</div>
        <input id="energy-slider" aria-label="体力值" aria-valuetext={levelNames[energy]} type="range" min="0" max="2" step="1" value={energy} disabled={locked} onChange={event=>onSettingChange('energy',levels[Number(event.target.value)])}/>
      </div>
      <label className="slider-label people-label" htmlFor="people-slider">人数</label>
      <div className="illustrated-slider people-slider" style={{'--fill':`${party*50}%`}}>
        <div className="slider-stations" aria-hidden="true"><span>1 人</span><span>2 人</span><span>多人</span></div>
        <input id="people-slider" aria-label="人数" aria-valuetext={['1 人','2 人','多人'][party]} type="range" min="0" max="2" step="1" value={party} disabled={locked} onChange={event=>onSettingChange('party',Number(event.target.value))}/>
      </div>
    </section>
    <section className="wheel-draw-area" aria-label="转盘抽牌">
      <div className="wheel-stage" data-pointed-index={pointedIndex(rotation,slots.length)} data-selected-index={selected??''}>
        <div className="wheel-turntable" style={{transform:`rotate(${rotation}deg)`}} onTransitionEnd={event=>{if(event.target===event.currentTarget&&event.propertyName==='transform')finish();}}>
          {slots.map((item,index)=><div key={index} className="wheel-slot" style={{'--angle':`${index*360/slots.length}deg`}} data-card-id={item?.id||''} data-index={index}>
            <div className={`wheel-card tone-${['white','aqua','white','lime'][index%4]} ${selected===index?'is-pointed':''}`} aria-hidden="true"><span className="mini-rule"/><span className="mini-title">小小<br/>探险</span><EyeSticker/><span className="mini-dot"/></div>
          </div>)}
        </div>
        <img className="wheel-pointer" src={`${import.meta.env.BASE_URL}home-sketch/arrow.svg`} alt=""/>
        <button className="wheel-spin-button" aria-label={locked?'正在抽卡…':'抽一张探索卡'} disabled={locked} onClick={spin}>
          <img src={`${import.meta.env.BASE_URL}home-sketch/circle.svg`} alt=""/>
          {locked?<RotateCw size={22}/>:<span>抽</span>}
        </button>
      </div>
      <div className="wheel-status" role={locked?'status':undefined} aria-live="polite">{state==='spinning'?'转一转，看看今天会遇到什么。':state==='settling'?'停在这张。看看你的新线索。':'点一下，抽一场小探险。'}</div>
    </section>
    {draftAvailable?.card&&<div className="wheel-resume"><span>上次的「{draftAvailable.card.title}」还在</span><button onClick={onResume} disabled={locked}>继续探索</button></div>}
    {open&&card&&<MaterialCardDialog card={card} people={settings.people} error={error} onClose={()=>setOpen(false)} onStart={async()=>{const success=await onStart();if(success!==false)setOpen(false);}} onSwap={spin}/>}
    <span className="sr-only">转盘指针停在实际抽中的卡片上。体力与人数只影响任务选择，没有积分或排行。</span>
  </div>;
}
