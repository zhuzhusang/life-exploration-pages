import {stickerDesigns} from './adventure-stickers';
import './adventure-stickers.css';

export default function AdventureSticker({item}) {
  const design=stickerDesigns.find(design=>design.shape===item.shape);
  return <span className={'adventure-sticker-face sticker-'+item.shape} aria-hidden="true">
    <img className="sticker-art" src={import.meta.env.BASE_URL+'sky/stickers/'+design.asset} alt="" draggable="false" style={{left:(-14/design.width*100)+'%',top:(-10/design.height*100)+'%',width:(design.artWidth/design.width*100)+'%',height:(design.artHeight/design.height*100)+'%'}}/>
  </span>;
}
