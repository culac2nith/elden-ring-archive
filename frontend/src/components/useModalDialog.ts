import {useEffect,useRef,type MouseEvent} from 'react';

/** Use the browser modal stack so nested panels restore focus to their opener. */
export function useModalDialog(open:boolean){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const dialog=ref.current;if(!open||!dialog)return;
    const opener=document.activeElement instanceof HTMLElement?document.activeElement:null;
    dialog.showModal();
    return ()=>{if(dialog.open)dialog.close();if(opener?.isConnected)opener.focus({preventScroll:true});};
  },[open]);
  return ref;
}
export function clickedBackdrop(e:MouseEvent<HTMLDialogElement>){
  if(e.target!==e.currentTarget)return false;
  const r=e.currentTarget.getBoundingClientRect();
  return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom;
}
