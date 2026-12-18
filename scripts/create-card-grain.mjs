import fs from 'node:fs';
import path from 'node:path';
import { deflateSync } from 'node:zlib';

const width=256,height=256;
const raw=Buffer.alloc(height*(width*3+1));
let seed=92417;
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const value=105+(seed>>>24)%47,offset=y*(width*3+1)+1+x*3;
  raw[offset]=raw[offset+1]=raw[offset+2]=value;
}
function crc32(buffer){let crc=0xffffffff;for(const byte of buffer){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return(crc^0xffffffff)>>>0;}
function chunk(type,data){const name=Buffer.from(type);const size=Buffer.alloc(4);size.writeUInt32BE(data.length);const crc=Buffer.alloc(4);crc.writeUInt32BE(crc32(Buffer.concat([name,data])));return Buffer.concat([size,name,data,crc]);}
const header=Buffer.alloc(13);header.writeUInt32BE(width,0);header.writeUInt32BE(height,4);header[8]=8;header[9]=2;
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
const directory=path.resolve('public/textures');fs.mkdirSync(directory,{recursive:true});fs.writeFileSync(path.join(directory,'card-grain.png'),png);
console.log(`Created deterministic ${width}×${height} matte texture (${png.length} bytes).`);
