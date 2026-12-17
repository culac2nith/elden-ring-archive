import {Fragment,useEffect,useId,useLayoutEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {Amphora,Anvil,ArrowLeftRight,Axe,Backpack,BookOpen,Box,Castle,ChevronDown,ChevronUp,Church,Coins,Compass,Crosshair,
  Crown,Diamond,Droplet,Feather,Flame,Flower2,Footprints,Frame,Gem,Ghost,Hand,Hammer,Heart,
  Hourglass,KeyRound,Landmark,Layers3,Map as MapIcon,Mountain,Moon,Pickaxe,ScrollText,Search,Shield,Shirt,
  Skull,Sparkles,Sprout,Star,Store,Sword,Swords,Tent,TreePine,UserRound,WandSparkles,Wind,X,type LucideIcon} from 'lucide-react';
import {AtlasPointList,revealInList} from './AtlasPointList';
import {searchWorld,type WorldPin} from '../worldAtlasModel';
import {categoryGroups} from '../atlasCategories';
import type {AtlasLayers} from '../useAtlasLayers';
import {GraceIcon} from './GraceIcon';
import {buildingIcon} from './BuildingPins';
import {clickedBackdrop,useModalDialog} from './useModalDialog';
import '../styles/atlasLayers.css';

const artwork:Record<string,string>={
  '教堂':'church','魔法师塔':'rise','废墟':'ruins','破屋':'shack','要塞':'fort','监视塔':'tower',
  '村落':'village','神授塔':'divine-tower','城堡':'stormveil','升降机':'grand-lift','其他建筑':'royal-capital',
};
const glyphs:Record<string,LucideIcon>={
  '我的标记':Star,'收集地点':Compass,'成就条件':Star,'洞窟':Mountain,'地牢':Castle,'墓地':Landmark,'坑道':Pickaxe,'封印监牢':Box,'监牢':Box,'商人':Store,
  'NPC':UserRound,'NPC 入侵':Skull,'敌对人物':Skull,'召唤记号':Feather,'支线参考':Compass,
  '地图碎片':MapIcon,'漫步灵庙':Landmark,'传送门':ArrowLeftRight,'小黄金树':TreePine,'灵魂气流':Wind,
  '封印石堆':Mountain,'召唤阵':Hourglass,'米凯拉的十字记号':Star,'追忆复制石棺':Box,'无名灵庙':Church,'锻造遗迹':Anvil,
  '黄金种子':Sprout,'圣杯露滴':Droplet,'泪滴幼体':Droplet,'星星泪滴':Droplet,'灵药圣杯瓶':Droplet,
  '追忆':Flame,'大卢恩':Crown,'铃珠':Coins,'龙心脏':Heart,'记忆石':Gem,'书籍':BookOpen,
  '臂甲':Hand,'腿甲':Footprints,'头盔':Crown,'铠甲':Shirt,'盾牌':Shield,'夜间首领':Moon,
  '区域首领':Swords,'主线与追忆':Crown,'幽影之地首领':Swords,'制作笔记':BookOpen,'绘画':Frame,
  '露滴结晶':Droplet,'战灰':Flame,'遗失的战灰':Flame,'魔法':Sparkles,'祷告':Star,'卷轴':ScrollText,'祷告书':BookOpen,
  '灵灰':Flame,'符节':Diamond,'卢恩弯弧':Moon,'火把':Flame,'任务道具':Backpack,'石剑钥匙':KeyRound,
  '手杖':WandSparkles,'圣印记':Sparkles,'死根':Sprout,'砥石刀':Sword,'调香瓶':Droplet,'调香瓶武器':Droplet,
  '拳头':Hand,'格斗术':Hand,'钩爪':Hand,'野兽爪':Hand,'双头剑':Swords,'反手剑':Swords,
};
function symbol(name:string):LucideIcon{
  if(glyphs[name])return glyphs[name];
  if(name.includes('铃兰'))return Flower2;
  if(name.includes('锻造石')||name.includes('碎片'))return Gem;
  if(name.includes('骨灰'))return Ghost;
  if(name.includes('护符'))return Diamond;
  if(name.includes('钥匙'))return KeyRound;
  if(name.includes('壶'))return Amphora;
  if(name.includes('弓')||name.includes('弩'))return Crosshair;
  if(name.includes('斧'))return Axe;
  if(name.includes('槌'))return Hammer;
  if(categoryGroups.武器.includes(name))return Sword;
  return Tent;
}
export function LayerIcon({name,size=17}:{name:string;size?:number}){
  if(name==='赐福')return <GraceIcon unlocked size={size+3}/>;
  if(artwork[name])return <img draggable={false} alt="" src={buildingIcon(artwork[name])}/>;
  const Icon=symbol(name);
  return <Icon size={size} strokeWidth={1.7} aria-hidden="true"/>;
}
export function LayerSwitch({open,onClick}:{open:boolean;onClick:()=>void}){
  return <button type="button" aria-label="分类图层" className="atlas-filter-switch" aria-expanded={open} onClick={onClick}>
    <Layers3 size={16}/><span>分类图层</span></button>;
}

function PanelShell({children,close,world}:{children:ReactNode;close:()=>void;world:boolean}){
  const [media]=useState(()=>window.matchMedia(world?'(max-width:1070px)':'(max-width:980px)'));
  const [compact,setCompact]=useState(media.matches);
  useEffect(()=>{
    const update=()=>setCompact(media.matches);
    media.addEventListener('change',update);return ()=>media.removeEventListener('change',update);
  },[media]);
  const ref=useModalDialog(compact);
  if(compact)return <dialog aria-label="分类图层" ref={ref} className="atlas-filters filter-dialog"
    onCancel={e=>{e.preventDefault();close();}} onClick={e=>{if(clickedBackdrop(e))close();}}>{children}</dialog>;
  return <aside aria-label="分类图层" className="atlas-filters" onKeyDown={e=>{if(e.key==='Escape')close();}}>{children}</aside>;
}

const order=new Intl.Collator('zh-CN',{numeric:true});
interface PointsProps {
  pins:WorldPin[];
  onLocate:(pin:WorldPin)=>void;
  selectedKey?:string;
}

function CategoryPoints({id,category,collapse,pins,selectedKey,onLocate}:PointsProps&{
  id:string;category:string;collapse:()=>void;
}){
  const [item,setItem]=useState('');
  const [query,search]=useState('');
  const body=useRef<HTMLDivElement>(null);
  const names=useMemo(()=>{
    if(pins.length<12)return [];
    const entries=[...new Set(pins.map(p=>p.name))];
    if(entries.length===1||entries.length>pins.length/2)return [];
    return entries.sort(order.compare);
  },[pins]);
  const currentItem=names.includes(item)?item:'';
  const results=useMemo(()=>{
    const candidates=currentItem?pins.filter(p=>p.name===currentItem):pins;
    if(query.trim())return searchWorld(candidates,query);
    return [...candidates].sort((a,b)=>order.compare(a.name,b.name)||order.compare(a.area,b.area)||
      order.compare(a.place,b.place)||order.compare(a.site??'',b.site??''));
  },[currentItem,query,pins]);
  useLayoutEffect(()=>{
    const row=body.current?.querySelector<HTMLElement>('.location-entry');
    const viewport=body.current?.closest<HTMLElement>('.filters-scroll');
    if(row&&viewport)revealInList(row,viewport);
  },[currentItem,query]);
  return <div className="category-points" id={id} ref={body}>
    <div className="locations-header">
      <strong>{category}</strong><small>{results.length} 处</small>
      <button type="button" onClick={collapse} aria-label={'收起'+category+'点位'}>收起<ChevronUp size={14}/></button>
    </div>
    {names.length>0&&<select className="locations-variants" aria-label="按名称筛选点位"
      value={currentItem} onChange={e=>setItem(e.target.value)}>
      <option value="">全部名称（{names.length} 种）</option>
      {names.map(name=><option key={name}>{name}</option>)}
    </select>}
    {pins.length>8&&<input type="search" className="locations-variants" aria-label="筛选本类点位"
      placeholder={'在「'+category+'」中搜名称或地点'} value={query} onChange={e=>search(e.target.value)}/>}
    {results.length?<AtlasPointList key={currentItem+'|'+query} pins={results} selectedKey={selectedKey} onLocate={onLocate}/>:
      <p role="status">本类没有匹配的点位。</p>}
  </div>;
}

export function LayerPanel({pins,onLocate,selectedKey,settings,world=false,hasSave,close}:{
  settings:AtlasLayers;world?:boolean;hasSave:boolean;close:()=>void;
}&PointsProps){
  const {groups,setGroups,enabled,change}=settings;
  const [query,search]=useState('');
  const [section,setSection]=useState('');
  const [category,setCategory]=useState('');
  const list=useRef<HTMLDivElement>(null);
  const controls=useId();
  const directory=useMemo(()=>{
    const groups=new Map<string,WorldPin[]>();
    for(const pin of pins){
      const group=groups.get(pin.category);
      if(group)group.push(pin);
      else groups.set(pin.category,[pin]);
    }
    return groups;
  },[pins]);
  const filter=query.normalize('NFKC').trim().toLowerCase().replace(/\s/g,'');
  const selected=pins.filter(p=>enabled.has(p.category)).length;
  const choices=Object.keys(categoryGroups).filter(name=>categoryGroups[name].some(k=>directory.has(k)));
  const current=choices.includes(section)?section:'';
  const sections=(current?[current]:choices).map(name=>({
    name,keys:categoryGroups[name].filter(k=>directory.has(k)&&(!filter||
      (name+k).normalize('NFKC').toLowerCase().replace(/\s/g,'').includes(filter))),
  })).filter(s=>s.keys.length);
  const matches=useMemo(()=>filter&&!category?searchWorld(pins,filter):[],[filter,category,pins]);
  function locate(p:WorldPin){
    const compact=!!list.current?.closest('dialog');
    onLocate(p);
    if(compact)close();
  }
  function collapse(){
    const trigger=list.current?.querySelector<HTMLButtonElement>('[data-locations][aria-expanded=true]');
    setCategory('');
    trigger?.focus({preventScroll:true});
    if(trigger&&list.current)revealInList(trigger,list.current);
  }
  function jump(name:string){
    setSection(name);search('');setCategory('');
    if(name&&!groups.includes(name))setGroups([...groups,name]);
    list.current?.scrollTo(0,0);
  }
  return <PanelShell world={world} close={close}>
    <header className="filters-head">
      <h3>分类图层</h3>
      <button type="button" onClick={()=>change([...enabled],false)}>清空</button>
      <button type="button" onClick={()=>{jump('');settings.reset();}}>恢复默认</button>
      <button type="button" aria-label="关闭分类图层" onClick={close}><X size={17}/></button>
    </header>
    <div className="filters-query">
      <Search size={15}/><input type="search" placeholder="搜分类或名称" aria-label="查找分类"
        value={query} onChange={e=>{search(e.target.value);setSection('');setCategory('');list.current?.scrollTo(0,0);}}/>
      <select value={current} aria-label="选择大类" onChange={e=>jump(e.target.value)}>
        <option value="">全部分类</option>
        {choices.map(name=><option key={name}>{name}</option>)}
      </select>
    </div>
    <p className="locations-hint">点名称展开，点左侧图标开关图层</p>
    <div className="filters-scroll" ref={list}>
      {sections.map(({name,keys})=>{
        const expanded=!!filter||groups.includes(name);
        const activeIndex=keys.indexOf(category);
        const checked=keys.filter(k=>enabled.has(k)).length;
        const all=checked===keys.length;
        return <section key={name} className="filters-section">
          <div className="filters-section-head">
            <button type="button" aria-expanded={expanded} aria-disabled={!!filter} onClick={()=>{
              if(filter)return;
              if(expanded&&activeIndex>=0)setCategory('');
              setGroups(expanded?groups.filter(g=>g!==name):[...groups,name]);
            }}>
              <ChevronDown size={15}/>{name}<small>({keys.length})</small>
            </button>
            <button type="button" className="filters-all" aria-label={(all?'取消全选':'全选')+name}
              onClick={()=>change(keys,!all)}>{all?'取消全选':'全选'}</button>
          </div>
          {expanded&&<div className="filter-pairs">{keys.map((k,index)=>{
            const open=k===category;
            // Insert the full-width list after the pair containing the chosen category.
            const afterPair=activeIndex>=0&&index===Math.min(activeIndex+(activeIndex%2===0?1:0),keys.length-1);
            return <Fragment key={k}>
              <div className="filter-cell">
                <button type="button" title={k+' · '+directory.get(k)!.length+' 处'} className="filter-art"
                  aria-label={k+'图层'} aria-pressed={enabled.has(k)} onClick={()=>change([k],!enabled.has(k))}>
                  <LayerIcon name={k}/>
                </button>
                <button type="button" className="locations-button" data-locations={k} aria-expanded={open}
                  aria-controls={open?controls:undefined} aria-label={'查看'+k+'点位名称'} onClick={()=>setCategory(open?'':k)}>
                  <span>{k}</span><small>{directory.get(k)!.length}</small><ChevronDown size={13}/>
                </button>
              </div>
              {afterPair&&<CategoryPoints key={category} id={controls} category={category} pins={directory.get(category)!}
                selectedKey={selectedKey} onLocate={locate} collapse={collapse}/>}
            </Fragment>;
          })}</div>}
        </section>;
      })}
      {!!matches.length&&<>
        <h4 className="locations-count">匹配点位 · {matches.length} 处</h4>
        <AtlasPointList key={filter} pins={matches} selectedKey={selectedKey} onLocate={locate}
          caption={p=>p.category!==p.name?p.category:''}/>
      </>}
      {!sections.length&&!matches.length&&<p role="status">当前地图没有匹配的点位。</p>}
    </div>
    <footer className="filters-foot">

      <label><input type="checkbox" checked={settings.references} onChange={e=>settings.setReferences(e.target.checked)}/>含参考点</label>
      {hasSave&&<label><input type="checkbox" checked={settings.hideKnown} onChange={e=>settings.setHideKnown(e.target.checked)}/>隐藏已收集</label>}
      <output aria-live="polite">{selected} 处</output>
      <button type="button" className="apply-filters" onClick={close}><MapIcon size={16}/>查看地图</button>
    </footer>
  </PanelShell>;
}
