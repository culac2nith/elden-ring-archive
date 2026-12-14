import {createContext,useContext,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import type {AtlasLayers} from '../useAtlasLayers';
import {MapPin, MapPinPlus, Pencil, Star, X} from 'lucide-react';
import {layers} from '../journalMapModel';
import {parseStars,starId,starStorage,type PersonalPin,type Position,type StarRecord} from '../starModel';
import type {WorldPin} from '../worldAtlasModel';
import {clickedBackdrop,useModalDialog} from './useModalDialog';
import '../styles/stars.css';

function read(){
  try{return {records:parseStars(localStorage.getItem(starStorage)),failed:false};}
  catch{return {records:[] as StarRecord[],failed:true};}
}
type Draft=Position & {id?:string;name?:string;note?:string;onCreate?:(id:string)=>void};
function useStoredStars(){
  const [state,setState]=useState(read);
  const current=useRef(state);
  const [draft,edit]=useState<Draft|null>(null);
  useEffect(()=>{
    function sync(e:StorageEvent){
      if(e.key!==null&&e.key!==starStorage||current.current.failed)return;
      const next=read();current.current=next;setState(next);
    }
    window.addEventListener('storage',sync);
    return ()=>window.removeEventListener('storage',sync);
  },[]);
  const byId=useMemo(()=>new Map(state.records.map(r=>[r.id,r])),[state.records]);
  function write(id:string,value?:StarRecord){
    const previous=current.current.failed?current.current:read();
    if(previous.failed&&!current.current.failed)previous.records=current.current.records;
    const records=previous.records.filter(r=>r.id!==id);
    if(value)records.unshift(value);
    let failed=previous.failed;
    if(!failed)try{localStorage.setItem(starStorage,JSON.stringify(records));}catch{failed=true;}
    current.current={records,failed};setState(current.current);
  }
  function toggle(id:string,preferred?:string){
    const point=byId.get(id)?.point;
    if(point){edit({...point,id});return;}
    write(id,byId.has(id)?undefined:{id,preferred});
  }
  return {...state,byId,toggle,draft,edit,write};
}

const StarContext=createContext<ReturnType<typeof useStoredStars>|null>(null);
export function useStars(){return useContext(StarContext)!;}
export function StarProvider({children}:{children:ReactNode}){
  const store=useStoredStars();
  return <StarContext.Provider value={store}>
    {children}
    {store.failed&&<p className="star-storage-warning" role="alert">浏览器无法读写星标，本次改动仅在当前页面有效。</p>}
    {store.draft&&<MarkEditor draft={store.draft}/>}
  </StarContext.Provider>;
}

export function StarButton({id,name,preferred,label=false}:{id:string;name:string;preferred?:string;label?:boolean}){
  const {byId,toggle}=useStars();
  const active=byId.has(id),personal=!!byId.get(id)?.point;
  const text=personal?'编辑标记':active?'取消星标':'加入星标';
  const title=text+'「'+name+'」';
  return <button className={'star-action'+(label?' labeled':'')} type="button" aria-label={title} title={title}
    aria-pressed={personal?undefined:active} onClick={()=>toggle(id,preferred)}>
    {personal?<Pencil size={16}/>:<Star size={17} fill={active?'currentColor':'none'} aria-hidden="true"/>}
    {label&&<span>{personal?text:active?'已星标':'星标'}</span>}
  </button>;
}
export function PinStar({pin}:{pin:WorldPin}){
  const {byId}=useStars();
  return <>{pin.starred&&!byId.has(starId(pin))&&<small>整套成就已星标</small>}
    <StarButton id={starId(pin)} preferred={pin.key} name={pin.name} label/></>;
}

export function MapStarTools({settings,count,activate}:{settings:AtlasLayers;count:number;activate?:()=>void}){
  const {onlyStars,setOnlyStars,placing,setPlacing}=settings;
  return <div className="map-star-tools">
    <button type="button" aria-label="我的标记" title={(onlyStars?'返回分类图层':'只显示星标和自定义标记')+' · 当前地图 '+count+' 处'}
      aria-pressed={onlyStars} onClick={()=>{
        setPlacing(false);setOnlyStars(!onlyStars);
        if(!onlyStars){settings.setRegionalOpen(false);settings.setWorldOpen(false);activate?.();}
      }}><Star size={15} fill={onlyStars?'currentColor':'none'}/>我的标记 <small>{count}</small>{onlyStars&&<X size={13}/>}</button>
    <button type="button" aria-pressed={placing} onClick={()=>setPlacing(!placing)}>
      <MapPinPlus size={15}/>{placing?'取消放置':'添加标记'}</button>
  </div>;
}
export function MarkHint({placing,empty}:{placing:boolean;empty:boolean}){
  if(!placing&&!empty)return null;
  return <p role="status" className="map-no-pins mark-hint">{placing?'在地图上点选位置，拖动可平移':'当前地图没有星标，可添加标记或切换地图。'}</p>;
}

function MarkEditor({draft}:{draft:Draft}){
  const {edit,write}=useStars();
  const ref=useModalDialog(true);
  const [name,setName]=useState(draft.name??''),[note,setNote]=useState(draft.note??'');
  const [confirm,setConfirm]=useState(false);
  const close=()=>edit(null);
  return <dialog ref={ref} className="mark-editor" aria-label={draft.id?'编辑标记':'添加标记'}
    onCancel={close} onClick={e=>{if(clickedBackdrop(e))close();}}>
    <form onSubmit={e=>{
      e.preventDefault();
      if(confirm||!name.trim())return;
      const id=draft.id??'custom:'+crypto.getRandomValues(new Uint32Array(4)).join('-');
      const point:PersonalPin={layer:draft.layer,x:draft.x,y:draft.y,name:name.trim(),note:note.trim()};
      write(id,{id,point});draft.onCreate?.(id);close();
    }}>
      <header><h2>{draft.id?'编辑标记':'添加标记'}</h2>
        <button type="button" aria-label="关闭标记编辑" onClick={close}><X size={18}/></button></header>
      <p><MapPin size={15}/>{layers[draft.layer]} · {draft.x.toFixed(2)} / {draft.y.toFixed(2)}</p>
      <label>名称<input autoFocus required maxLength={48} value={name} onChange={e=>setName(e.target.value)} placeholder="例如，下次从这里出发"/></label>
      <label>备注<textarea rows={3} maxLength={360} value={note} onChange={e=>setNote(e.target.value)} placeholder="记录路线或待办事项（选填）"/></label>
      {confirm&&<p role="alert">删除后，舆图和「我的星标」中都会移除这条标记。</p>}
      <footer>{draft.id&&<button type="button" className="remove-pin" onClick={()=>{
        if(!confirm){setConfirm(true);return;}
        write(draft.id!);close();
      }}>{confirm?'确认删除':'删除标记'}</button>}
        <button type="button" onClick={()=>confirm?setConfirm(false):close()}>取消</button>
        {!confirm&&<button className="save-pin" disabled={!name.trim()} type="submit">保存标记</button>}</footer>
    </form>
  </dialog>;
}
