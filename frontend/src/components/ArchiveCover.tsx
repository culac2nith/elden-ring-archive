import {createContext, useContext, type ReactNode} from 'react';
import type {ThemeAtmosphere} from '@shared/contract';
import {siteAsset} from '../runtime';
import engraving from '../art/erdtree.svg';

export const ArchiveTheme=createContext<ThemeAtmosphere>('snowfield');

/** Original binding stamp, based on the flame and arcs of a site of grace. */
export function ArchiveStamp(){
  return <svg viewBox="0 0 44 44" fill="none" aria-hidden="true" focusable="false">
    <g stroke="currentColor" strokeWidth="1"><circle cx="22" cy="22" r="18.1" opacity=".7"/><path d="M22 1v5m0 32v5M1 22h5m32 0h5M8 9l3 3m22 21 3 3M8 35l3-3M33 11l3-3" opacity=".75"/>
      <path d="M13 31c4-1 6.8-4.3 7.1-8.1.4-5.6 5.8-9 6-15.6 4.1 7.3.7 12.8-2.1 16.1 2.2-.5 4.5-2.5 6.2-5.9.9 6-3.1 12.1-9.2 14.2" fill="currentColor" strokeWidth=".4"/>
      <path d="M11.4 32.4q10.6 5 21.2-.6M12.8 30.4q3-4.2 3-6.5c0-4.5 2.2-7.5 5.7-11.7M21.6 38v-3"/>
    </g>
  </svg>;
}
interface CoverProps {title:string;english:string;description?:string;children?:ReactNode;actions?:ReactNode;kind?:'collection'|'achievements'|'overview'}
export function ArchiveCover({title,english,description,children,actions,kind='collection'}:CoverProps){
  const theme=useContext(ArchiveTheme);
  return <header className={'archive-cover cover-'+kind}>
    <img className="cover-landscape" src={siteAsset('assets/backgrounds/'+(theme==='eternal'?'bg-eternal-city.jpg':'bg-snow-bridge.jpg'))} alt="" decoding="async" fetchPriority="high"/>
    <div className="cover-shade" aria-hidden="true"/>
    <div className="cover-inner">
      <div className="cover-copy"><div className="cover-heading"><h1>{title}</h1><span lang="en">{english}</span></div>
        {description&&<p>{description}</p>}{children}
        {actions&&<div className="cover-actions">{actions}</div>}
      </div>
      <div className="cover-plate" aria-hidden="true"><img src={engraving} alt=""/></div>
    </div>
  </header>;
}
