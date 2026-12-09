import {useLayoutEffect, useState} from 'react';

export type ColorMode = 'system' | 'dark' | 'light';
const key = 'elden_archive_color_mode';
function asMode(value:string|null|undefined):ColorMode {
  return value==='dark'||value==='light' ? value : 'system';
}

export function useColorMode() {
  const [mode,setMode]=useState<ColorMode>(()=>asMode(document.documentElement.dataset.colorMode));
  const [systemDark,setSystemDark]=useState(()=>matchMedia('(prefers-color-scheme: dark)').matches);
  const appearance=mode==='system'?(systemDark?'dark':'light'):mode;
  useLayoutEffect(()=>{
    const query=matchMedia('(prefers-color-scheme: dark)');
    const systemChanged=()=>setSystemDark(query.matches);
    const storageChanged=(e:StorageEvent)=>{
      try{if(e.storageArea!==window.localStorage)return;}catch{return;}
      if(e.key===key||e.key===null)setMode(asMode(e.newValue));
    };
    systemChanged();query.addEventListener('change',systemChanged);
    window.addEventListener('storage',storageChanged);
    return ()=>{query.removeEventListener('change',systemChanged);window.removeEventListener('storage',storageChanged);};
  },[]);
  useLayoutEffect(()=>{
    document.documentElement.dataset.colorMode=mode;
    document.documentElement.dataset.appearance=appearance;
  },[mode,appearance]);
  function choose(next:ColorMode){
    setMode(next);
    try{localStorage.setItem(key,next);}catch{/* Keep the choice in memory when storage is unavailable. */}
  }
  return {mode,appearance,choose};
}
