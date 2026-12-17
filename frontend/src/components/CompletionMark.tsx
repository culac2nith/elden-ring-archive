import {Check} from 'lucide-react';
import '../styles/completion.css';

export function CompletionMark({label}:{label:string}){
  return <span className="jr-state yes completion-mark">
    <Check size={20} strokeWidth={3} aria-hidden="true"/>{label}
  </span>;
}
