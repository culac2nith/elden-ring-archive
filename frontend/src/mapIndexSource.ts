import type {MapIndex} from './journalMapModel';
import {siteAsset} from './runtime';

let cache:Promise<MapIndex>|undefined;
export function loadMap(){
  return cache??=fetch(siteAsset('assets/journal-map/index.json')).then(async r=>{
    if(!r.ok)throw new Error();const db:MapIndex=await r.json();
    if(db.version!==1||!db.points||!db.regions)throw new Error();return db;
  }).catch(e=>{cache=undefined;throw e;});
}
