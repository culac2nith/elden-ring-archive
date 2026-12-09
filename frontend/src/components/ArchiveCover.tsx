import type {ReactNode} from 'react';

interface CoverProps {title:string;english:string;description?:string;children?:ReactNode;actions?:ReactNode;kind?:'collection'|'achievements'|'overview'}
export function ArchiveCover({title,english,description,children,actions,kind='collection'}:CoverProps){
  return <header className={'archive-cover cover-'+kind}>
    <div className="cover-inner">
      <div className="cover-copy"><div className="cover-heading"><h1>{title}</h1><span lang="en">{english}</span></div>
        {description&&<p>{description}</p>}{children}
        {actions&&<div className="cover-actions">{actions}</div>}
      </div>
    </div>
  </header>;
}
