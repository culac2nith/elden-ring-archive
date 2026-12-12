import {useState} from 'react';
import {RefreshCw,Upload} from 'lucide-react';
import type {SteamProgress} from '@shared/contract';
import {hosted} from '../runtime';

export interface SourceActions {
  steamAvailable:boolean;
  onSteamMode:(enabled:boolean)=>void;
  onRefresh:()=>void;
  onSteamFile:(file:File)=>void;
}

export function AchievementSource({steam,steamAvailable,onSteamMode,onRefresh,onSteamFile,loading}:
  SourceActions & {steam?:SteamProgress;loading:boolean}) {
  const [importing,setImporting]=useState(false);
  return <div className="jr-achievement-source">
    <div className="jr-source-row">
      {steamAvailable?<div className="jr-source-switch" role="group" aria-label="成就统计来源">
        <button type="button" aria-pressed={!!steam} onClick={()=>onSteamMode(true)}>Steam 账号</button>
        <button type="button" aria-pressed={!steam} onClick={()=>onSteamMode(false)}>当前角色</button>
      </div>:<span>{hosted?'按角色存档核对':'未找到匹配的 Steam 记录，按角色存档核对'}</span>}
      {hosted?<button className="jr-link" type="button" aria-expanded={importing}
        onClick={()=>setImporting(!importing)}><Upload size={14}/>导入 Steam 成就</button>:
        <button className="jr-link" type="button" disabled={loading} onClick={onRefresh}>
          <RefreshCw size={14}/>{loading?'正在刷新…':'刷新记录'}</button>}
    </div>
    {hosted&&importing&&<div className="jr-steam-import">
      <p>在 Steam 安装目录的 <code>appcache/stats</code> 中选择同一账号的 <code>UserGameStats_数字_1245620.bin</code>。文件只在浏览器内读取。</p>
      <input type="file" aria-label="选择 Steam 成就记录" accept=".bin" disabled={loading} onChange={event=>{
        const file=event.currentTarget.files?.[0];
        event.currentTarget.value='';
        if(file){onSteamFile(file);setImporting(false);}
      }}/>
    </div>}
    {steam&&<p className="jr-caption">Steam 记录更新于 <time dateTime={steam.modifiedAt}>{new Date(steam.modifiedAt).toLocaleString('zh-CN',{dateStyle:'short',timeStyle:'short',hour12:false})}</time>。物品和支线仍按当前角色核对。</p>}
  </div>;
}
