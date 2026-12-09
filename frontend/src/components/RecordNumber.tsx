import {useEffect,useRef} from 'react';

/** The real value stays available to assistive technology throughout the short visual reveal. */
export function RecordNumber({value}:{value:number}){
  return <span className="record-number"><span className="record-sum">{value}</span>
    <span className="record-digits" aria-hidden="true" data-value={value} data-display={value}/></span>;
}
export function useRecordNumbers(identity:string){
  const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const root=ref.current;if(!root)return;
    const nums=Array.from(root.querySelectorAll<HTMLElement>('.record-digits'),el=>({el,n:Number(el.dataset.value)}));
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');let raf=0;
    const finish=()=>{cancelAnimationFrame(raf);for(const {el,n} of nums)el.dataset.display=String(n);};
    if(!nums.length||reduced.matches||document.hidden){finish();return;}
    const start=performance.now();
    const tick=(t:number)=>{
      const p=Math.min(1,Math.max(0,(t-start)/480)),ease=1-(1-p)**3;
      for(const {el,n} of nums){const s=String(Math.round(n*ease));if(el.dataset.display!==s)el.dataset.display=s;}
      if(p<1)raf=requestAnimationFrame(tick);
    };
    tick(start);const visibility=()=>{if(document.hidden)finish();};const preference=()=>{if(reduced.matches)finish();};
    document.addEventListener('visibilitychange',visibility);reduced.addEventListener('change',preference);
    return ()=>{finish();document.removeEventListener('visibilitychange',visibility);reduced.removeEventListener('change',preference);};
  },[identity]);
  return ref;
}
