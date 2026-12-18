import {useEffect,useRef,useState} from 'react';
import {RotateCw} from './icons';
import AdventureSticker from './AdventureSticker';
import {MaterialCardDialog} from './HomeConcepts';
import {makeRainItems,particleSize} from './rain-items';
import useParticleWorld from './ParticleWorld';
import {fallLimit} from './sticker-fall';
import GlassSurface from './GlassSurface';
import {preloadStickerArtwork} from './sticker-assets';
import './sky-home.css';

const intensityAssets=['intensity-one.svg','intensity-two.svg','intensity-three.svg'];
const setupAssets=import.meta.env.BASE_URL+'sky/setup/';

function SetupChoices({name,title,value,labels,onChange,kind}){
  return <fieldset className="sky-condition"><legend>{title}</legend><div className="sky-options">{labels.map((label,index)=><label className="sky-option" key={label}><input className="sky-option-input" type="radio" name={name} value={index} aria-label={label} checked={value===index} onChange={()=>onChange(index)}/><span className="sky-option-face"><span className={"sky-option-icons sky-icons-"+kind} aria-hidden="true">{kind==='intensity'?<img src={setupAssets+intensityAssets[index]} alt="" width={[14,30,49][index]} height="19"/>:Array.from({length:index+1},(_,i)=><img key={i} src={setupAssets+'person.svg'} alt="" width="12" height="20"/>)}</span></span></label>)}</div></fieldset>;
}

export default function SkyHome({settings,onSettingChange,onReveal,onStart,card,error,history=[],draftAvailable,onResume,resetKey}){
  const [started,setStarted]=useState(false),[items,setItems]=useState([]),[open,setOpen]=useState(Boolean(card)),[origin,setOrigin]=useState(null),[physics,setPhysics]=useState('ready');
  const stage=useRef(),elements=useRef(new Map()),initialized=useRef(false);
  useEffect(()=>{preloadStickerArtwork(import.meta.env.BASE_URL);},[]);
  useParticleWorld(items,stage,elements,open,settled=>setPhysics(settled?'settled':'falling'));
  useEffect(()=>{if(initialized.current){setStarted(false);setItems([]);setOpen(false);setPhysics('ready');}initialized.current=true;},[resetKey]);
  const energy=Math.max(0,['low','medium','high'].indexOf(settings.energy));
  const party=settings.people==='solo'?0:1;
  const start=event=>{
    event?.preventDefault();
    const next=makeRainItems(settings,history,Math.random,fallLimit(stage.current.clientWidth,stage.current.clientHeight,innerWidth));
    if(!next.some(item=>item.kind==='card'))return;
    setOpen(false);setItems(next);setStarted(true);setPhysics('falling');
  };
  const reveal=item=>{
    const node=elements.current.get(item.id),bounds=node?.getBoundingClientRect();
    const size=node?{width:node.offsetWidth,height:node.offsetHeight}:particleSize(item,stage.current?.clientWidth||innerWidth);
    setOrigin(bounds?{x:bounds.left+bounds.width/2,y:bounds.top+bounds.height/2,width:size.width,height:size.height,angle:Number(node.dataset.angle||0),shape:item.shape}:null);
    onReveal(item.card);setOpen(true);
  };
  const reset=()=>{setOpen(false);setItems([]);setStarted(false);setPhysics('ready');};
  const swap=()=>{const other=items.filter(item=>item.card.id!==card?.id);if(other.length){setOrigin(null);onReveal(other[Math.floor(Math.random()*other.length)].card);setOpen(true);}};

  return <section className="sky-home" data-started={started} data-physics={physics}>
    <div className="sky-brush-frame" aria-hidden="true"><div className="sky-brush-view"/></div>
    <h1 className="sky-title"><span>让生活，</span><span>掉点惊喜。</span></h1>
    <div className="sky-particle-frame"><div className="sky-particle-stage" ref={stage}>
      {items.map((item,index)=>{return <button key={item.id} ref={node=>{if(node)elements.current.set(item.id,node);else elements.current.delete(item.id);}} className={'sky-particle rain-card adventure-sticker shape-'+item.shape} style={{'--order':index}} aria-label={'查看探索卡：'+item.card.title} onClick={()=>reveal(item)} data-card-id={item.card.id} data-rain-id={item.id}><AdventureSticker item={item}/></button>;})}
    </div></div>
    {!started?<div className="sky-launch">
      <form className="sky-setup" onSubmit={start}>
        <GlassSurface/>
        <div className="sky-preferences">
        <SetupChoices name="sky-energy" title="强度" value={energy} labels={['很懒','一般','有劲']} kind="intensity" onChange={index=>onSettingChange('energy',['low','medium','high'][index])}/>
        <SetupChoices name="sky-people" title="人数" value={party} labels={['1 人','2 人']} kind="people" onChange={index=>onSettingChange('party',index)}/>
        </div>
        <button className="sky-start-button" type="submit">开始</button>
      </form>
      {draftAvailable?.card&&<button className="sky-resume" onClick={onResume}>继续上次的「{draftAvailable.card.title}」</button>}
    </div>:<>
      <div className="sky-bottom-bar"><button onClick={reset}><RotateCw size={16}/>重新开始</button></div>
      <span className="sr-only" role="status">{physics==='settled'?'贴纸已静态展开。可以点击或用键盘选择。':'贴纸正随机从顶部落下，可以点击查看。'}</span>
    </>}
    {open&&card&&<MaterialCardDialog key={card.id} className="sky-card-dialog" origin={origin} card={card} people={settings.people} error={error} onClose={()=>setOpen(false)} onStart={async()=>{const success=await onStart();if(success!==false)setOpen(false);}} onSwap={swap}/>}
  </section>;
}
