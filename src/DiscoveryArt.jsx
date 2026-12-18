import { AudioLines, Compass, Leaf, ScanEye, Sparkles } from './icons';

/** Geometric cards, not external imagery: available offline from the first load. */
export function DiscoveryDeck() {
  return <div className="discovery-deck" aria-hidden="true">
    <div className="deck-back deck-sound"><AudioLines size={34} strokeWidth={1.6}/></div>
    <div className="deck-back deck-view"><ScanEye size={34} strokeWidth={1.6}/></div>
    <div className="deck-front"><span className="deck-corner"><Sparkles size={16}/><span>日常探索</span></span><Compass size={54} strokeWidth={1.3}/><span className="deck-title">换个角度<br/>看世界</span><span className="deck-bottom"><Leaf size={15}/><span>小小探险</span></span></div>
    <Sparkles className="deck-floating-spark" size={23} strokeWidth={1.5}/>
    <span className="deck-dot"/>
  </div>;
}

export function EmptyAlbum() {
  return <div className="empty-album" aria-hidden="true"><span className="album-back"/><span className="album-front"><Leaf size={38} strokeWidth={1.4}/><i/><i/></span><Sparkles size={22}/></div>;
}
