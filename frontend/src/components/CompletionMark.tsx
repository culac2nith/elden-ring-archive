import {Check} from 'lucide-react';
import type {WorldPin} from '../worldAtlasModel';
import '../styles/completion.css';

export function CompletionMark({label,journal=false}:{label:string;journal?:boolean}){
  return <span className={(journal?'jr-state yes ':'')+'completion-mark'}>
    <Check size={18} strokeWidth={3} aria-hidden="true"/>{label}
  </span>;
}

export function pinStatus(pin:WorldPin){
  if(pin.status)return pin.status;
  if(pin.confirmed&&pin.kind==='grace')return '已点亮';
  if(pin.confirmed&&pin.kind==='boss')return '已击杀';
}

export function PinCheck(){
  return <span className="pin-check" aria-hidden="true"><Check size={13} strokeWidth={3.4}/></span>;
}
