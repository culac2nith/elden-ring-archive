import {useEffect,useMemo,useState} from 'react';
import type {JournalCatalog,JournalProgress} from '@shared/journal';
import {categoryNames,quickGroups} from './atlasCategories';
import {loadMap} from './mapIndexSource';
import type {MapIndex} from './journalMapModel';
import type {Kind,WorldPin} from './worldAtlasModel';

const storage='elden_archive_atlas_categories_v1';
const defaultLayers=[...quickGroups.grace,...quickGroups.boss,...quickGroups.building];
const initial=()=>{
  const selected=new Set(defaultLayers);
  try{
    const value=JSON.parse(localStorage.getItem(storage)??'null');
    if(Array.isArray(value))return new Set(categoryNames.filter(k=>value.includes(k)));
    if(localStorage.getItem('elden_archive_atlas_buildings')==='off')for(const k of quickGroups.building)selected.delete(k);
    if(localStorage.getItem('elden_archive_atlas_npcs')==='on')for(const k of quickGroups.npc)selected.add(k);
  }catch{/* Storage is optional. */}
  return selected;
};

export function useAtlasLayers(){
  const [enabled,setEnabled]=useState(initial);
  const [references,setReferences]=useState(false);
  const [hideKnown,setHideKnown]=useState(false);
  const [hideDefeated,setHideDefeated]=useState(false);
  const [regionalOpen,setRegionalOpen]=useState(false);
  const [worldOpen,setWorldOpen]=useState(()=>window.innerWidth>=1390);
  const [groups,setGroups]=useState(['基础']);
  const active=(kind:Kind)=>quickGroups[kind].some(t=>enabled.has(t));
  useEffect(()=>{
    try{
      localStorage.setItem(storage,JSON.stringify([...enabled]));
      for(const kind of ['npc','building'] as const){
        localStorage.setItem('elden_archive_atlas_'+(kind==='npc'?'npcs':'buildings'),quickGroups[kind].some(t=>enabled.has(t))?'on':'off');
      }
    }catch{/* Continue with the in-memory selection. */}
  },[enabled]);
  function change(keys:string[],value:boolean){
    setEnabled(old=>{
      const next=new Set(old);
      for(const k of keys)if(value)next.add(k);else next.delete(k);
      return next;
    });
  }
  function reset(){
    setEnabled(new Set(defaultLayers));setReferences(false);setHideKnown(false);setHideDefeated(false);setGroups(['基础']);
  }
  function reveal(p:WorldPin){
    change([p.category],true);
    if(p.kind==='guide'&&p.reference)setReferences(true);
    if(p.status)setHideKnown(false);
    if(p.boss?.defeated||p.kind==='boss'&&p.confirmed)setHideDefeated(false);
  }
  function available(p:WorldPin){
    return !(p.kind==='guide'&&p.reference&&!references)&&!(hideKnown&&p.status)&&
      !(hideDefeated&&p.kind==='boss'&&p.confirmed);
  }
  return {enabled,active,change,reset,reveal,available,groups,setGroups,references,setReferences,
    hideKnown,setHideKnown,hideDefeated,setHideDefeated,regionalOpen,setRegionalOpen,worldOpen,setWorldOpen};
}
export type AtlasLayers=ReturnType<typeof useAtlasLayers>;

type GuideSource={db:MapIndex;guide:typeof import('./atlasGuide')};
export function useAtlasGuides(catalog:JournalCatalog|null,journal:JournalProgress,hasSave:boolean){
  const [data,setData]=useState<GuideSource|null>(null);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    if(failed)return;
    let active=true;
    Promise.all([loadMap(),import('./atlasGuide')]).then(([db,guide])=>{
      if(active)setData({db,guide});
    },()=>{if(active)setFailed(true);});
    return ()=>{active=false;};
  },[failed]);
  const pins=useMemo(()=>data&&catalog?data.guide.guidePins(data.db,catalog,journal,hasSave):[],[data,catalog,journal,hasSave]);
  return {data,pins,failed,retry:()=>setFailed(false)};
}
