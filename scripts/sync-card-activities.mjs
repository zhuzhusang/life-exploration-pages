import fs from 'node:fs/promises';
const newline=String.fromCharCode(10);
const destination=new URL('../src/card-activities.js',import.meta.url);
const markdown=await fs.readFile(new URL('../CARD-CANDIDATES.md',import.meta.url),'utf8');
const categories={
 L1:'treasure',L2:'senses',L3:'create',L4:'experiment',L5:'create',L6:'archaeology',
 L7:'perspective',L8:'senses',L9:'create',L10:'perspective',L11:'collect',L12:'experiment',
 M1:'collect',M2:'collect',M3:'explore',M4:'create',M5:'archaeology',M6:'create',
 M7:'explore',M8:'experiment',M9:'create',M10:'create',M11:'explore',M12:'experiment',
 H1:'explore',H2:'explore',H3:'create',H4:'create',H5:'create',H6:'archaeology',
 H7:'explore',H8:'create',H9:'explore',H10:'create',H11:'create',H12:'treasure',
};
const outside=new Set(['M1','M3','M7','M11','H1','H2','H7','H9']);
const activities=[];
for(const rawLine of markdown.split(newline)){
 const line=rawLine.trimStart();
 if(!['| L','| M','| H'].some(prefix=>line.startsWith(prefix)))continue;
 const cells=line.split('|').slice(1,-1).map(cell=>cell.trim());
 if(cells.length!==8)throw new Error('Activity table must have eight columns: '+line);
 const sourceId=cells[0].split(' ')[0];
 const energy={'低':'low','中':'medium','高':'high'}[cells[1]];
 const people={'单人':'solo','双人':'team'}[cells[2]];
 const duration=cells[6].replace('分钟','').trim().split(/[–-]/).map(Number);
 if(!categories[sourceId]||!energy||!people||duration.length>2||duration[0]>duration.at(-1)||duration.some(value=>!Number.isFinite(value)||value<=0)||[3,4,5,7].some(index=>!cells[index]))throw new Error('Invalid activity: '+sourceId);
 const preparation=cells[5],task=cells[4];
 activities.push({
  id:'activity-'+sourceId,sourceId,energy,people,partySize:people==='solo'?1:2,category:categories[sourceId],
  title:cells[3],task,preparation,durationLabel:cells[6],minMinutes:duration[0],minutes:duration.at(-1),
  place:outside.has(sourceId)?'outside':'home',reward:cells[7],recommended:cells[0].includes('★'),
  steps:['准备：'+preparation+'。',...task.split(/[。；]/u).filter(Boolean).map(sentence=>sentence+'。')],
  team:people==='team'?task:'',
 });
}
if(activities.length!==36||new Set(activities.map(activity=>activity.id)).size!==36)throw new Error('Expected 36 distinct table activities');
for(const energy of ['low','medium','high'])for(const people of ['solo','team']){
 if(activities.filter(activity=>activity.energy===energy&&activity.people===people).length!==6)throw new Error('Expected six activities for '+energy+'/'+people);
}
const output='// Generated from CARD-CANDIDATES.md by npm run sync:cards.'+newline+'export const activityCards = '+JSON.stringify(activities,null,2)+';'+newline;
let previous='';try{previous=await fs.readFile(destination,'utf8');}catch(error){if(error.code!=='ENOENT')throw error;}
if(previous!==output)await fs.writeFile(destination,output);
console.log('Synced '+activities.length+' activities from CARD-CANDIDATES.md');
