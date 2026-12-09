export const endings={
  elden_lord:{flag:20,variants:[9400,9401,9402,9403],finalStep:'elden_lord_final_boss'},
  age_of_the_stars:{flag:21,variants:[9404,9405],finalStep:'age_of_the_stars_summon'},
  lord_of_frenzied_flame:{flag:22,variants:[9406,9407],finalStep:'frenzied_flame_ending'},
} as const;
export type EndingId=keyof typeof endings;
export const endingIds=Object.keys(endings) as EndingId[];
export function isEnding(id:string):id is EndingId{return Object.hasOwn(endings,id);}
export type EndingProof=Partial<Record<EndingId,'finalFlag'|'cutscene'>>;
export const ranniTerminalFlags=[1035420150,3750,3751,1034509406] as const;

export function endingProof(hasFlag:(id:number)=>boolean):EndingProof{
  const result:EndingProof={};
  for(const id of endingIds)if(hasFlag(endings[id].flag))result[id]='finalFlag';
  // In the finale SaveRequest can precede the final type flag. Only a watched
  // ending AND an unambiguous cutscene family identify the outcome in that snapshot.
  if(!Object.keys(result).length&&hasFlag(120)){
    const candidates=endingIds.filter(id=>endings[id].variants.some(hasFlag));
    if(candidates.length===1)result[candidates[0]]='cutscene';
  }
  return result;
}
export function journeyLabel(ng:number|null,withNg=false):string{
  if(ng==null)return '周目未能确认';
  const small=['一','二','三','四','五','六','七','八','九','十'];
  const label=small[ng]?small[ng]+'周目':'第 '+(ng+1)+' 周目';
  return withNg&&ng>0?label+'（NG+'+ng+'）':label;
}
