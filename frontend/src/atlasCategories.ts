import type {JournalEntry} from '@shared/journal';
import type {BossEntry} from '@shared/contract';
import type {Building, NpcLocation} from './mapTerrain.ts';

const weapons:Record<number,string>={
  1:'短剑',2:'直剑',3:'大剑',4:'特大剑',5:'刺剑',6:'重刺剑',7:'曲剑',8:'大曲剑',9:'刀',10:'双头剑',
  11:'槌',12:'大槌',13:'连枷',14:'斧',15:'大斧',16:'矛',17:'大矛',18:'戟',19:'镰刀',20:'软鞭',
  21:'拳头',22:'钩爪',23:'特大武器',24:'火把',33:'手杖',34:'圣印记',40:'小弓',41:'弓',42:'大弓',
  43:'弩',44:'弩炮',60:'格斗术',61:'调香瓶武器',63:'投掷剑',64:'反手剑',66:'大刀',67:'轻大剑',68:'野兽爪',
};
const structures:Record<string,string>={
  village:'村落','ailing-village':'村落','albinauric-village':'村落',jarburg:'村落','hermit-village':'村落',
  'frenzied-flame-village':'村落','dominula-windmill-village':'村落','sunken-town':'村落',
  church:'教堂','cathedral-of-manus-celes':'教堂','chapel-of-anticipation':'教堂',
  rise:'魔法师塔',tower:'监视塔',shack:'破屋',ruins:'废墟','underground-ruins':'废墟',fort:'要塞',
  'divine-tower':'神授塔','grand-lift':'升降机','underground-river-well':'升降机',
  'castle-morne':'城堡','castle-sol':'城堡',stormveil:'城堡','redmane-castle':'城堡','shaded-castle':'城堡',
  'caria-manor':'城堡','volcano-manor':'城堡',
};
const npcTypes:Record<NpcLocation['kind'],string>={
  merchant:'商人',npc:'NPC',hostile:'敌对人物',invasion:'NPC 入侵',sign:'召唤记号',reference:'支线参考',
};
export const quickGroups={
  grace:['赐福'],boss:['主线与追忆','区域首领','夜间首领','幽影之地首领'],
  building:[...new Set(Object.values(structures)),'其他建筑'],
  npc:Object.values(npcTypes),
};
const valuable=['石剑钥匙','魔石剑钥匙','泪滴幼体','记忆石','护符皮袋','龙心脏','星星泪滴','死根','龟裂壶','大龟裂壶','仪式壶','调香瓶'];
export const categoryGroups:Record<string,string[]>={
  基础:['赐福','洞窟','墓地','坑道','封印监牢','魔法师塔','废墟','破屋','要塞','监视塔','教堂','村落',
    '神授塔','城堡','升降机','其他建筑','商人','NPC','NPC 入侵','漫步灵庙','传送门','地图碎片','小黄金树','灵魂气流',
    '封印石堆','召唤阵','召唤记号','支线参考','米凯拉的十字记号','追忆复制石棺','地牢','监牢','锻造遗迹','无名灵庙'],
  重要道具:['黄金种子','圣杯露滴','灵药圣杯瓶','大卢恩','追忆','符节',...valuable,'其他钥匙','铃珠','砥石刀','卢恩弯弧','星光碎片','任务道具'],
  强化材料:['锻造石','失色锻造石','古龙岩锻造石','古龙岩失色锻造石','墓地铃兰','灵依墓地铃兰','大朵墓地铃兰','大朵灵依墓地铃兰','幽影树碎片','灵灰'],
  武器:Object.values(weapons),
  防具:['头盔','铠甲','臂甲','腿甲','盾牌'],
  战灰:['战灰','遗失的战灰'],
  护符:['传说护符','普通护符','护符 ＋１','护符 ＋２','护符 ＋３'],
  法术祷告:['魔法','祷告','卷轴','祷告书'],
  骨灰:['传说骨灰','其他骨灰'],
  敌人:[...quickGroups.boss,'敌对人物'],
  收藏品:['制作笔记','露滴结晶','绘画'],
};
export const categoryNames=Object.values(categoryGroups).flat();
export const bossCategory=(b:BossEntry)=>b.isNightOnly||b.tier==='night'?'夜间首领':b.tier==='main'?'主线与追忆':'区域首领';
export const npcCategory=(kind:NpcLocation['kind'])=>npcTypes[kind];
export function buildingCategory(b:Pick<Building,'name'|'icon'>){
  if(b.name.endsWith('地下墓地'))return '墓地';
  if(b.name.endsWith('封印监牢'))return '封印监牢';
  if(b.name.endsWith('监牢'))return '监牢';
  if(b.name.endsWith('锻造遗迹'))return '锻造遗迹';
  if(b.name.endsWith('无名灵庙'))return '无名灵庙';
  return structures[b.icon]??'其他建筑';
}

const legendaryCharms=['拉达冈的肖像','拉达冈的糜烂烙印','葛孚雷的肖像','诺克史黛拉之月','龙徽大盾护符','玛莉卡的糜烂烙印','古王护符','黄金树的恩惠+2'];
const legendarySpirits=['仿身泪滴','狄希','克里斯托福','奥加','露缇尔','芬雷'];
export function entryCategory(e:JournalEntry):string{
  const name=e.name;
  switch(e.kind){
    case 'dungeon':
      if(e.subtype==='地下墓地'||e.subtype==='英雄墓地')return '墓地';
      if(e.subtype==='封印监牢'||e.subtype==='监牢')return e.subtype;
      if(e.subtype==='矿坑')return '坑道';
      if(e.subtype==='洞窟'||e.subtype==='锻造遗迹'||e.subtype==='无名灵庙')return e.subtype;
      return '地牢';
    case 'weapon':return weapons[Math.floor(e.item!/1000000)];
    case 'shield':return '盾牌';
    case 'armor':return ['头盔','铠甲','臂甲','腿甲'][Math.floor(((e.item!-0x10000000)%1000)/100)];
    case 'ash':return '战灰';
    case 'spirit':return legendarySpirits.some(n=>name.includes(n))?'传说骨灰':'其他骨灰';
    case 'sorcery':return '魔法';
    case 'incantation':return '祷告';
    case 'talisman':{
      if(legendaryCharms.includes(name.normalize('NFKC')))return '传说护符';
      const level=name.match(/[+＋]([１２３])$/);
      return level?'护符 ＋'+level[1]:'普通护符';
    }
    case 'tear':return '露滴结晶';
    case 'cookbook':return '制作笔记';
    case 'material':return name.replace(/【.+】$/,'');
    case 'key':
      if(name.startsWith('地图碎片'))return '地图碎片';
      if(valuable.includes(name)||name==='灵药圣杯瓶')return name;
      if(name.includes('大卢恩'))return '大卢恩';
      if(name.endsWith('的追忆'))return '追忆';
      if(name.includes('符节'))return '符节';
      if(name.includes('砥石'))return '砥石刀';
      if(name.includes('铃珠'))return '铃珠';
      if(name.includes('钥匙'))return '其他钥匙';
      if(name.includes('祷告书')||name==='黄金律法原本')return '祷告书';
      if(name.includes('卷轴')&&name!=='秘密仪式卷轴')return '卷轴';
      return '任务道具';
    default:return '';
  }
}
