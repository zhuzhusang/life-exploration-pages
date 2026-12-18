import {activityCards} from './card-activities.js';

export const categories = {
  treasure: { name: '寻宝', icon: 'Search', color: 'mint' },
  collect: { name: '收集', icon: 'Leaf', color: 'mint' },
  senses: { name: '感官', icon: 'AudioLines', color: 'lavender' },
  perspective: { name: '换视角', icon: 'ScanEye', color: 'lavender' },
  create: { name: '创作', icon: 'Palette', color: 'peach' },
  archaeology: { name: '居家考古', icon: 'Archive', color: 'peach' },
  experiment: { name: '小实验', icon: 'FlaskConical', color: 'yellow' },
  explore: { name: '地图探索', icon: 'Compass', color: 'yellow' },
};

export const bingoPrompts = ['一片绿色', '弯曲的线条', '长长的影子', '一处反光', '有纹理的表面', '一阵轻轻的风', '一个圆形', '远处的声音', '你喜欢的颜色', '新长出的叶子', '一朵云', '一处文字', '柔软的形状', '一处旧痕迹', '两种不同的叶子', '一张公共长椅', '一条小路', '你想记住的画面'];

export const cards=activityCards.map(card=>['M3','H7'].includes(card.sourceId)?{...card,bingo:bingoPrompts.slice(0,9)}:card);

export function shuffle(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function eligibleCards({energy='low',people='solo',partySize,time=Infinity,place='any',weather='unknown'}) {
  const participants=partySize??(people==='team'?2:1);
  return cards.filter(card=>card.energy===energy&&card.people===people&&card.partySize===participants&&card.minutes<=Number(time)&&
    (place==='any'||card.place===place)&&!(weather==='rain'&&card.place==='outside'));
}

export function drawCard(settings, history = [], previousId, random = Math.random) {
  const pool = eligibleCards(settings).filter(card => card.id !== previousId);
  if (!pool.length) return null;
  const fresh = pool.filter(card => !history.includes(card.id));
  const choices = fresh.length ? fresh : pool;
  return choices[Math.floor(random() * choices.length)];
}

export function hasBingo(checked) {
  return [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]].some(line => line.every(i => checked.includes(i)));
}

export function startOfWeek(date = new Date()) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (start.getDay() + 6) % 7);
  return start;
}
