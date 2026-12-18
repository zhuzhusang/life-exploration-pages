import { useId } from 'react';

function usePaints() {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return { blue: `blue${id}`, eye: `eye${id}`, warm: `warm${id}` };
}

export function EyeSticker({ className = '', ...props }) {
  const ids = usePaints();
  return <svg className={`home-sticker ${className}`} viewBox="0 0 160 112" aria-hidden="true" {...props}>
    <defs><linearGradient id={ids.blue} x1="1" y1="0" x2="0" y2="1"><stop stopColor="oklch(.67 .17 255)"/><stop offset=".55" stopColor="oklch(.51 .22 265)"/><stop offset="1" stopColor="oklch(.4 .17 265)"/></linearGradient><radialGradient id={ids.eye} cx=".65" cy=".2" r=".9"><stop stopColor="white"/><stop offset=".55" stopColor="oklch(.98 .003 250)"/><stop offset="1" stopColor="oklch(.82 .015 250)"/></radialGradient></defs>
    <path d="M14 53C14 28 31 14 51 14C71 14 81 30 81 30C89 13 109 9 125 15C149 24 153 48 146 72C137 98 112 105 92 94C83 90 79 82 79 82C66 105 32 103 20 82C15 72 14 63 14 53Z" fill="white"/>
    <path d="M20 52C20 32 33 20 51 20C67 20 79 35 80 40C85 23 106 15 122 21C142 29 147 49 140 70C134 91 113 100 95 88C85 83 79 73 79 73C70 95 39 100 26 79C21 70 20 61 20 52Z" fill={`url(#${ids.blue})`}/>
    <ellipse cx="51" cy="56" rx="22" ry="29" fill={`url(#${ids.eye})`} transform="rotate(-11 51 56)"/><ellipse cx="110" cy="52" rx="22" ry="29" fill={`url(#${ids.eye})`} transform="rotate(11 110 52)"/>
    <ellipse cx="60" cy="55" rx="10" ry="14" fill="oklch(.2 .015 260)"/><ellipse cx="119" cy="51" rx="10" ry="14" fill="oklch(.2 .015 260)"/><circle cx="57" cy="49" r="3" fill="white"/><circle cx="116" cy="45" r="3" fill="white"/>
  </svg>;
}

export function SunSticker({ className = '' }) {
  return <svg className={`home-sticker ${className}`} viewBox="0 0 120 120" aria-hidden="true"><g stroke="white" strokeWidth="19" strokeLinecap="round"><path d="M60 14V30M60 90V106M14 60H30M90 60H106M27 27L37 37M83 83L93 93M27 93L37 83M83 37L93 27"/></g><circle cx="60" cy="60" r="36" fill="white"/><g stroke="oklch(.9 .16 95)" strokeWidth="12" strokeLinecap="round"><path d="M60 14V30M60 90V106M14 60H30M90 60H106M27 27L37 37M83 83L93 93M27 93L37 83M83 37L93 27"/></g><circle cx="60" cy="60" r="31" fill="oklch(.92 .16 95)"/><path d="M43 56Q46 50 49 56M71 56Q74 50 77 56M49 70Q60 81 71 70" fill="none" stroke="oklch(.25 .015 260)" strokeWidth="3.5" strokeLinecap="round"/></svg>;
}

