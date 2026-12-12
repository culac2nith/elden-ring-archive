import { Buffer } from 'buffer';
import { md5 } from '@noble/hashes/legacy.js';
import { sha256 } from '@noble/hashes/sha2.js';
import type { ApiResponse, SaveSourceInfo, SaveAnalysisPayload, SteamProgress } from '@shared/contract';
import { readSteamStats, steamStatsFile } from '../../shared/steamStats';
import type { JournalCatalog } from '@shared/journal';
import { analyzeSave, type KnowledgeBase } from '../../backend/src/analysisCore';
import { decodeSave, type ParsedSave, type SaveHashes } from '../../backend/src/saveCodec';
import { ApiProblem } from '../../backend/src/errors';
import type { SaveMessage, SaveReply, WorkerOp } from './hostedTypes';

const hashes:SaveHashes={md5,sha256(head,tail){const h=sha256.create().update(head);if(tail)h.update(tail);return h.digest();}};
const empty:SaveSourceInfo={sourceKind:'static_fallback',fileName:'',filePath:null,fileType:'none',isSeamlessCoop:false,modifiedAt:null,sessionId:null,parserConfidence:'none',parserNotes:[]};
let knowledge:Promise<KnowledgeBase>|undefined;
let current:{source:SaveSourceInfo;parsed:ParsedSave;steam?:SteamProgress}|undefined;
async function json<T>(url:URL):Promise<T>{
  const res=await fetch(url);if(!res.ok)throw new Error('无法载入游戏数据。');return res.json();
}
function load(site:string){
  return knowledge??=Promise.all([
    json<Omit<KnowledgeBase,'journal'>>(new URL('data/atlas.json',site)),
    json<JournalCatalog>(new URL('data/collection.json',site)),
  ]).then(([kb,journal])=>({...kb,journal})).catch(e=>{knowledge=undefined;throw e;});
}
async function handle(site:string,op:WorkerOp):Promise<ApiResponse<SaveAnalysisPayload>>{
  try{
    const kb=await load(site);
    if(op.type==='static')return {ok:true,data:analyzeSave(kb,empty)};
    if(op.type==='import'){
      const parsed=decodeSave(Buffer.from(op.bytes),hashes);
      const source:SaveSourceInfo={sourceKind:'uploaded',fileName:op.fileName,filePath:null,fileType:op.format,isSeamlessCoop:op.format==='co2',
        modifiedAt:op.modifiedAt?new Date(op.modifiedAt).toISOString():null,sessionId:crypto.randomUUID(),
        parserConfidence:parsed.confidence,parserNotes:parsed.notes};
      const data=analyzeSave(kb,source,parsed);current={parsed,source};return {ok:true,data};
    }
    if(!current||current.source.sessionId!==op.sessionId)throw new ApiProblem('SAVE_NOT_FOUND','需要重新选择存档。');
    const data=analyzeSave(kb,current.source,current.parsed,op.slotIndex);
    if(op.type==='steam'){
      const account=current.parsed.steamAccount;
      if(!account||steamStatsFile(account).toLowerCase()!==op.fileName.toLowerCase())
        throw new ApiProblem('INVALID_SAVE_FORMAT','Steam 账号与这份存档不匹配，请选择同一账号的成就文件。');
      current.steam=readSteamStats(new Uint8Array(op.bytes),op.modifiedAt);
    }
    return {ok:true,data:{...data,steam:current.steam}};
  }catch(e){return {ok:false,error:{code:e instanceof ApiProblem?e.code:'INTERNAL_ERROR',message:e instanceof Error?e.message:'无法读取游戏数据。'}};}
}
self.onmessage=async(event:MessageEvent<SaveMessage>)=>{
  const {id,site,op}=event.data;
  const reply:SaveReply={id,result:await handle(site,op)};
  self.postMessage(reply);
};
