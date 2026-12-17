import {useLayoutEffect,useRef,useState,type FocusEvent,type PointerEvent} from 'react';
import {createPortal} from 'react-dom';

// Keep tips outside transformed map panes. Clamp to the viewport, including
// when the hovered marker is right against an edge or in fullscreen mode.
function MapHint({anchor,stage}:{anchor:HTMLElement;stage:HTMLElement}){
  const ref=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const el=ref.current!;
    const box=anchor.getBoundingClientRect(),view=stage.getBoundingClientRect();
    const x=box.left-view.left+(box.width-el.offsetWidth)/2;
    const y=box.top-view.top-el.offsetHeight-9;
    el.style.left=Math.max(5,Math.min(x,view.width-el.offsetWidth-5))+'px';
    el.style.top=(y<5?box.bottom-view.top+9:y)+'px';
  });
  return <div className="atlas-hint" role="tooltip" ref={ref}>{anchor.dataset.hint}</div>;
}

export function useMapHint(){
  const [anchor,setAnchor]=useState<HTMLButtonElement|null>(null);
  useLayoutEffect(()=>{
    if(anchor&&!anchor.isConnected)setAnchor(null);
  });
  const stage=anchor?.closest<HTMLElement>('.map-stage,.jm-frame');
  const clear=()=>setAnchor(null);
  useLayoutEffect(()=>{
    if(!stage)return;
    stage.addEventListener('wheel',clear,{capture:true,passive:true});
    stage.addEventListener('pointerdown',clear,true);
    return ()=>{
      stage.removeEventListener('wheel',clear,true);
      stage.removeEventListener('pointerdown',clear,true);
    };
  },[stage]);
  const events={
    onPointerEnter:(e:PointerEvent<HTMLButtonElement>)=>{
      if(e.pointerType!=='touch'&&!e.buttons)setAnchor(e.currentTarget);
    },
    onPointerLeave:clear,
    onFocus:(e:FocusEvent<HTMLButtonElement>)=>{
      if(e.currentTarget.matches(':focus-visible'))setAnchor(e.currentTarget);
    },
    onBlur:clear,
    onKeyDown:clear,
  };
  const tip=stage&&anchor&&createPortal(<MapHint anchor={anchor} stage={stage}/>,stage);
  return {events,tip};
}
