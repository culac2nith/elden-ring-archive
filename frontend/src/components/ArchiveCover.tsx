import {useRef, type ReactNode} from 'react';
import {ShieldCheck, Upload, UserRound} from 'lucide-react';
import type {SaveAnalysisPayload} from '@shared/contract';
import {journeyLabel} from '../../../shared/endings';
import {hosted} from '../runtime';

interface CoverProps {
  kind:'collection'|'achievements'|'atlas'|'stars'|'overview';
  title:ReactNode; english:string; description:ReactNode; actions:ReactNode;
}
export function ArchiveCover({title,english,description,actions,kind}:CoverProps){
  return <header className={'archive-cover cover-'+kind}>
    <div className="cover-inner">
      <div className="cover-copy"><div className="cover-heading"><h1>{title}</h1><span lang="en">{english}</span></div>
        <p className="cover-description">{description}</p>
        <div className="cover-actions">{actions}</div>
      </div>
    </div>
  </header>;
}

interface SaveActionsProps {
  payload:SaveAnalysisPayload; loading:boolean;
  onSlot:(index:number)=>void; onUpload:(file:File)=>void;
}
export function CoverSaveActions({payload,loading,onSlot,onUpload}:SaveActionsProps) {
  const input=useRef<HTMLInputElement>(null);
  const slots=payload.slots.filter(c=>c.active);
  return <>
    <div className="jr-save">
      {slots.length>0&&<label><UserRound size={15} aria-hidden="true"/>
        <select aria-label="当前角色" value={payload.selectedSlotIndex} disabled={loading} onChange={e=>onSlot(Number(e.target.value))}>
          {slots.map(c=><option value={c.slotIndex} key={c.slotIndex}>{c.name} · Lv.{c.level} · 槽位 {c.slotIndex+1} · {journeyLabel(c.ngPlus)}</option>)}
        </select>
      </label>}
      <button type="button" className="import-primary" disabled={loading} onClick={()=>input.current?.click()}><Upload size={14} aria-hidden="true"/>{loading?'读取中…':'导入存档'}</button>
      <input aria-label="导入无缝联机或本体存档" hidden ref={input} type="file" accept=".co2,.sl2,.bak" onChange={e=>{
        const file=e.currentTarget.files?.[0];
        if(file)onUpload(file);
        e.currentTarget.value='';
      }}/>
    </div>
    {!payload.currentCharacter&&<span className="cover-privacy"><ShieldCheck size={14} aria-hidden="true"/>{hosted?'存档仅在浏览器内读取':'只读导入游戏存档'}</span>}
  </>;
}