export function CandyJar({ level }) {
  const ids = usePaints();
  const candies = [{x:43,y:65,r:-10},{x:24,y:67,r:12},{x:63,y:63,r:8},{x:32,y:42,r:-8},{x:57,y:38,r:14}].slice(0,[1,3,5][level]);
  return <svg viewBox="0 0 112 116" aria-hidden="true"><defs><linearGradient id={ids.warm} x1="1" y1="0" x2="0" y2="1"><stop stopColor="oklch(.82 .14 49)"/><stop offset="1" stopColor="oklch(.67 .19 40)"/></linearGradient></defs><ellipse cx="56" cy="105" rx="33" ry="4" fill="oklch(.2 .015 260 / .06)"/><path d="M25 24H87V84Q87 99 72 99H40Q25 99 25 84Z" fill="oklch(.96 .02 190)" stroke="oklch(.74 .03 190)" strokeWidth="1.5"/>{candies.map((c,i)=><g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r} 12 12)`}><rect width="25" height="26" rx="9" fill={`url(#${ids.warm})`}/><path d="M6 6H16" stroke="white" opacity=".45" strokeWidth="2" strokeLinecap="round"/><circle cx="9" cy="14" r="1.8" fill="oklch(.28 .04 40)"/><circle cx="17" cy="14" r="1.8" fill="oklch(.28 .04 40)"/></g>)}<rect x="22" y="14" width="68" height="13" rx="6" fill="oklch(.91 .02 190)"/><path d="M34 34V80" stroke="white" strokeWidth="3" opacity=".65" strokeLinecap="round"/></svg>;
}

export function GrowingPlant({ level }) {
  const leaves = [{x:50,y:62,r:-35},{x:67,y:50,r:35},{x:44,y:42,r:-35},{x:70,y:30,r:35},{x:45,y:25,r:-30}].slice(0,[1,3,5][level]);
  return <svg viewBox="0 0 112 116" aria-hidden="true"><ellipse cx="56" cy="108" rx="27" ry="4" fill="oklch(.2 .015 260 / .06)"/><path d={`M56 90Q57 63 57 ${[57,35,19][level]}`} stroke="oklch(.39 .09 170)" strokeWidth="3.5" fill="none" strokeLinecap="round"/>{leaves.map((leaf,i)=><ellipse key={i} cx={leaf.x} cy={leaf.y} rx="15" ry="8" transform={`rotate(${leaf.r} ${leaf.x} ${leaf.y})`} fill={i%2?'oklch(.8 .12 150)':'oklch(.69 .12 163)'}/>)}{level===2&&<><circle cx="57" cy="15" r="10" fill="oklch(.81 .16 70)"/><circle cx="57" cy="15" r="4" fill="oklch(.67 .15 45)"/></>}<path d="M34 84H78L74 103H38Z" fill="oklch(.88 .03 183)"/><rect x="31" y="79" width="50" height="9" rx="4.5" fill="oklch(.92 .025 183)"/><path d="M41 90V99" stroke="white" opacity=".6" strokeWidth="2" strokeLinecap="round"/></svg>;
}

export function FireSpark({ level = 2, className = '' }) {
  const ids = usePaints();
  return <svg className={className} viewBox="0 0 112 116" aria-hidden="true"><defs><linearGradient id={ids.warm} x1="1" y1="0" x2="0" y2="1"><stop stopColor="oklch(.81 .16 75)"/><stop offset="1" stopColor="oklch(.66 .20 38)"/></linearGradient></defs><g transform={`translate(56 59) scale(${[.56,.79,1][level]}) translate(-56 -59)`}><path d="M59 12C69 43 86 42 83 64C95 52 89 43 89 43C112 66 99 103 61 105C22 106 7 76 29 48C24 65 36 73 40 58C43 43 55 38 59 12Z" fill={`url(#${ids.warm})`}/><path d="M60 57C66 74 80 76 73 93C61 106 43 95 42 86C41 78 53 66 60 57Z" fill="oklch(.96 .14 95)"/></g><ellipse cx="56" cy="110" rx="25" ry="3" fill="oklch(.2 .015 260 / .05)"/></svg>;
}

export function Buddies({ team, concept }) {
  const fill = concept==='garden'?'oklch(.8 .10 165)':concept==='spark'?'oklch(.8 .14 55)':'oklch(.81 .14 48)';
  return <svg viewBox="0 0 156 80" aria-hidden="true">{(team?[46,105]:[78]).map((x,i)=><g key={x} transform={`translate(${x-20} ${team&&i?7:0}) rotate(${team?(i?7:-6):0} 20 35)`}><ellipse cx="20" cy="70" rx="22" ry="3" fill="oklch(.2 .015 260 / .07)"/><rect x="0" y="9" width="40" height="56" rx="20" fill="oklch(.965 .005 230)"/><path d="M0 31V29A20 20 0 0 1 40 29V31Z" fill={fill}/><ellipse cx="13" cy="43" rx="4" ry="5" fill="oklch(.23 .015 260)"/><ellipse cx="28" cy="43" rx="4" ry="5" fill="oklch(.23 .015 260)"/><path d="M16 53Q21 57 25 53" stroke="oklch(.3 .015 260)" strokeWidth="1.6" strokeLinecap="round" fill="none"/></g>)}</svg>;
}

export function HomeScene({ concept, drawing }) {
  if(concept==='candy')return <div className={`candy-machine ${drawing?'is-drawing':''}`} aria-hidden="true"><span className="machine-shadow"/><div className="machine-ticket"><i/><i/><EyeSticker/></div><div className="machine-top"/><div className="machine-face"><span className="machine-slot"/><EyeSticker className="machine-eyes"/><span className="machine-dot"/></div><span className="loose-candy candy-one"/><span className="loose-candy candy-two"/></div>;
  if(concept==='garden')return <div className={`garden-scene ${drawing?'is-drawing':''}`} aria-hidden="true"><div className="garden-ticket"><span/><EyeSticker/></div><GrowingPlant level={2}/><span className="garden-seed"/><span className="garden-seed second"/></div>;
  return <div className={`spark-scene ${drawing?'is-drawing':''}`} aria-hidden="true"><div className="fan-card fan-one"/><div className="fan-card fan-two"/><div className="fan-card fan-front"><FireSpark className="scene-flame"/><EyeSticker/></div><span className="spark-dot spark-dot-one"/><span className="spark-dot spark-dot-two"/></div>;
}
