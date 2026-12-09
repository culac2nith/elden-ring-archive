import {useEffect,useState} from 'react';

export function useDisplayDensity(){
  const [dpr,setDpr]=useState(()=>window.devicePixelRatio||1);
  useEffect(()=>{
    const changed=()=>setDpr(window.devicePixelRatio||1);
    const media=window.matchMedia(`(resolution: ${dpr}dppx)`);
    media.addEventListener('change',changed);
    window.addEventListener('resize',changed);
    return ()=>{media.removeEventListener('change',changed);window.removeEventListener('resize',changed);};
  },[dpr]);
  return dpr;
}
