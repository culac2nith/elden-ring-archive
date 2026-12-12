import type { ApiResponse, SaveAnalysisPayload } from '@shared/contract';
export type WorkerOp = { type:'static' } | {type:'select'; sessionId:string; slotIndex?:number} |
  {type:'steam'; sessionId:string; slotIndex:number; fileName:string; bytes:ArrayBuffer; modifiedAt:number} |
  {type:'import'; fileName:string; format:'co2'|'sl2'; bytes:ArrayBuffer; modifiedAt:number};
export interface SaveMessage { id:number; site:string; op:WorkerOp }
export interface SaveReply { id:number; result:ApiResponse<SaveAnalysisPayload> }
