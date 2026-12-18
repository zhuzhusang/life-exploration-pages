import {useEffect,useId,useRef,useState} from 'react';

// A rounded lens: distortion and reflection exist only along the curved bezel.
// See notes/glass-material.md for sources and browser support.
function lensMaps(width,height,radius,{depth,refraction,inner=false}){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  const context=canvas.getContext('2d');
  if(!context)return null;
  const displacement=context.createImageData(width,height);
  const reflection=context.createImageData(width,height);
  const bezel=inner?12:8,thickness=depth*.38,scale=64;
  const lightAngle=34*Math.PI/180;
  const light={x:Math.cos(lightAngle),y:-Math.sin(lightAngle)};
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const px=x+.5-width/2,py=y+.5-height/2;
    const qx=Math.abs(px)-(width/2-radius),qy=Math.abs(py)-(height/2-radius);
    const cx=Math.max(qx,0),cy=Math.max(qy,0);
    const corner=Math.hypot(cx,cy);
    const distance=-(corner+Math.min(Math.max(qx,qy),0)-radius);
    let nx=0,ny=0;
    if(corner>0){nx=cx/corner*Math.sign(px);ny=cy/corner*Math.sign(py);}
    else if(qx>qy)nx=Math.sign(px);else ny=Math.sign(py);
    let offset=0,alpha=0;
    if(distance>=0&&distance<bezel){
      const u=Math.max(.001,Math.min(.999,distance/bezel));
      const base=1-Math.pow(1-u,4);
      const heightAt=Math.pow(base,.25);
      const slope=thickness/bezel*Math.pow(1-u,3)/Math.pow(base,.75);
      const incidence=Math.atan(slope);
      const transmitted=Math.asin(Math.sin(incidence)/1.5);
      offset=(thickness*heightAt+3)*Math.tan(incidence-transmitted)*refraction;
      const alignment=nx*light.x+ny*light.y;
      const rim=Math.exp(-Math.pow((distance-(inner?.8:1.1))/(inner?1:1.3),2));
      alpha=inner?rim*(.65+.4*Math.max(0,alignment)+.18*Math.max(0,-alignment)):rim*(.1+.32*Math.pow(Math.max(0,alignment),2)+.12*Math.max(0,-alignment));
    }
    const i=(y*width+x)*4;
    // SVG displacement is scale * (channel / 255 - .5). Convex lens samples inward.
    displacement.data[i]=Math.round(255*(.5-nx*offset/scale));
    displacement.data[i+1]=Math.round(255*(.5-ny*offset/scale));
    displacement.data[i+2]=128;displacement.data[i+3]=255;
    reflection.data[i]=255;reflection.data[i+1]=253;reflection.data[i+2]=247;
    reflection.data[i+3]=Math.round(Math.min(1,alpha)*255);
  }
  context.putImageData(displacement,0,0);const distortion=canvas.toDataURL();
  context.putImageData(reflection,0,0);const highlight=canvas.toDataURL();
  // Calibrated against the full-frame reference, using SVG standard deviation.
  return {width,height,scale,distortion,highlight,blur:inner?2.5:1.5};
}

export default function GlassSurface(){
  const host=useRef();
  const id='sky-glass-'+useId().replace(/[^a-zA-Z0-9_-]/g,'');
  const [maps,setMaps]=useState(null);
  const chromium=/Chrome\//.test(navigator.userAgent)&&! /EdgiOS|CriOS/.test(navigator.userAgent);
  useEffect(()=>{
    const node=host.current;let previous='',frame;
    const update=()=>{
      const width=Math.round(node.clientWidth),height=Math.round(node.clientHeight);
      const key=width+'x'+height;if(!width||!height||key===previous)return;
      previous=key;setMaps({outer:lensMaps(width,height,28,{depth:57,refraction:1}),inner:lensMaps(width-18,height-16,20,{depth:43,refraction:.57,inner:true})});
    };
    const observer=new ResizeObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(update);});
    update();observer.observe(node);
    return()=>{observer.disconnect();cancelAnimationFrame(frame);};
  },[]);
  const optical=maps?.outer&&maps?.inner&&chromium;
  const filter=layer=>optical?{backdropFilter:'url(#'+id+'-'+layer+')',WebkitBackdropFilter:'url(#'+id+'-'+layer+')'}:undefined;
  return <div ref={host} className="sky-glass-surface" aria-hidden="true" data-optics={optical?'refraction':'fallback'}>
    {maps&&chromium&&<svg className="sky-glass-filter" width="0" height="0" focusable="false"><defs>
      {Object.entries(maps).filter(([,map])=>map).map(([layer,map])=><filter key={layer} id={id+'-'+layer} x="0" y="0" width={map.width} height={map.height} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
        <feGaussianBlur in="SourceGraphic" stdDeviation={map.blur} result="softened"/>
        <feImage href={map.distortion} x="0" y="0" width={map.width} height={map.height} result="lens"/>
        <feDisplacementMap in="softened" in2="lens" scale={map.scale} xChannelSelector="R" yChannelSelector="G"/>
      </filter>)}
    </defs></svg>}
    <div className="sky-glass-pane sky-glass-outer" style={filter('outer')}/>
    {maps?.outer&&<img className="sky-glass-reflection sky-glass-outer" src={maps.outer.highlight} alt="" width={maps.outer.width} height={maps.outer.height}/>}
    <div className="sky-glass-pane sky-glass-inner" style={filter('inner')}/>
    {maps?.inner&&<img className="sky-glass-reflection sky-glass-inner" src={maps.inner.highlight} alt="" width={maps.inner.width} height={maps.inner.height}/>}
  </div>;
}
