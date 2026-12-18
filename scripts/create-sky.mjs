import fs from 'node:fs';
import path from 'node:path';
import {deflateSync} from 'node:zlib';

const width=1200,height=900,raw=Buffer.alloc(height*(width*3+1));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
function hash(x,y){let h=Math.imul(x,374761393)+Math.imul(y,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967295;}
function noise(x,y){const ix=Math.floor(x),iy=Math.floor(y),fx=smooth(x-ix),fy=smooth(y-iy);return mix(mix(hash(ix,iy),hash(ix+1,iy),fx),mix(hash(ix,iy+1),hash(ix+1,iy+1),fx),fy);}
function fbm(x,y){let result=0,weight=.5;for(let octave=0;octave<5;octave++){result+=noise(x,y)*weight;x=x*2.04+7.1;y=y*2.04+3.6;weight*=.5;}return result;}
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const sky=[mix(46,139,y/height),mix(157,201,y/height),255];
  const cloudy=fbm(x*.005,y*.005);
  const density=Math.max(0,Math.min(1,(cloudy-.39)*6.2));
  const alpha=Math.min(.89,density*density*.94);
  const shade=fbm(x*.008+40,y*.008+70);
  const white=[mix(222,255,shade),mix(237,255,shade),mix(247,255,shade)];
  const offset=y*(width*3+1)+1+x*3;
  for(let channel=0;channel<3;channel++)raw[offset+channel]=Math.round(mix(sky[channel],white[channel],alpha));
}
function crc32(buffer){let c=0xffffffff;for(const b of buffer){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
function chunk(type,data){const name=Buffer.from(type),size=Buffer.alloc(4),crc=Buffer.alloc(4);size.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([name,data])));return Buffer.concat([size,name,data,crc]);}
const header=Buffer.alloc(13);header.writeUInt32BE(width,0);header.writeUInt32BE(height,4);header[8]=8;header[9]=2;
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
const folder=path.resolve('public/sky');fs.mkdirSync(folder,{recursive:true});fs.writeFileSync(path.join(folder,'clouds.png'),png);console.log(`Original procedural sky: ${width}×${height}, ${png.length} bytes.`);
