import { useEffect, useRef, useState } from 'react';
import { Compass, BookOpen, Sparkles, Settings, ArrowRight, ArrowLeft, RotateCw, Check, X, Plus, Camera, Download, Upload, Trash2, Share2, Home, Footprints, Clock, Users, Leaf, Search, AudioLines, ScanEye, Palette, Archive, FlaskConical, CloudSun, ChevronRight, BatteryLow, BatteryMedium, BatteryFull, Grid3X3, WifiOff, Heart, Layers } from './icons';
import { cards, categories, drawCard, eligibleCards, shuffle, bingoPrompts, hasBingo, startOfWeek } from './cards';
import { loadData, saveData, compressPhoto, validateBackup } from './storage';
import { EmptyAlbum } from './DiscoveryArt';
import HomeConcept, { homeConcepts } from './HomeConcepts';
import WheelHome from './WheelHome';
import MachineHome from './MachineHome';
import SkyHome from './SkyHome';

const iconMap = { Compass, Leaf, Search, AudioLines, ScanEye, Palette, Archive, FlaskConical };
const initialSettings = { energy: 'low', people: 'solo', partySize:1, place: 'any', time: 15, weather: 'unknown' };
const energyLabels = { low: '很懒', medium: '一般', high: '有劲' };
const formatDate = date => new Date(date).toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' });

function CategoryIcon({ category, size = 24, ...props }) {
  const Icon = iconMap[categories[category]?.icon] || Compass;
  return <Icon size={size} strokeWidth={1.7} {...props} />;
}

function Modal({ title, onClose, children }) {
  const ref = useRef();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    const close = () => closeRef.current();
    dialog.addEventListener('cancel', close);
    return () => { dialog.removeEventListener('cancel', close); dialog.close(); };
  }, []);
  return <dialog ref={ref} className="modal" aria-labelledby="dialog-title" onClick={event => { if (event.target === ref.current) onClose(); }}>
    <header className="modal-head"><h2 id="dialog-title">{title}</h2><button className="icon-button" onClick={onClose} aria-label="关闭"><X /></button></header>
    {children}
  </dialog>;
}

function Choice({ value, onChange, options, label }) {
  return <div className="choices" role="group" aria-label={label}>{options.map(option => <button key={option.value} aria-pressed={value === option.value} className={value === option.value ? 'selected' : ''} onClick={() => onChange(option.value)}>{option.icon && <option.icon size={18} />}<span>{option.label}</span></button>)}</div>;
}

