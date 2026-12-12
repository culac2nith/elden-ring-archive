import type { ApiResponse, SaveAnalysisPayload } from '@shared/contract';
import type { JournalCatalog } from '@shared/journal';
import type { WorkerOp, SaveReply, SaveMessage } from './hostedTypes';
import { siteAsset } from './runtime';
import { importSaveType } from '../../shared/saveFile';
import { maxStatsBytes } from '../../shared/steamStats';

let worker: Worker | undefined, seq=0;
const pending=new Map<number,(result:ApiResponse<SaveAnalysisPayload>)=>void>();
function failure(message:string):ApiResponse<SaveAnalysisPayload>{
  return {ok:false,error:{code:'INTERNAL_ERROR',message}};
}
function run(op:WorkerOp):Promise<ApiResponse<SaveAnalysisPayload>> {
  return new Promise(resolve=>{
    const id=++seq;
    try {
      if(!worker) {
        worker=new Worker(new URL('./saveWorker.ts', import.meta.url),{type:'module'});
        worker.onmessage=(event:MessageEvent<SaveReply>)=>{
          const reply=event.data; pending.get(reply.id)?.(reply.result); pending.delete(reply.id);
        };
        worker.onerror=()=>{
          for(const reply of pending.values())reply(failure('浏览器未能运行存档解析程序，请刷新后重试。'));
          pending.clear(); worker?.terminate(); worker=undefined;
        };
      }
      pending.set(id,resolve);
      const msg:SaveMessage={id,site:new URL(siteAsset(''),document.baseURI).href,op};
      worker.postMessage(msg,'bytes' in op?[op.bytes]:[]);
    } catch { pending.delete(id); resolve(failure('无法启动浏览器存档解析程序。')); }
  });
}
export async function journal():Promise<ApiResponse<JournalCatalog>> {
  try {
    const r=await fetch(siteAsset('data/collection.json'));
    if(!r.ok)throw new Error('图鉴下载失败');
    return {ok:true,data:await r.json()};
  }catch{return {ok:false,error:{code:'INTERNAL_ERROR',message:'无法载入图鉴，请检查网络后重试。'}};}
}
export function select(opts?:{slotIndex?:number;sessionId?:string|null}){
  return run(opts?.sessionId?{type:'select',sessionId:opts.sessionId,slotIndex:opts.slotIndex}:{type:'static'});
}
export async function openSteamStats(file:File,sessionId:string,slotIndex:number):Promise<ApiResponse<SaveAnalysisPayload>>{
  if(!/^UserGameStats_\d+_1245620\.bin$/i.test(file.name)||file.size>maxStatsBytes)
    return failure('请选择艾尔登法环的 UserGameStats_数字_1245620.bin 文件。');
  try{return await run({type:'steam',sessionId,slotIndex,fileName:file.name,modifiedAt:file.lastModified,bytes:await file.arrayBuffer()});}
  catch{return failure('无法读取 Steam 成就文件。');}
}
export async function openFile(file:File):Promise<ApiResponse<SaveAnalysisPayload>>{
  const ext=importSaveType(file.name);
  if(!ext||file.size>40*1024*1024 || file.size<64)
    return {ok:false,error:{code:'INVALID_SAVE_FORMAT',message:'请选择不超过 40 MiB 的 .co2、.sl2 存档或对应的 .bak 备份。'}};
  try{return await run({type:'import',fileName:file.name,format:ext,modifiedAt:file.lastModified,bytes:await file.arrayBuffer()});}
  catch{return failure('浏览器无法读取这个文件，请重新选择。');}
}
