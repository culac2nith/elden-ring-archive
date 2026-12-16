import {useMemo,useState,type ReactNode} from 'react';
import {ArrowUpRight,Compass,MapPin,Search,Star,X} from 'lucide-react';
import type {SaveAnalysisPayload} from '@shared/contract';
import type {Edition,JournalCatalog} from '@shared/journal';
import {createJournalModel,done,markStorage,readMarks,kindNames,searchText,stateLabels} from '../journalModel';
import {CompletionMark} from './CompletionMark';
import {layers} from '../journalMapModel';
import type {AtlasJump,JournalJump,StarRow} from '../starModel';
import {useAtlasGuides} from '../useAtlasLayers';
import {siteAsset} from '../runtime';
import {ArchiveCover} from './ArchiveCover';
import {CatalogGlyph} from './CatalogGlyph';
import {StarButton} from './Stars';

const sections=['全部','全收集','全成就','舆图标记'] as const;
function belongs(row:StarRow,section:typeof sections[number]){
  return section==='全部'||(section==='全收集'?!!row.item:section==='全成就'?!!(row.trophy||row.related):row.locations.length>0);
}

export function StarsView({payload,catalog,saveControls,onMap,onJournal,catalogError,reloadCatalog}:{
  payload:SaveAnalysisPayload;catalog:JournalCatalog|null;saveControls:ReactNode;
  onMap:(jump:AtlasJump)=>void;onJournal:(jump:JournalJump,part:Edition)=>void;
  catalogError:string;reloadCatalog:()=>void;
}){
  const [tab,setTab]=useState<typeof sections[number]>('全部');
  const [query,search]=useState('');
  const {stars:{rows,points},data,failed,retry}=useAtlasGuides(catalog,payload);
  const model=useMemo(()=>catalog&&createJournalModel(catalog,payload,readMarks(markStorage(payload))),[catalog,payload]);
  const results=rows.filter(row=>belongs(row,tab)&&searchText([row.title,row.item?.enName,row.trophy?.name,
    row.trophy?.enName,row.related?.name,row.record.point?.note,row.item&&kindNames[row.item.kind],
    ...row.locations.map(p=>[p.area,p.place,p.name,p.category,layers[p.layer]].join(' '))].join(' '),query));
  const empty=!rows.length;
  return <section className="view-panel stars-view" aria-label="我的星标">
    <ArchiveCover kind="stars" title="我的星标" english="Favorites" description="集中查看收藏的物品、成就和舆图标记。" actions={saveControls}/>
    <div className="jr-wrapper">
      <div className="stars-shelf">
        <header className="stars-tools">
          <div className="stars-tabs" role="group" aria-label="星标分类">
            {sections.map(key=><button type="button" key={key} aria-pressed={tab===key} onClick={()=>setTab(key)}>
              {key}<small>{rows.filter(r=>belongs(r,key)).length}</small>
            </button>)}
          </div>
          <button type="button" className="stars-map-all" onClick={()=>onMap({})}>
            <Compass size={16}/>{points.length?'在舆图查看全部':'打开我的标记'}
          </button>
        </header>
        {(failed||catalogError)&&<p className="jr-warning">部分星标资料暂时无法加载。<button className="jr-link" onClick={()=>{
          if(failed)retry();if(catalogError)reloadCatalog();
        }}>重试</button></p>}
        {!empty&&<div className="stars-find">
          <div className="jr-search"><Search size={17}/><input type="search" value={query} aria-label="检索星标"
            placeholder="搜索名称、地点或备注" onChange={e=>search(e.target.value)}/>
            {query&&<button type="button" aria-label="清空星标检索" onClick={()=>search('')}><X size={16}/></button>}
          </div>
          <span role="status">{results.length} 项 · 最近添加优先</span>
        </div>}
        {empty?<div className="stars-empty">
          <Star size={32} strokeWidth={1.35}/><h2>还没有星标</h2>
          <p>点清单或舆图详情里的星形按钮，也可以在地图上添加自己的标记。</p>
          <button className="jr-action" onClick={()=>onJournal({mode:'collection',id:''},'base')}>浏览全收集 <ArrowUpRight size={15}/></button>
        </div>:!results.length?<div className="stars-empty">
          <h2>没有匹配的星标</h2>
          <button type="button" className="jr-link" onClick={()=>{search('');setTab('全部');}}>查看全部星标</button>
        </div>:<div className="star-list">{results.map(({record:r,title,item,trophy,related,locations})=>{
          const pin=locations[0],achievement=trophy??related;
          const type=item?kindNames[item.kind]:trophy?'成就':r.point?'自定义标记':pin?.category;
          const status=!model?null:trophy?model.achStates.get(trophy.id):item?model.entry(item):undefined;
          const part=pin?.layer==='dlc'?'dlc':'base';
          return <article key={r.id} className="star-row">
            {trophy?<img src={siteAsset('assets/achievements/'+trophy.id+'.webp')} alt="" width="48" height="48"/>:
              <span className="star-glyph"><CatalogGlyph kind={item?.kind??'location'} size={22}/></span>}
            <div className="star-name"><h2>{title}</h2>
              <p>{[type,pin?.area,pin?.reference?'参考位置':null,locations.length>1?locations.length+' 处':null,
                status&&status!=='static'&&!done(status)?stateLabels[status]:null].filter(Boolean).join(' · ')}
                {status&&done(status)&&<> <CompletionMark label={stateLabels[status]}/></>}</p>
              {r.point?.note&&<p className="mark-note">{r.point.note}</p>}
            </div>
            <div className="star-links">
              {item&&<button type="button" onClick={()=>onJournal({mode:'collection',id:item.id},item.material?.routes.some(r=>r.part===part)?part:item.part)}>
                全收集<ArrowUpRight size={13}/></button>}
              {achievement&&<button type="button" title={achievement.name}
                onClick={()=>onJournal({mode:'achievements',id:achievement.id},'base')}>全成就<ArrowUpRight size={13}/></button>}
              {pin?<button className="star-locate" type="button" onClick={()=>onMap({pin})}><MapPin size={15}/>定位舆图</button>:
                <small>{data?'暂无坐标':failed?'地图未载入':'正在定位…'}</small>}
            </div>
            <StarButton id={r.id} name={title}/>
          </article>;
        })}</div>}
        <footer>星标和备注保存在当前浏览器，所有角色共用。取消星标不会改变游戏进度。</footer>
      </div>
    </div>
  </section>;
}
