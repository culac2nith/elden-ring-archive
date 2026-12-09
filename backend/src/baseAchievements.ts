import type { AchievementCategory } from '../../shared/contract.ts';
import type { CatalogAchievement, CheckRule } from './analyzer.ts';

type BaseStep = [id: string, name: string, region: string, flag: number | null, items: number[], missable: boolean];
type BaseAchievement = [id: string, name: string, enName: string, category: AchievementCategory,
  region: string | null, check: CheckRule['type'], flags: number[], steps: BaseStep[]];

const entries: BaseAchievement[] = [
  ["elden_ring","艾尔登法环","Elden Ring","progression","leyndell","all_achievements",[],[]],
  ["elden_lord","艾尔登之王","Elden Lord","ending","leyndell","event_flag_any",[20],[["elden_lord_final_boss","击败拉达冈与艾尔登之兽并修复艾尔登法环","leyndell",20,[],true]]],
  ["age_of_the_stars","星星时代","Age of the Stars","ending","liurnia","event_flag",[21],[["age_of_the_stars_ranni_quest","完成菈妮支线并于月光祭坛玛努斯·瑟利斯大教堂戴上暗月戒指","liurnia",null,[3090000],false],["age_of_the_stars_summon","终战后互动地面蓝色召唤记号召唤菈妮","leyndell",21,[],true]]],
  ["lord_of_frenzied_flame","癫火之王","Lord of Frenzied Flame","ending","leyndell","event_flag",[22],[["frenzied_flame_three_fingers","深入王城下水道癫火封印受赐癫火","leyndell",35000800,[],false],["frenzied_flame_ending","保持癫火状态击败艾尔登之兽并成为癫火之王","leyndell",22,[],true]]],
  ["legendary_armaments","传说中的武器","Legendary Armaments","legendary_weapons","leyndell","item_collection",[],[["sword_of_night_and_flame","夜与火之剑","liurnia",null,[2140000],false],["marais_executioners_sword","玛雷家行刑剑","altus_plateau",1039540800,[3150000],false],["dark_moon_greatsword","暗月大剑","liurnia",null,[3090000],false],["grafted_blade_greatsword","剑骸大剑","weeping_peninsula",1043300800,[4100000],false],["ruins_greatsword","遗迹大剑","caelid",null,[4080000],false],["eclipse_shotel","日蚀钩剑","mountaintops",null,[7100000],false],["golden_order_greatsword","黄金律法大剑","mountaintops",null,[3170000],false],["devourers_scepter","吞世权杖","farum_azula",null,[12200000],true],["bolt_of_gransax","古兰桑克斯的雷电","leyndell",null,[16090000],true]]],
  ["legendary_ashen_remains","传说中的骨灰","Legendary Ashen Remains","legendary_ashes","underground","item_collection",[],[["mimic_tear_ashes","仿身泪滴的骨灰","underground",null,[207000,207001,207002,207003,207004,207005,207006,207007,207008,207009,207010],false],["black_knife_tiche","“黑刀”狄希","liurnia",null,[200000,200001,200002,200003,200004,200005,200006,200007,200008,200009,200010],false],["ancient_dragon_knight_kristoff","“古龙骑士”克里斯托福","altus_plateau",null,[256000,256001,256002,256003,256004,256005,256006,256007,256008,256009,256010],false],["redmane_knight_ogha","“红狮子骑士”奥加","caelid",null,[257000,257001,257002,257003,257004,257005,257006,257007,257008,257009,257010],false],["lhutel_the_headless","“无头骑士”露缇尔","weeping_peninsula",null,[258000,258001,258002,258003,258004,258005,258006,258007,258008,258009,258010],false],["cleanrot_knight_finlay","“尊腐骑士”芬雷","mountaintops",null,[223000,223001,223002,223003,223004,223005,223006,223007,223008,223009,223010],false]]],
  ["legendary_sorceries_and_incantations","传说中的魔法与祷告","Legendary Sorceries and Incantations","legendary_spells","caelid","item_collection",[],[["comet_azur","亚兹勒的彗星","mt_gelmir",null,[4200],false],["stars_of_ruin","毁灭流星","caelid",null,[4220],false],["rannis_dark_moon","拉尼的暗月","liurnia",null,[4361],false],["founding_rain_of_stars","创星雨","mountaintops",null,[4210],false],["flame_of_the_fell_god","恶神火焰","liurnia",null,[6110],false],["greyolls_roar","桂奥尔的咆哮","caelid",null,[7090],false],["elden_stars","艾尔登流星","underground",null,[6720],false]]],
  ["legendary_talismans","传说中的护符","Legendary Talismans","legendary_talismans","mountaintops","item_collection",[],[["radagon_icon","拉达冈的肖像","liurnia",null,[3070],false],["radagons_soreseal","拉达冈的糜烂烙印","caelid",null,[1051],false],["godfrey_icon","葛孚雷的肖像","altus_plateau",null,[3090],false],["moon_of_nokstella","月亮的诺克斯黛拉","underground",null,[1140],false],["dragoncrest_greatshield_talisman","龙徽大盾护符","mountaintops",null,[4003],false],["marikas_soreseal","玛莉卡的糜烂烙印","mountaintops",null,[1221],false],["old_lords_talisman","古王护符","farum_azula",null,[3060],false],["erdtrees_favor_2","黄金树的恩惠+2","leyndell",null,[1042],false]]],
  ["roundtable_hold","圆桌厅堂","Roundtable Hold","progression","limgrave_north","event_flag_any",[104,71190],[["arrive_roundtable_hold","接受梅琳娜邀请传送至圆桌厅堂","limgrave_north",71190,[],false]]],
  ["great_rune","大卢恩","Great Rune","progression","limgrave_north","event_flag_any",[191,192,193,194,195,196],[["restore_any_great_rune","在神授塔顶层恢复任意一枚碎片君王大卢恩","limgrave_north",191,[191,192,193,194,195,196],false]]],
  ["erdtree_aflame","黄金树烧毁","Erdtree Aflame","progression","mountaintops","event_flag_any",[118,300],[["burn_the_erdtree","在巨人火焰大锅赐福点燃黄金树","mountaintops",118,[],false]]],
  ["god_slaying_armament","弑神武器","God-Slaying Armament","progression","underground","max_upgrade",[],[["upgrade_weapon_max","在铁匠修古处将任一武器强化至 +25 或失色 +10","underground",null,[],false]]],
  ["shardbearer_godrick","碎片君王葛瑞克","Shardbearer Godrick","boss","limgrave_north","event_flag",[10000800],[["defeat_godrick","击败“接肢”葛瑞克","limgrave_north",10000800,[],false]]],
  ["shardbearer_radahn","碎片君王拉塔恩","Shardbearer Radahn","boss","caelid","event_flag",[1252380800],[["defeat_radahn","击败“碎星”拉塔恩","caelid",1252380800,[],false]]],
  ["shardbearer_morgott","碎片君王蒙葛特","Shardbearer Morgott","boss","leyndell","event_flag",[11000800],[["defeat_morgott","击败“恶兆王”蒙葛特","leyndell",11000800,[],false]]],
  ["shardbearer_rykard","碎片君王拉卡德","Shardbearer Rykard","boss","mt_gelmir","event_flag",[16000800],[["defeat_rykard","击败噬神大蛇 / “亵渎君王”拉卡德","mt_gelmir",16000800,[],false]]],
  ["shardbearer_malenia","碎片君王玛莲妮亚","Shardbearer Malenia","boss","mountaintops","event_flag",[15000800],[["defeat_malenia","击败“米凯拉的锋刃”玛莲妮亚","mountaintops",15000800,[],false]]],
  ["shardbearer_mohg","碎片君王蒙格","Shardbearer Mohg","boss","underground","event_flag",[12050800],[["defeat_mohg_lord_of_blood","击败“鲜血君王”蒙格","underground",12050800,[],false]]],
  ["margit_the_fell_omen","“恶兆妖鬼”玛尔基特","Margit, the Fell Omen","boss","limgrave_north","event_flag",[10000850],[["defeat_margit","击败“恶兆妖鬼”玛尔基特","limgrave_north",10000850,[],false]]],
  ["leonine_misbegotten","狮子混种","Leonine Misbegotten","boss","weeping_peninsula","event_flag",[1043300800],[["defeat_leonine_misbegotten","击败狮子混种","weeping_peninsula",1043300800,[],false]]],
  ["red_wolf_of_radagon","拉达冈的红狼","Red Wolf of Radagon","boss","liurnia","event_flag",[14000850],[["defeat_red_wolf_of_radagon","击败拉达冈的红狼","liurnia",14000850,[],false]]],
  ["rennala_queen_of_the_full_moon","“满月女王”蕾娜菈","Rennala, Queen of the Full Moon","boss","liurnia","event_flag",[14000800],[["defeat_rennala","击败“满月女王”蕾娜菈","liurnia",14000800,[],false]]],
  ["royal_knight_loretta","“禁卫骑士”罗蕾塔","Royal Knight Loretta","boss","liurnia","event_flag",[1035500800],[["defeat_royal_knight_loretta","击败“禁卫骑士”罗蕾塔","liurnia",1035500800,[],false]]],
  ["magma_wyrm_makar","“熔岩土龙”马卡尔","Magma Wyrm Makar","boss","liurnia","event_flag",[39200800],[["defeat_magma_wyrm_makar","击败“熔岩土龙”马卡尔","liurnia",39200800,[],false]]],
  ["elemer_of_the_briar","“铁棘”艾隆梅尔","Elemer of the Briar","boss","altus_plateau","event_flag",[1039540800],[["defeat_elemer_of_the_briar","击败“铁棘”艾隆梅尔","altus_plateau",1039540800,[],false]]],
  ["godskin_noble","神皮贵族","Godskin Noble","boss","mt_gelmir","event_flag",[16000850],[["defeat_godskin_noble","击败艾格蕾教堂神皮贵族","mt_gelmir",16000850,[],false]]],
  ["godfrey_the_first_lord","“初始之王”葛孚雷","Godfrey the First Lord","boss","leyndell","event_flag",[11000850],[["defeat_godfrey_golden_shade","击败“初始之王”葛孚雷（黄金幻影）","leyndell",11000850,[],false]]],
  ["mohg_the_omen","“恶兆之子”蒙格","Mohg, the Omen","boss","leyndell","event_flag",[35000800],[["defeat_mohg_the_omen","击败“恶兆之子”蒙格","leyndell",35000800,[],false]]],
  ["hoarah_loux_the_warrior","战士荷莱·露","Hoarah Loux the Warrior","boss","leyndell","event_flag",[11050800],[["defeat_hoarah_loux","击败“初始之王”葛孚雷 / 战士荷莱·露","leyndell",11050800,[],false]]],
  ["commander_niall","老将尼奥","Commander Niall","boss","mountaintops","event_flag",[1051570800],[["defeat_commander_niall","击败老将尼奥","mountaintops",1051570800,[],false]]],
  ["fire_giant","火焰巨人","Fire Giant","boss","mountaintops","event_flag",[1052520800],[["defeat_fire_giant","击败火焰巨人","mountaintops",1052520800,[],false]]],
  ["loretta_knight_of_the_haligtree","“圣树骑士”罗蕾塔","Loretta, Knight of the Haligtree","boss","mountaintops","event_flag",[15000850],[["defeat_loretta_haligtree","击败“圣树骑士”罗蕾塔","mountaintops",15000850,[],false]]],
  ["godskin_duo","神皮双人组","Godskin Duo","boss","farum_azula","event_flag",[13000850],[["defeat_godskin_duo","击败神皮双人组","farum_azula",13000850,[],false]]],
  ["maliketh_the_black_blade","“黑剑”玛利喀斯","Maliketh the Black Blade","boss","farum_azula","event_flag",[13000800],[["defeat_maliketh","击败野兽祭司 / “黑剑”玛利喀斯","farum_azula",13000800,[],false]]],
  ["dragonlord_placidusax","“龙王”普拉顿桑克斯","Dragonlord Placidusax","boss","farum_azula","event_flag",[13000830],[["defeat_placidusax","击败“龙王”普拉顿桑克斯","farum_azula",13000830,[],false]]],
  ["ancestor_spirit","祖灵","Ancestor Spirit","boss","underground","event_flag",[12080800],[["defeat_ancestor_spirit","点亮希芙拉河 8 座火盆并击败祖灵","underground",12080800,[],false]]],
  ["mimic_tear","仿身泪滴","Mimic Tear","boss","underground","event_flag",[12020850],[["defeat_mimic_tear","击败仿身泪滴","underground",12020850,[],false]]],
  ["regal_ancestor_spirit","祖灵之王","Regal Ancestor Spirit","boss","underground","event_flag",[12090800],[["defeat_regal_ancestor_spirit","点亮祖灵森林 6 座火盆并击败祖灵之王","underground",12090800,[],false]]],
  ["valiant_gargoyle","英雄石像鬼","Valiant Gargoyle","boss","underground","event_flag",[12020800],[["defeat_valiant_gargoyle","击败英雄石像鬼双人组","underground",12020800,[],false]]],
  ["dragonkin_soldier_of_nokstella","诺克斯黛拉的龙人士兵","Dragonkin Soldier of Nokstella","boss","underground","event_flag",[12010800],[["defeat_dragonkin_soldier_of_nokstella","击败诺克斯黛拉的龙人士兵","underground",12010800,[],false]]],
  ["astel_naturalborn_of_the_void","“黑暗弃子”艾丝缇","Astel, Naturalborn of the Void","boss","underground","event_flag",[12040800],[["defeat_astel","击败“黑暗弃子”艾丝缇","underground",12040800,[],false]]],
  ["lichdragon_fortissax","“死龙”弗尔桑克斯","Lichdragon Fortissax","boss","underground","event_flag",[12030850],[["fortissax_cursemark_and_fia","取得死亡的咒痕并交予深根底层死王子宝座的菲雅","underground",12030800,[],true],["defeat_lichdragon_fortissax","进入菲雅的死眠梦境击败“死龙”弗尔桑克斯","underground",12030850,[],false]]],
];

export const baseAchievements: CatalogAchievement[] = entries.map(([id, name, enName, category, region, type, eventFlagIds, steps]) => ({
  id, name, enName, category, description: name, primaryRegionId: region, primaryBossId: null,
  missable: steps.some(step => step[5]), missableWarning: id === 'legendary_armaments'
    ? '???????????????????' : null,
  routeSummary: '', regionIds: [...new Set([...(region ? [region] : []), ...steps.map(step => step[2])])],
  checkRule: { type, eventFlagIds, itemIds: type === 'item_collection' ? steps.map(step => step[4][0]) : [] },
  steps: steps.map(([id, name, regionId, eventFlagId, itemIds, missable]) => ({
    id, name, regionId, regionName: '', bossId: null, graceId: null, eventFlagId, itemIds, missable,
    missableWarning: id === 'bolt_of_gransax' ? '???????????' : null, route: '',
  })),
}));
