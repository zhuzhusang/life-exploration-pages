import { useEffect, useRef, useState } from 'react';
import { MaterialCardDialog } from './HomeConcepts';
import { categories } from './cards';
import './machine-home.css';

const levels=['low','medium','high'];
const levelNames=['很懒','一般','有劲'];
const reelSymbols=[['寻宝','感官','创作','收集'],['5','10','15','20'],['在家','附近','街角','窗边'],['1','2','3+','1']];
const idle=['?','?','?','?'];

function resultValues(card,settings){return card?[categories[card.category].name,String(card.minutes),card.place==='home'?'在家':'出门',settings.people==='solo'?'1':settings.partySize===3?'3+':'2']:idle;}

function BrassMuscle({count}){
  return <span className="brass-muscles" aria-hidden="true">{Array.from({length:count},(_,index)=><svg key={index} width="14" height="17" viewBox="0 0 24 25"><path d="M7 19C2 17 4 12 7 9L10 4C11 2 15 2 17 4L19 7C20 9 18 11 16 10L14 8L13 12C20 11 23 15 20 20C17 25 10 23 7 19Z" fill="currentColor"/><path d="M13 12L10 16M16 14Q20 16 17 20" fill="none" stroke="oklch(.93 .035 85)" strokeWidth="1.5" strokeLinecap="round"/></svg>)}</span>;
}

function MachineLever({locked,onClick}){
  const [pull,setPull]=useState(0);
  const gesture=useRef(null);
  const suppressClick=useRef(false);
  useEffect(()=>{if(locked)suppressClick.current=false;},[locked]);
  return <button className="hotel-lever" aria-label={locked?'正在抽卡…':'抽一张探索卡'} title="拉下手柄，抽一张探索卡" disabled={locked} onClick={()=>{if(suppressClick.current){suppressClick.current=false;return;}onClick();}} onPointerDown={event=>{if(locked)return;suppressClick.current=false;gesture.current={y:event.clientY,delta:0};event.currentTarget.setPointerCapture(event.pointerId);}} onPointerMove={event=>{if(!gesture.current)return;gesture.current.delta=event.clientY-gesture.current.y;setPull(Math.min(12,Math.max(0,gesture.current.delta/3)));}} onPointerUp={event=>{const moved=gesture.current?.delta||0;gesture.current=null;setPull(0);if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);if(moved>12){suppressClick.current=true;onClick();}}} onPointerCancel={()=>{gesture.current=null;setPull(0);suppressClick.current=false;}}>
    <svg viewBox="0 0 75 150" width="75" height="150" aria-hidden="true"><defs><linearGradient id="lever-brass" x1="0" y1="0" x2="1" y2="0"><stop stopColor="oklch(.59 .08 75)"/><stop offset=".45" stopColor="oklch(.84 .09 85)"/><stop offset="1" stopColor="oklch(.64 .07 75)"/></linearGradient><radialGradient id="lever-ruby" cx=".35" cy=".25" r=".8"><stop stopColor="oklch(.64 .13 15)"/><stop offset=".7" stopColor="oklch(.47 .12 15)"/><stop offset="1" stopColor="oklch(.36 .09 15)"/></radialGradient></defs><rect x="0" y="105" width="38" height="19" rx="5" fill="url(#lever-brass)"/><circle cx="35" cy="115" r="10" fill="oklch(.61 .075 75)"/><g className="lever-arm" style={{transform:`rotate(${pull}deg)`}}><rect x="30" y="26" width="10" height="90" rx="5" fill="url(#lever-brass)"/><circle cx="35" cy="24" r="18" fill="url(#lever-ruby)"/><ellipse cx="30" cy="16" rx="6" ry="3" fill="oklch(.89 .04 20 / .3)"/></g><circle cx="35" cy="115" r="4" fill="oklch(.87 .065 85)"/></svg>
  </button>;
}

function Lights({side,count}){return <div className={`hotel-lights lights-${side}`} aria-hidden="true">{Array.from({length:count},(_,index)=><i key={index}/>)}</div>;}