export default function App() {
  const requestedConcept = new URLSearchParams(window.location.search).get('home');
  const legacy = new URLSearchParams(window.location.search).get('legacy') === '1';
  const wheelArchive = new URLSearchParams(window.location.search).get('layout') === 'wheel';
  const machineArchive = new URLSearchParams(window.location.search).get('layout') === 'machine';
  const newDesign=!legacy&&!wheelArchive&&!machineArchive;
  const concept = Object.hasOwn(homeConcepts, requestedConcept) ? requestedConcept : 'candy';
  const [tab, setTab] = useState('explore');
  const [settings, setSettings] = useState(initialSettings);
  const [records, setRecords] = useState([]);
  const [selectedCards,setSelectedCards] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [phase, setPhase] = useState('draw');
  const [card, setCard] = useState(null);
  const [seen, setSeen] = useState([]);
  const [checked, setChecked] = useState([]);
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [wheelBusy,setWheelBusy] = useState(false);
  const [skyReset,setSkyReset] = useState(0);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [modal, setModal] = useState(null);
  const [filter, setFilter] = useState('all');
  const [offline, setOffline] = useState(!navigator.onLine);
  const [offlineReady, setOfflineReady] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installed, setInstalled] = useState(window.matchMedia('(display-mode: standalone)').matches || navigator.standalone);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [startedAt, setStartedAt] = useState(null);
  const [draftAvailable, setDraftAvailable] = useState(null);
  const mainRef = useRef();
  const importRef = useRef();
  const draftRef = useRef(false);
  useEffect(()=>{if(!newDesign)return;const meta=document.querySelector('meta[name="theme-color"]');if(!meta)return;const previous=meta.content;meta.content='#FF4545';return()=>{meta.content=previous;};},[newDesign]);

  useEffect(() => {
    let alive = true;
    Promise.all([loadData('records', []), loadData('settings', initialSettings), loadData('draft', null), loadData('selectedCards',[])])
      .then(([saved, prefs, draft, selected]) => {
        if (!alive) return;
        setRecords(saved); setSettings({ ...initialSettings, ...prefs }); setDraftAvailable(draft);setSelectedCards(selected);
      }).catch(() => { if (alive) setError('本机存储暂不可用。你仍可以抽卡，但记录可能无法保存。请使用普通浏览模式。'); })
      .finally(() => { if (alive) setLoaded(true); });
    const online = () => setOffline(!navigator.onLine);
    const ready = () => setOfflineReady(true);
    const install = event => { event.preventDefault(); setInstallPrompt(event); };
    const finishInstall = () => { setInstalled(true); setInstallPrompt(null); };
    const update = () => setToast('新版本已下载。关闭所有小小探险窗口后重新打开即可更新。');
    window.addEventListener('online', online); window.addEventListener('offline', online);
    window.addEventListener('offline-ready', ready); window.addEventListener('beforeinstallprompt', install);
    window.addEventListener('appinstalled', finishInstall); window.addEventListener('app-update', update);
    if (navigator.serviceWorker) navigator.serviceWorker.getRegistration().then(registration => { if (registration?.active) setOfflineReady(true); }).catch(() => {});
    return () => { alive = false; window.removeEventListener('online', online); window.removeEventListener('offline', online); window.removeEventListener('offline-ready', ready); window.removeEventListener('beforeinstallprompt', install); window.removeEventListener('appinstalled', finishInstall); window.removeEventListener('app-update', update); };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    saveData('settings', settings).catch(() => setError('偏好保存失败，当前选择仍可使用。'));
  }, [settings, loaded]);

  useEffect(() => {
    if (!loaded || !draftRef.current || phase === 'done' || busy) return;
    const timeout = setTimeout(() => {
      saveData('draft', { card, phase, checked, note, photo, startedAt, settings }).catch(() => setError('进度暂未保存到本机，请勿关闭页面。'));
    }, 350);
    return () => clearTimeout(timeout);
  }, [card, phase, checked, note, photo, startedAt, settings, loaded, busy]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (phase !== 'draw') window.scrollTo({ top: 0, behavior: 'instant' });
  }, [phase]);

  const changeTab = value => { setTab(value); setError(''); window.scrollTo({ top: 0, behavior: 'instant' }); };
  const changeSetting = (key, value) => {
    setSettings(previous => key==='party'?({...previous,people:value===0?'solo':'team',partySize:[1,2,3][value]}):key==='people'?({...previous,people:value,partySize:value==='team'?2:1}):({ ...previous, [key]: value })); setCard(null); setSeen([]); setError('');
  };
  const freshDraw = (overrides = {}) => {
    const nextSettings = { ...settings, ...overrides };
    const next = drawCard(nextSettings, [...records.map(record => record.cardId), ...seen], card?.id);
    if (!next) { setError('这个组合暂时没有合适的卡。试试「在家」或多留 5 分钟。'); return null; }
    setSettings(nextSettings); setCard(next); setSeen(previous => [...previous, next.id]);
    setChecked([]); setNote(''); setPhoto(null); setPhase('draw'); setError(''); setTab('explore');
    return next;
  };
  const start = async () => {
    if(!card||busy)return false;
    setBusy(true);setError('');
    try {
      if(!selectedCards.some(item=>item.card.id===card.id)) {
        const next=[{card,selectedAt:new Date().toISOString(),energy:settings.energy,people:settings.people,partySize:settings.partySize},...selectedCards];
        await saveData('selectedCards',next);setSelectedCards(next);
      }
      draftRef.current=true;setDraftAvailable(null);setStartedAt(new Date().toISOString());setPhase('active');mainRef.current?.focus();return true;
    } catch {setError('卡包保存失败，卡片还在。请检查本机空间后再选择。');return false;}
    finally {setBusy(false);}
  };
  const startBingo = () => {
    if (settings.weather === 'rain') { setToast('下雨时先在家探索吧，公园宾果留给适合出门的时候。'); return; }
    if (Number(settings.time) < 10) { setToast('公园宾果建议留出至少 10 分钟，也可以继续抽一张 5 分钟卡。'); return; }
    setCard({ id: 'park-bingo', category: 'explore', title: '公园宾果', place: 'outside', minutes: Math.min(20, Number(settings.time), settings.energy === 'low' ? 10 : 20), task: '在公园或附近绿地找格子里的小事物。点亮任意一条横线、竖线或对角线，就算完成。', reward: '一张属于今天的公园发现地图', bingo: shuffle(bingoPrompts).slice(0, 9) });
    setChecked([]); setNote(''); setPhoto(null); setPhase('active'); setTab('explore'); setStartedAt(new Date().toISOString()); draftRef.current = true; setDraftAvailable(null); setError('');
  };
  const toggleCheck = index => setChecked(previous => previous.includes(index) ? previous.filter(item => item !== index) : [...previous, index]);
  const pause = async () => {
    setBusy(true);
    try {
      const draft = { card, phase, checked, note, photo, startedAt, settings };
      await saveData('draft', draft);
      draftRef.current = false; setDraftAvailable(draft); setCard(null); setPhase('draw'); setToast('进度已留好。想继续的时候再回来。');return true;
    } catch { setError('进度保存失败，请留在当前页面或先记录这次发现。');return false; }
    finally { setBusy(false); }
  };
  const resume = () => {
    const draft = draftAvailable;
    if (!draft?.card) return;
    setCard(draft.card); setPhase(draft.phase === 'record' ? 'record' : 'active'); setChecked(draft.checked || []); setNote(draft.note || ''); setPhoto(draft.photo || null); setSettings(draft.settings || settings); setStartedAt(draft.startedAt); draftRef.current = true; setDraftAvailable(null); setError('');
  };
  const goHome = async () => {
    if(phase==='active'||phase==='record'){if(!(await pause()))return;}
    else if(phase==='done'){setCard(null);setPhase('draw');}
    setSkyReset(previous=>previous+1);
    changeTab('explore');
  };
  const addPhoto = async event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setPhotoBusy(true); setError('');
    try { setPhoto(await compressPhoto(file)); }
    catch (error) { setError(error.message); }
    finally { setPhotoBusy(false); }
  };
  const saveRecord = async event => {
    event.preventDefault(); setBusy(true); setError('');
    const id = globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    const record = { id, cardId: card.id, title: card.title, category: card.category, date: new Date().toISOString(), note: note.trim(), photo, energy: settings.energy, people: settings.people };
    const next = [record, ...records];
    try {
      await saveData('records', next);
      draftRef.current = false;
      setRecords(next); setPhase('done'); setDraftAvailable(null);
      await saveData('draft', null).catch(() => setToast('发现已保存，但旧任务进度清理失败。'));
    } catch { setError('保存失败，可能是本机空间不足。你的照片和文字还在，可以移除照片再保存。'); }
    finally { setBusy(false); }
  };
  const exportBackup = () => {
    const blob = new Blob([JSON.stringify({ app: 'little-exploration', version: 1, records }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = `小小探险-${new Date().toISOString().slice(0,10)}.json`; anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000); setToast('备份已导出，包含记录和照片。');
  };
  const importBackup = async event => {
    const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
    setBusy(true); setError('');
    try {
      if (file.size > 50 * 1024 * 1024) throw new Error('备份超过 50MB，请使用更小的备份。');
      const imported = validateBackup(JSON.parse(await file.text()));
      const existing = new Set(records.map(record => record.id));
      const additions = imported.filter(record => !existing.has(record.id));
      const merged = [...records, ...additions].sort((a,b) => new Date(b.date) - new Date(a.date));
      await saveData('records', merged); setRecords(merged); setToast(`已导入 ${additions.length} 条发现，不覆盖现有记录。`);
    } catch (error) { setError(error instanceof SyntaxError ? '备份文件无法读取，请选择导出的 JSON 文件。' : error.message || '导入失败，请检查本机剩余空间。'); }
    finally { setBusy(false); }
  };
  const deleteRecord = async record => {
    setBusy(true);
    try { const next = records.filter(item => item.id !== record.id); await saveData('records', next); setRecords(next); setModal(null); setConfirmDelete(false); setToast('这条发现已删除。'); }
    catch { setError('删除失败，请稍后再试。'); }
    finally { setBusy(false); }
  };
  const shareRecord = async record => {
    const text = `我的小小探险：${record.title}\n${record.note || '今天发现了日常的另一面。'}`;
    try {
      if (navigator.share) await navigator.share({ title: '小小探险', text });
      else if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); setToast('发现文案已复制。'); }
      else { setToast('当前浏览器不支持分享，请长按复制这条发现的文字。'); }
    } catch (error) { if (error.name !== 'AbortError') setToast('分享暂未成功，可以稍后再试。'); }
  };
  const install = async () => {
    if (!installPrompt) { setModal({ type: 'install' }); return; }
    await installPrompt.prompt(); await installPrompt.userChoice; setInstallPrompt(null);
  };

  const weekly = records.filter(record => new Date(record.date) >= startOfWeek() && new Date(record.date) <= new Date());
  const weeklyCategories = [...new Set(weekly.map(record => record.category))];
  const visibleRecords = records.filter(record => filter === 'all' || record.category === filter);
  const currentCategory = categories[card?.category];
  const canBingo = card?.bingo && hasBingo(checked);
  const wheelSettings={...settings,...(newDesign?{partySize:settings.people==='team'?2:1}:{}),place:'any',time:settings.energy==='low'?10:settings.energy==='medium'?60:180};
  const revealFromRain=next=>{
    setSettings(wheelSettings);setCard(next);setSeen(previous=>[...previous,next.id]);setChecked([]);setNote('');setPhoto(null);setError('');
  };

  return <div className="app-shell" data-home={tab === 'explore' && phase === 'draw'} data-machine={machineArchive&&tab==='explore'&&phase==='draw'} data-sky={newDesign&&tab==='explore'&&phase==='draw'} data-new-design={newDesign}>
    <a className="skip-link" href="#main-content">跳到主要内容</a>
    {legacy&&<aside className="sidebar">
      <a className="brand" href="#" onClick={event => { event.preventDefault(); changeTab('explore'); }}><span className="brand-mark"><Compass size={26} /></span><span>小小探险<small>日常，也有另一面</small></span></a>
      <nav aria-label="主导航">{[['explore',Compass,'去探索'],['collection',BookOpen,'我的图鉴'],['recap',Sparkles,'本周回顾']].map(([value,Icon,label]) => <button key={value} className={`nav-item ${tab === value ? 'active' : ''}`} aria-current={tab === value ? 'page' : undefined} onClick={() => changeTab(value)}><Icon size={21} /><span>{label}</span></button>)}</nav>
      <div className="sidebar-note"><Leaf size={28} /><p>不用去很远，<br />也能发现一点新鲜。</p><span>想停下来，随时都可以。</span></div>
      <button className="nav-item settings-button" onClick={() => { setError(''); setModal({ type: 'settings' }); }}><Settings size={20} />设置与备份</button>
    </aside>}

    <div className="main-wrap">
      {legacy?<header className="topbar"><span className="mobile-brand"><span className="brand-mark"><Compass size={23} /></span>小小探险</span><span className="desktop-date">{new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' })}</span><div className="top-actions">{offline && <span className="offline-status"><WifiOff size={15} />离线</span>}{!installed && <button className="install-button" onClick={install}><Plus size={16} /><span>添加到主屏幕</span></button>}<button className="icon-button mobile-settings" aria-label="设置与备份" onClick={() => { setError(''); setModal({ type: 'settings' }); }}><Settings size={21} /></button></div></header>:<header className="wheel-topbar"><a href="#" className="wheel-wordmark" aria-label="小小探险，返回首页" onClick={event=>{event.preventDefault();goHome();}}><Compass size={21}/><span>小小探险</span></a><button className="card-pack-button" aria-label={`卡包，已选 ${selectedCards.length} 张卡片`} disabled={wheelBusy} onClick={()=>{setError('');setModal({type:'pack'});}}><Layers size={24}/>{selectedCards.length>0&&<span className="card-pack-count">{selectedCards.length}</span>}</button></header>}
      <main id="main-content" ref={mainRef} tabIndex={-1} className={tab === 'explore' && phase === 'draw' ? (legacy?'home-content':wheelArchive?'wheel-content':machineArchive?'machine-content':'sky-content') : undefined}>
        {error && <div className="error-banner" role="alert">{error}<button aria-label="关闭提示" onClick={() => setError('')}><X size={18} /></button></div>}
        {!loaded ? <div className="loading" aria-label="正在读取本机记录"><div /><div /><div /></div> : <>
        {tab === 'explore' && <>
          {phase === 'draw' && <>
            {legacy?<>
            <HomeConcept concept={concept} settings={settings} onSettingChange={changeSetting} onDraw={freshDraw} onStart={start} card={card} draftAvailable={draftAvailable} onResume={resume} extraPreferences={<>
              <div className="preference-field"><h3>想在哪里？</h3><Choice label="探索场景" value={settings.place} onChange={value => changeSetting('place',value)} options={[{value:'any',label:'都可以'},{value:'home',label:'在家',icon:Home},{value:'outside',label:'出门',icon:Footprints}]} /></div>
              <div className="compact-fields"><label><Clock size={16}/>可用时间<select value={settings.time} onChange={event=>changeSetting('time',Number(event.target.value))}>{[5,15,30,60,180].map(time=><option value={time} key={time}>{time===180?'半天':`${time} 分钟`}</option>)}</select></label><label><CloudSun size={16}/>现在天气<select value={settings.weather} onChange={event=>changeSetting('weather',event.target.value)}><option value="unknown">不限制</option><option value="clear">适合出门</option><option value="rain">下雨 / 不宜外出</option></select></label></div>
            </>}/>
            <section className="bingo-teaser"><div className="bingo-mini" aria-hidden="true">{Array.from({length:9},(_,i)=><i key={i} className={[0,4,8].includes(i)?'filled':''}/>)}</div><div><span className="mini-label">换一种玩法</span><h2>把公园，变成寻宝地图。</h2><p>一片绿色、一处反光。找到小事物，连成一条线。</p></div><button className="secondary" onClick={startBingo}>玩公园宾果<ArrowRight size={17} /></button></section>
            {records.length > 0 && <section className="recent-section"><div className="section-head"><h2>最近的小发现</h2><button className="text-button" onClick={() => changeTab('collection')}>打开图鉴<ChevronRight size={16} /></button></div><div className="recent-list">{records.slice(0,3).map(record => <button key={record.id} className="recent-item" onClick={() => { setConfirmDelete(false); setModal({type:'record',record}); }}>{record.photo ? <img src={record.photo} alt=""/> : <span className={`record-icon ${categories[record.category].color}`}><CategoryIcon category={record.category}/></span>}<span><strong>{record.title}</strong><small>{formatDate(record.date)}</small></span><ChevronRight size={17}/></button>)}</div></section>}
            </>:wheelArchive?<WheelHome settings={wheelSettings} onSettingChange={changeSetting} onDraw={()=>freshDraw({place:'any',time:wheelSettings.time})} onStart={start} card={card} error={error} draftAvailable={draftAvailable} onResume={resume} onBusyChange={setWheelBusy}/>:machineArchive?<MachineHome settings={wheelSettings} onSettingChange={changeSetting} onDraw={()=>freshDraw({place:'any',time:wheelSettings.time})} onStart={start} card={card} error={error} draftAvailable={draftAvailable} onResume={resume} onBusyChange={setWheelBusy}/>:<SkyHome settings={wheelSettings} onSettingChange={changeSetting} onReveal={revealFromRain} onStart={start} card={card} error={error} history={[...records.map(item=>item.cardId),...seen,...selectedCards.map(item=>item.card.id)]} draftAvailable={draftAvailable} onResume={resume} resetKey={skyReset}/>}
          </>}

          {phase === 'active' && card && <section className="journey-page"><button className="text-button" onClick={pause} disabled={busy}><ArrowLeft size={17}/>先歇一会，保留进度</button><div className="page-heading"><div><span className="greeting">这一次，只做一件小事</span><h1>{card.title}</h1><p>{card.durationLabel||card.minutes+' 分钟'} · {(card.people||settings.people)==='team'?'双人':'单人'} · {card.preparation||(card.place==='home'?'在家就能开始':'安全的公共区域，随时可以折返')}</p></div><span className={`journey-icon ${currentCategory.color}`}><CategoryIcon category={card.category} size={36}/></span></div>
            {card.bingo ? <><p className="bingo-instruction">{card.task}</p><div className="bingo-board">{card.bingo.map((item,index)=><button key={item} className={checked.includes(index)?'checked':''} aria-pressed={checked.includes(index)} onClick={()=>toggleCheck(index)}>{checked.includes(index)?<Check size={24}/>:<span className="bingo-number">{index+1}</span>}<span>{item}</span></button>)}</div><div className="bingo-progress" role="status">{canBingo ? <><Sparkles size={20}/>连成一条线了！这一小片日常被你点亮。</> : <><Grid3X3 size={20}/>已发现 {checked.length} / 9，连成一条线就好。</>}</div></>
            : <><div className="task-summary"><CategoryIcon category={card.category}/><p>{card.task}</p></div><div className="steps-list">{card.steps.map((step,index)=><button key={index} className={`step-item ${checked.includes(index)?'checked':''}`} aria-pressed={checked.includes(index)} onClick={()=>toggleCheck(index)}><span className="step-check">{checked.includes(index)?<Check size={18}/>:index+1}</span><span>{step}</span></button>)}</div></>}
            {settings.people==='team' && !card.sourceId && <div className="companion-tip"><Users size={22}/><p>{card.team}</p></div>}
            <p className="safety-note">记录或拍照都是可选项，做完活动本身就算完成。出门时注意脚下和交通。</p>
            <button className="primary wide" onClick={()=>{setPhase('record');setError('');}}>把这次发现记下来<ArrowRight size={18}/></button><p className="center-note">没有连成线、只做了一点点，也值得留下。</p>
          </section>}

          {phase === 'record' && card && <section className="record-page"><button className="text-button" onClick={()=>{setPhase('active');setError('');}}><ArrowLeft size={17}/>回到探索</button><div className="page-heading"><div><span className="greeting">给这一刻留个位置</span><h1>你发现了什么？</h1><p>「{card.title}」· {currentCategory.name}</p></div></div><form onSubmit={saveRecord}>
            <div className="photo-field">{photo ? <div className="photo-preview"><img src={photo} alt="本次发现的照片"/><button type="button" className="icon-button" aria-label="移除照片" onClick={()=>setPhoto(null)}><X/></button></div> : <label className={`photo-upload ${photoBusy?'is-busy':''}`}><Camera size={30}/><strong>{photoBusy?'正在处理照片…':'加一张照片'}</strong><span>可选，只有文字也很好</span><input type="file" accept="image/*" onChange={addPhoto} disabled={photoBusy || busy}/></label>}</div>
            <label className="note-label" htmlFor="discovery-note">一句话，留给以后的自己<span>可选</span></label><textarea id="discovery-note" maxLength={300} value={note} onChange={event=>setNote(event.target.value)} placeholder="比如：原来楼下那棵树的叶子，有三种绿色。" rows={4}/><div className="note-counter">{note.length} / 300</div><p className="privacy-note"><Home size={16}/>照片与记录只保存在这台设备，不上传。</p><button className="primary wide" disabled={busy || photoBusy} type="submit">{busy?'正在保存…':'收进我的图鉴'}<BookOpen size={18}/></button><button className="text-button pause-record" type="button" disabled={busy || photoBusy} onClick={pause}>先不记录，保留进度</button>
          </form></section>}

          {phase === 'done' && card && <section className="done-page"><span className="done-symbol"><Check size={40}/></span><span className="greeting">一点点，也是一场探险</span><h1>发现已经收好了。</h1><p>「{card.title}」<br/>以后回头看，会记得今天。</p><button className="primary" onClick={()=>changeTab('collection')}>看看我的图鉴<BookOpen size={18}/></button><button className="secondary" onClick={()=>{draftRef.current=false;freshDraw();}}>再抽一张<Sparkles size={18}/></button>{card.place==='home' && settings.weather!=='rain' && <button className="text-button" onClick={()=>{draftRef.current=false;freshDraw({place:'outside',energy:'low',time:5});}}>如果还有一点能量，试试楼下 5 分钟<ArrowRight size={16}/></button>}</section>}
        </>}

        {tab === 'collection' && <><section className="page-heading"><div><span className="greeting">你看见过的，都在这里</span><h1>我的生活图鉴</h1><p>{records.length ? `${records.length} 次小发现，拼成你自己的日常。` : '从第一张卡开始，收藏自己的小发现。'}</p></div><BookOpen className="heading-plain-icon" size={36}/></section>
          <div className="filter-row" role="group" aria-label="图鉴类别筛选"><button aria-pressed={filter==='all'} className={filter==='all'?'active':''} onClick={()=>setFilter('all')}>全部<span>{records.length}</span></button>{Object.entries(categories).map(([key,category])=><button key={key} aria-pressed={filter===key} className={filter===key?'active':''} onClick={()=>setFilter(key)}>{category.name}</button>)}</div>
          {visibleRecords.length ? <div className="collection-grid">{visibleRecords.map(record=><button key={record.id} className="collection-item" onClick={()=>{setConfirmDelete(false);setError('');setModal({type:'record',record});}}><div className={`collection-cover ${categories[record.category].color}`}><span className="collection-category"><CategoryIcon category={record.category} size={14}/>{categories[record.category].name}</span>{record.photo?<img src={record.photo} loading="lazy" alt=""/>:<><CategoryIcon category={record.category} size={48}/><span className="collection-cover-caption">{categories[record.category].name}里的小发现</span></>}</div><div className="collection-info"><span className="record-meta">{formatDate(record.date)}</span><h2>{record.title}</h2><p>{record.note || '这一刻，值得被记住。'}</p></div></button>)}</div> : <section className="empty-state"><EmptyAlbum/><h2>{filter==='all'?'第一份收藏，等着你来发现。':'这一页，留给下次的小发现。'}</h2><p>不需要特别的地方，也不需要很有精神。<br/>从一张 5 分钟的小卡开始。</p><button className="primary" onClick={()=>changeTab('explore')}>去抽一张卡<ArrowRight size={18}/></button></section>}
          <p className="collection-footnote">图鉴仅保存在本机。换手机或清除浏览器数据前，请在设置中导出备份。</p>
        </>}

        {tab === 'recap' && <>
          <section className="page-heading"><div><span className="greeting">回头看看这一周</span><h1 className="recap-heading">日常里，<span>藏着这些美好。</span></h1><p>{formatDate(startOfWeek())} 至今天 · 本周的小回顾</p></div><Sparkles className="heading-plain-icon" size={36}/></section>
          {weekly.length ? <>
            <section className="recap-summary">
              <div className="recap-copy"><span className="recap-flower" aria-hidden="true"><Sparkles size={32}/></span><h2>这一周，你给日常<br/>换了 {weekly.length} 次视角。</h2><p>你发现了{weeklyCategories.map(key=>categories[key].name).join('、')}里的乐趣。{weekly.some(record=>record.energy==='low')?'有些发现，在很懒的时候也发生了。':'每一次开始，都给平常的生活添了一点新鲜。'}</p><span className="recap-footnote">没有连续打卡，只有你真正看见的。</span></div>
              <div className="recap-keepsakes" aria-label="本周发现的片段">{weekly.slice(0,3).map((record,index)=><div key={record.id} className={`keepsake keepsake-${index}`}><div className={`keepsake-image ${categories[record.category].color}`}>{record.photo ? <img src={record.photo} alt={record.title}/> : <CategoryIcon category={record.category} size={32}/>}</div><span>{record.title}</span></div>)}</div>
            </section>
            <div className="section-head"><h2>值得再看一眼的时刻</h2></div>
            <div className="recap-timeline">{weekly.map(record=><article key={record.id}><span className="timeline-dot"/><span className="record-meta">{formatDate(record.date)}</span><h3>{record.title}</h3><p>{record.note || '留下一次小发现。'}</p><button className="text-button" onClick={()=>{setConfirmDelete(false);setModal({type:'record',record});}}>看看这次发现<ChevronRight size={16}/></button></article>)}</div>
          </> : <section className="empty-state"><EmptyAlbum/><h2>这周还没有留下发现。</h2><p>回顾不会催你完成什么。<br/>想开始时，抽一张小卡就好。</p><button className="primary" onClick={()=>changeTab('explore')}>去探索一点点<ArrowRight size={18}/></button></section>}
        </>}
        </>}
      </main>
    </div>

    {modal && <Modal title={modal.type==='pack'?'已选卡片':modal.type==='settings'?'设置与备份':modal.type==='install'?'把小探险装进口袋':modal.record.title} onClose={()=>{setModal(null);setConfirmDelete(false);setError('');}}>
      {modal.type==='pack'&&<div className="card-pack-content">{selectedCards.length?selectedCards.map(item=><details className="pack-card" key={item.card.id}><summary>{item.card.title}<small>{categories[item.card.category].name} · {formatDate(item.selectedAt)}</small></summary><p>{item.card.task}</p></details>):<div className="pack-empty"><Layers size={36}/><h3>选中的卡，会留在这里。</h3><p>抽到不算收录。选择一张卡并开始探索后，<br/>它才会进入你的卡包。</p></div>}<div className="pack-footer"><button onClick={()=>{setModal(null);changeTab('collection');}}>查看生活图鉴<ChevronRight size={16}/></button><button onClick={()=>{setModal(null);changeTab('recap');}}>看看本周发现<ChevronRight size={16}/></button><button onClick={()=>setModal({type:'settings'})}>备份与设置<Settings size={16}/></button></div></div>}
      {modal.type==='settings' && <div className="settings-content"><div className="storage-notice"><Home size={25}/><h3>你的发现，只属于你</h3><p>没有账户，不收集定位，不上传照片。记录保存在当前浏览器中，不会自动跨设备同步。</p></div><div className="settings-row"><span><strong>离线探索</strong><small>{offlineReady?'卡片已缓存，断网也能探索和记录。':'请先联网打开正式版本，完成离线缓存。'}</small></span>{offlineReady?<Check size={20}/>:<WifiOff size={20}/>}</div><button className="settings-row" onClick={exportBackup} disabled={busy || !loaded}><span><strong>导出图鉴备份</strong><small>{records.length} 条记录，包含照片</small></span><Download size={21}/></button><button className="settings-row" onClick={()=>importRef.current.click()} disabled={busy}><span><strong>{busy?'正在导入…':'导入图鉴备份'}</strong><small>合并记录，不覆盖现有发现</small></span><Upload size={21}/></button><input ref={importRef} type="file" accept=".json,application/json" onChange={importBackup} hidden/>{!installed && <button className="settings-row" onClick={install}><span><strong>添加到主屏幕</strong><small>像普通 App 一样从手机打开</small></span><Plus size={21}/></button>}<p className="settings-caution">清除网站数据、卸载浏览器或更换设备可能丢失记录。重要的发现记得定期备份。PWA 安装和离线功能需要 HTTPS（本机 localhost 除外）。</p><span className="version">小小探险 v0.1 · 人工策划 {cards.length} 张卡</span></div>}
      {modal.type==='install' && <div className="install-guide"><span className="brand-mark"><Compass size={32}/></span><p>安装后，从主屏幕就能开始探索。</p><h3>iPhone / iPad</h3><p>用 Safari 打开本站，轻点「分享」，选择「添加到主屏幕」。</p><h3>Android</h3><p>用 Chrome 打开本站，进入右上角菜单，选择「安装应用」或「添加到主屏幕」。</p><p className="settings-caution">首次联网打开一次，完成缓存后即可离线使用。手机安装需部署到 HTTPS 地址，普通局域网 HTTP 不支持完整 PWA。</p></div>}
      {modal.type==='record' && <div className="record-detail">{modal.record.photo && <img src={modal.record.photo} alt={`「${modal.record.title}」的发现照片`}/>}<span className="record-meta">{formatDate(modal.record.date)} · {categories[modal.record.category].name} · {energyLabels[modal.record.energy] || '很懒'}</span><p className="detail-note">{modal.record.note || '没有写下文字，也留下了一次发现。'}</p><button className="secondary wide" onClick={()=>shareRecord(modal.record)}><Share2 size={18}/>分享这次发现</button>{confirmDelete?<div className="delete-confirm"><p>删除后无法恢复，确定删除这条发现？</p><button className="danger" disabled={busy} onClick={()=>deleteRecord(modal.record)}>{busy?'正在删除…':'确认删除'}</button><button className="text-button" disabled={busy} onClick={()=>setConfirmDelete(false)}>保留发现</button></div>:<button className="text-button delete-link" onClick={()=>setConfirmDelete(true)}><Trash2 size={16}/>删除这条发现</button>}</div>}
      {error && <p className="modal-error" role="alert">{error}</p>}
    </Modal>}
    {toast && <div className="toast" role="status"><Check size={18}/>{toast}</div>}
  </div>;
}