export default function MachineHome({settings,onSettingChange,onDraw,onStart,card,error,draftAvailable,onResume,onBusyChange}){
  const [state,setState]=useState('idle');
  const [open,setOpen]=useState(Boolean(card));
  const [displayed,setDisplayed]=useState(card);
  const [rows,setRows]=useState(()=>resultValues(card,settings).map(value=>[value]));
  const [round,setRound]=useState(0);
  const timer=useRef();
  const reveal=useRef();
  const active=useRef(null);
  const token=useRef(0);
  const initialized=useRef(false);
  const locked=state!=='idle';
  const energy=Math.max(0,levels.indexOf(settings.energy));
  const party=settings.people==='solo'?0:settings.partySize===3?2:1;
  useEffect(()=>{const meta=document.querySelector('meta[name="theme-color"]');if(!meta)return;const previous=meta.content;meta.content='#fbe1df';return()=>{meta.content=previous;};},[]);
  useEffect(()=>{onBusyChange?.(locked);return()=>onBusyChange?.(false);},[locked,onBusyChange]);
  useEffect(()=>()=>{token.current++;clearTimeout(timer.current);clearTimeout(reveal.current);},[]);
  useEffect(()=>{if(initialized.current){setDisplayed(null);setRows(idle.map(value=>[value]));setOpen(false);}initialized.current=true;},[settings.energy,settings.people,settings.partySize]);

  const finish=()=>{
    const current=active.current;
    if(!current||current.finished||current.token!==token.current)return;
    current.finished=true;clearTimeout(timer.current);
    setDisplayed(current.card);setState('settling');
    reveal.current=setTimeout(()=>{if(current.token!==token.current)return;setState('idle');setOpen(true);},window.matchMedia('(prefers-reduced-motion: reduce)').matches?80:280);
  };
  const draw=()=>{
    if(locked)return;
    const next=onDraw();if(!next)return;
    setOpen(false);
    const start=resultValues(displayed,settings),end=resultValues(next,settings);
    const nextRows=end.map((value,index)=>[start[index],...Array.from({length:15},(_,position)=>reelSymbols[index][(position+round)%reelSymbols[index].length]),value]);
    const id=++token.current;active.current={token:id,card:next,finished:false};
    clearTimeout(timer.current);clearTimeout(reveal.current);
    setRows(nextRows);setRound(previous=>previous+1);setState('rolling');
    timer.current=setTimeout(finish,window.matchMedia('(prefers-reduced-motion: reduce)').matches?120:2100);
  };

  return <div className="machine-home" data-state={state}>
    <header className="hotel-page-heading"><span>THE EVERYDAY HOTEL</span><h1>来做点什么吧！</h1><div className="hotel-heading-rule" aria-hidden="true"><i/><span>◇</span><i/></div></header>
    <section className="hotel-device" aria-label="生活探索抽签机">
      <div className="hotel-cabinet">
        <Lights side="top" count={15}/><Lights side="bottom" count={15}/><Lights side="left" count={16}/><Lights side="right" count={16}/>
        <div className="hotel-face">
          <div className="machine-nameplate"><span>小小探险</span></div>
          <div className="reel-labels" aria-hidden="true"><span>玩法</span><span>分钟</span><span>地点</span><span>人数</span></div>
          <div className="hotel-reel-window" aria-label={displayed?`抽中${categories[displayed.category].name}卡，${displayed.minutes}分钟`:'等待抽牌'} data-card-id={displayed?.id||''}>
            {rows.map((items,index)=><div className="hotel-reel" key={index}><div key={round} className="hotel-reel-strip" style={{'--end':items.length-1,'--duration':`${1000+index*160}ms`,'--delay':`${index*90}ms`}} onAnimationEnd={event=>{if(index===3&&event.target===event.currentTarget&&event.animationName==='hotel-reel-spin')finish();}}>{items.map((value,position)=><span key={position} className={`${value==='?'?'placeholder-value':index===1||index===3?'number-value':'word-value'} ${value.length>3?'long-value':''}`} aria-hidden="true">{value.length===4&&index===0?<>{value.slice(0,2)}<br/>{value.slice(2)}</>:value}</span>)}</div></div>)}
            <div className="reel-shade" aria-hidden="true"/>
          </div>
          <div className="machine-ornament" aria-hidden="true"><i/><span>✦</span><span>◇</span><span>✦</span><i/></div>
          <div className="machine-controls">
            <div className="machine-control-row"><label htmlFor="machine-energy">体力值</label><div className="hotel-slider" style={{'--fill':`${energy*50}%`}}><div className="hotel-slider-stations" aria-hidden="true">{[1,2,3].map(count=><BrassMuscle key={count} count={count}/>)}</div><input id="machine-energy" type="range" min="0" max="2" step="1" value={energy} aria-label="体力值" aria-valuetext={levelNames[energy]} disabled={locked} onChange={event=>onSettingChange('energy',levels[Number(event.target.value)])}/></div></div>
            <div className="machine-control-row"><label htmlFor="machine-people">人数</label><div className="hotel-slider" style={{'--fill':`${party*50}%`}}><div className="hotel-slider-stations people-stations" aria-hidden="true"><span>1 人</span><span>2 人</span><span>多人</span></div><input id="machine-people" type="range" min="0" max="2" step="1" value={party} aria-label="人数" aria-valuetext={['1 人','2 人','多人'][party]} disabled={locked} onChange={event=>onSettingChange('party',Number(event.target.value))}/></div></div>
          </div>
          <div className="machine-instructions">选择体力与旅伴，拉下右侧手柄</div>
        </div>
      </div>
      <MachineLever locked={locked} onClick={draw}/>
      <div className="hotel-plinth"><span>A LITTLE ADVENTURE</span><small>无需远行 · 随时开始</small></div>
      <div className="hotel-feet" aria-hidden="true"><i/><i/></div>
    </section>
    <div className="machine-status" role={locked?'status':undefined} aria-live="polite">{state==='rolling'?'正在为今天挑一件小事…':state==='settling'?'你的下一场小探险，到了。':'拉下右侧手柄，抽一张今天的探险卡。'}</div>
    {draftAvailable?.card&&<div className="machine-resume"><span>「{draftAvailable.card.title}」的进度已保留</span><button onClick={onResume} disabled={locked}>继续探索</button></div>}
    {open&&card&&<MaterialCardDialog card={card} people={settings.people} error={error} onClose={()=>setOpen(false)} onStart={async()=>{const success=await onStart();if(success!==false)setOpen(false);}} onSwap={draw}/>}
  </div>;
}
