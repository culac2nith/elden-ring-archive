# 收集目录的数据来源

## 中文 Wiki 索引

`wikiLinks.json` 按收集条目、成就和舆图首领的固定编号关联资料。中文页面标题来自[艾尔登法环 BWIKI](https://wiki.biligame.com/eldenring/首页)的页面目录、[游戏文本](https://wiki.biligame.com/eldenring/文本一览)、[任务线](https://wiki.biligame.com/eldenring/任务线目录)和[敌人数据](https://wiki.biligame.com/eldenring/小怪一览)。部分敌人对应的页面名使用怪物编号。收集物保留等级与变体，角色、同名首领、骨灰和赐福按不同的编号选择页面。

缺少合适中文页面时，站内词条使用本项目的地点、攻略、奖励和成就条件。原文链接对应 [Eldenpedia](https://eldenring.wiki.gg/) 的主题条目、[成就](https://eldenring.wiki.gg/wiki/Achievements_and_Trophies)或[赐福图集](https://eldenring.wiki.gg/wiki/Sites_of_Grace)。同名赐福按地区及王城阶段区分。实景图按需从图集加载并链接到各自的文件说明页，游戏画面版权归 FromSoftware 和 Bandai Namco 所有。部分首领、地牢另附 [Elden Ring Helper 简体中文图鉴](https://eldenring-helper.woofy.blog/zh-CN/)。相关词条用于查阅，不能证明角色已获得物品或完成事件。

新增或更换条目时，核对实际页面标题，并运行 `node --test frontend/tests/wiki.test.ts` 检查索引覆盖和条目对应关系。

## 游戏资料

`collection.json` 随程序离线提供。游戏内的名称、编号、事件标记与坐标属于对应的游戏资料。目录只使用检索和进度判断需要的事实字段，没有收录完整的游戏文本或转载攻略段落。

| 来源 | 本项目的用途 |
| --- | --- |
| [Elden Ring Automatic Checklist](https://github.com/CyberGiant7/Elden-Ring-Automatic-Checklist/tree/be4060d21f4d88bb437bedf76c2a1b06a62590ac/assets/json) | 可获得的装备、魔法、骨灰、可调整的防具、制作笔记和铃珠。过滤未使用物品，重复出现的同一编号只收录一次。 |
| [Elden Ring Compass 的游戏参数](https://github.com/EthanShoeDev/elden-ring-compass/tree/43ea2265e0fc4afdbba4443eb3c21d2eec8c0556/packages/data/src/generated) | 物品分类、失色武器强化材料、敌人掉落、419 个赐福及首领事件。 |
| [Elden Ring Compass 的 NPC 事件资料](https://github.com/EthanShoeDev/elden-ring-compass/tree/43ea2265e0fc4afdbba4443eb3c21d2eec8c0556/apps/web/src/lib/quests/lines) | 核对对话、领取奖励与分支事件的含义。支线采用本项目编写的中文阶段摘要。 |
| [ESDLang 对话脚本（v0.5.1 附件）](https://github.com/thefifthmatt/ESDLang/releases/tag/v0.5.1)与[对话事件编号](https://soulsmods.github.io/elden-ring-eventparam/) | 核对见面、交付、回访和商店对话实际写入的标记，区分选项出现与玩家作出选择。 |
| [大锅与圆桌事件](https://github.com/Grimrukh/soulstruct/blob/065ffea031ac1c124e258f0f264a2b91d035ba5a/src/soulstruct/eldenring/events/vanilla/common.evs.py)与[艾尼尔·伊利姆战斗脚本](https://github.com/Grimrukh/soulstruct/blob/065ffea031ac1c124e258f0f264a2b91d035ba5a/src/soulstruct/eldenring/events/vanilla/m20_01_00_00.evs.py) | 梅琳娜辨认圆桌到访（105 或赐福 71190）以及两种点火选择（111 / 1054539200 与 112 / 1054539201）。蕾妲决战采用胜利记录 7625、胜利后的 20019256 或蕾妲的遗物记录。 |
| [SoulsRandomizers 的地点和拾取记录](https://github.com/thefifthmatt/SoulsRandomizers/tree/f59da2306fe78564e2a0dd479d781bd02b5efb80/diste/Base) | 从原版物品位置读取所属区域、附近赐福、战利品组合与一次性事件编号。程序不随机化游戏。 |
| [Elden Ring Unpacked Msg](https://github.com/HigorFr/Elden-Ring-Unpacked-msg/tree/4c9b6171e1820af9d3a75a740fd8a9ebe1e806ff/Xml_msg) | 按游戏编号匹配简体中文名与英文名，只提取名称。 |
| [Roundtable Hold 分类清单](https://github.com/RoundtableHold/roundtablehold.github.io/tree/94e3d6db37b51db0b68665dda45b8f3d88d6c52b/data/checklists) | 补核可刷取装备的地点与套装组成，并从获取说明中核对参考地标。 |
| [er-guide 地图坐标](https://github.com/aether-auto/er-guide/tree/7f24d64d3631ef4d549f56b42d4c3e3817a269fa/scripts/cache/map)与[底图说明](https://github.com/aether-auto/er-guide/blob/7f24d64d3631ef4d549f56b42d4c3e3817a269fa/public/tiles/README.md) | 四个图层的地图与坐标。按名称、类别、实际获取地区和图层关联。附近的赐福和地标单独标为参考位置。游戏美术与第三方地图的归属见[地图资料说明](../licenses/journal-map.md)。 |
| [Steam 成就清单](https://steamcommunity.com/achievements/1245620)、[事件标记参考](https://soulsmodding.com/doku.php?id=er-refmat:event-flag-list) | 核对本体成就总数、结局与关键剧情标记。 |
| [Steam 成就图标目录](https://api.steampowered.com/IPlayerService/GetGameAchievements/v1/?appid=1245620&language=english)与[PlayStation 版奖杯原图索引](https://psprices.com/game-trophies/13092-elden-ringtm) | 将 42 张 PlayStation 版 512 × 512 奖杯原图与 Steam 同名成就的彩色图标逐张核对，制成 256 × 256 的本地缩略图。成就美术归原权利人所有。 |
| [PC 存档格式参考](https://github.com/ClayAmore/EldenRingSaveTemplate/blob/master/SL2.bt) | 核对角色槽、物品、木箱、已装战灰及事件标记的读取方法。 |
| [ER Save Manager 的角色槽读取](https://github.com/Hapfel1/er-save-manager/blob/c33b4c0c9de3be2916978cad7c731dac4897b1c6/src/er_save_manager/parser/user_data_x.py)与[周目事件脚本](https://github.com/Grimrukh/soulstruct/blob/065ffea031ac1c124e258f0f264a2b91d035ba5a/src/soulstruct/eldenring/events/vanilla/common.evs.py) | 从血迹区块之后读取通关计数，并使用周目标记交叉核对。NG+7 以上共用最高档的事件标记，精确周目仍取自计数。 |
| [终战事件脚本](https://github.com/Grimrukh/soulstruct/blob/065ffea031ac1c124e258f0f264a2b91d035ba5a/src/soulstruct/eldenring/events/vanilla/m19_00_00_00.evs.py)、[事件参数表](https://soulsmods.github.io/elden-ring-eventparam/)与[菈妮阶段资料](https://github.com/EthanShoeDev/elden-ring-compass/blob/43ea2265e0fc4afdbba4443eb3c21d2eec8c0556/apps/web/src/lib/quests/lines/ranni.ts) | 用专属通关标记，或「已观看结局」与唯一匹配的过场组合识别三类结局。菈妮的对话、钥匙道具与戴戒指单独核对。 |

原网站的本体舆图、路线与成就数据库继续保留。全收集单独使用较完整的中英目录，地区可比原舆图更细。收藏总数按条目统计。支线步骤、地牢奖励及同一物品的其他获得地点不会再次增加总数。地牢内可重复取得的通用消耗品不列作独有奖励。部分流程会跨越地区，最终状态不能证明每一句可选对话都已触发。

## 重建

强化材料使用上述游戏物品编号、拾取事件和地图标记。[铃珠清单](https://roundtablehold.net/checklists/bell_bearings.html)和[幽影之地庇佑收集表](https://github.com/RoundtableHold/roundtablehold.github.io/blob/94e3d6db37b51db0b68665dda45b8f3d88d6c52b/data/checklists/scadutree_fragment_revered_spirit_ash.yaml)用于交叉核对获取方式和数量。庇佑逐级用量分别核对[幽影树碎片](https://eldenring.fandom.com/wiki/Scadutree_Fragment)和[灵灰](https://eldenring.fandom.com/wiki/Revered_Spirit_Ash)的强化表。路线、地点标记与存档事件的对应关系列在 `scripts/catalog/upgrade_routes.txt`、`flask_blessing_routes.txt` 和 `material_pickup_flags.txt`。同一材料的拾取、库存和地点补记分别记录。

现行四类分级材料共 1,401 条来源，覆盖本体 872 条、DLC 529 条。固定拾取、任务和击败奖励对照 [SoulsRandomizers 物品位置](https://github.com/thefifthmatt/SoulsRandomizers/blob/f59da2306fe78564e2a0dd479d781bd02b5efb80/diste/Base/itemslots.txt) 与 [Elden Ring Compass 的物品和敌人位置](https://github.com/EthanShoeDev/elden-ring-compass/tree/43ea2265e0fc4afdbba4443eb3c21d2eec8c0556/packages/data/src/generated)，其中 608 条可按独立拾取事件核对。同一事件可发放不同材料。商人库存、持有记录与可刷点均不当作固定拾取事件。

敌人出没点用敌人位置关联 [Paramdex 的掉落表](https://github.com/soulsmods/Paramdex/blob/master/ER/Names/ItemLotParam_enemy.txt) 和 [敌人名称](https://github.com/soulsmods/Paramdex/blob/master/ER/Names/NpcParam.txt)，按材料、地区、附近赐福和敌人分组。可刷来源另参考 [矿工](https://eldenring.wiki.gg/wiki/Glintstone_Miner)、[指头虫](https://eldenring.wiki.gg/wiki/Fingercreeper) 和 [罗德尔士兵](https://eldenring.wiki.gg/wiki/Leyndell_Soldier)。矿道数量参考 [锻造石【1】](https://eldenring.wiki.gg/wiki/Smithing_Stone_1)、[雷亚卢卡利亚结晶坑道](https://www.steamcozy.com/eldenring/site/raya_lucaria_crystal_tunnel.html) 和 [耶罗·亚尼斯坑道](https://www.steamcozy.com/eldenring/site/yelough_anix_tunnel.html)。地图上的敌人标记表示可能的掉落来源。地牢、矿脉与花丛缺少逐个坐标时，以区域参考点及路线表示。

[1.17 材料变更记录](https://tarnishedtraveler.com/what-patch-1-17-really-changed-in-the-realm-of-shadow/)中的 111 条改动按奖励表编号、物品与数量交叉核对。99 条更换了材料的旧记录只用于版本对照。现行清单的地区、方向和高差由游戏位置对照相邻赐福与地图锚点估算，多层地形请同时查看路线。补充坐标列在 `scripts/catalog/material_points.json`，每条依次为原始物品编号、地图层代号、横坐标和纵坐标。

在安装了 Python 3 与 PyYAML 的环境中运行 `python scripts/catalog/build.py`。脚本按固定的 Git 提交下载参考文件并缓存到 `.catalog-cache`。它还会更新满级失色武器的编号表。人工核对的地点和支线分别位于 `scripts/catalog/supplements.py`、`scripts/catalog/questlines.txt`。测试会检查中英名称、地区、唯一编号、可寻址的事件标记和跨条目引用。

浏览器核验使用了[公开的多角色 PC 测试存档](https://github.com/EthanShoeDev/elden-ring-compass/tree/43ea2265e0fc4afdbba4443eb3c21d2eec8c0556/packages/save-parser/test/fixtures)和本项目生成的多槽位 CO2 测试文件。发布包不包含游戏存档。

更新地图时，先运行 `python scripts/catalog/map_index.py` 生成索引，再运行 `python scripts/catalog/map_art.py` 生成四个图层的 WebP 预览和高清分块。前者需要 PyYAML，后者需要 Pillow。两者均从固定版本重建，生成的文件位于 `assets/journal-map/`。站点运行时不请求第三方地图服务。

高清底图保留上游原生第 4 至 6 级图像。最高一级每层为 16,384 × 16,384 像素。十张旧分区图与世界图层的对应范围记录在 `shared/atlasFrames.json`。需要重新校准时可用 OpenCV、NumPy 与 Pillow 运行 `python scripts/catalog/register_atlas.py`，再用 `python scripts/catalog/align_graces.py` 将舆图赐福对齐到清单的游戏事件与地图坐标。王城和灰城的同名赐福按游戏阶段分别核对，普通物品的参考赐福不提供该物品的拾取证明。

`atlasBuildings.json` 按舆图分区整理了 144 处建筑。编号以 A 开头的点来自地表，B 来自地下。坐标沿用清单地图的世界坐标，取自 [er-guide 的 Locations 记录](https://github.com/aether-auto/er-guide/tree/7f24d64d3631ef4d549f56b42d4c3e3817a269fa/scripts/cache/map)。中文名按游戏 PlaceName 表核对，同名地下遗迹附方位。病村、白金村、壶村等分别使用各自的[游戏地标图标](https://eldenring.wiki.gg/wiki/Map/Icons#Landmarks)。

`atlasNpcs.json` 按本体十个分区整理 170 处人物与事件位置。世界坐标来自同一份 [er-guide 地图数据](https://github.com/aether-auto/er-guide/tree/7f24d64d3631ef4d549f56b42d4c3e3817a269fa/scripts/cache/map)的地表 A、地下 B 和灰城 C 图层，其中 162 处来自 NPC 和 NPC Invader 类别，另收录蒙流洞窟的帕奇及 7 处支线参考地标。中文名与地点说明按游戏 NpcName 表和本项目的支线步骤核对。每处相遇单独保留编号与条件，`reference` 仅用于标明相关赐福或地标。舆图按缩放级别合并相邻标记，单独定位时使用各自的坐标。图层与存档判定相互独立。

`worldAtlas.json` 补全大地图中同名或漏配的记录，保留上述 er-guide 原始点位编号和坐标。C 为灰城，D 为幽影之地。新增 39 处 DLC 人物、入侵和剧情位置，以及 4 处灰城建筑与 47 处 DLC 建筑。建筑使用现有同类地标图标。中文名按游戏 PlaceName、NpcName 及收集目录核对。大地图沿用清单地图坐标和分区首领坐标校准框。灰城神授桥、马卡尔战后赐福使用参考位置。王城与灰城共用的四处地下赐福各有两套坐标，读取同一个存档标记。圆桌厅堂没有世界地图坐标。

`atlasExploration.json` 由 `python scripts/catalog/atlas_exploration.py` 从上述固定版本的 er-guide 地图缓存、收集目录和地图索引生成。其中 360 处补充点位的中文位置说明来自 `scripts/catalog/atlas_titles.json`，按原标记编号匹配。优先沿用收集目录中的中文名称，缺少专名时以原始地点描述或同层附近地标和方位标识。它们是定位说明，不代表游戏另有同名词条。1,320 条补充记录沿用原始图层与点位编号，包括传送门、漫步灵庙、灵魂气流、召唤阵、绘画、强化材料和部分装备。已有路线或唯一获取地区优先，其余以同层邻近赐福辅助归区，边界和上下层附近可能有偏差。分区只显示校准范围内的点位。

`frontend/src/art/routes/` 下的四份地形数据由 `python scripts/catalog/atlas_terrain.py` 使用 NumPy 和 Pillow 从本项目现有底图生成。脚本按图层估算通行代价，并对部分峡谷、城墙、桥面和城门手动标定。修改底图或标定后需重新生成并构建。路线仅为二维估算，无法复现游戏内的碰撞、高低差及剧情机关。

舆图按条目与点位编号去重，已有建筑图标的地牢保留单个标记。四张底图合计有 8,017 条常规标记和 1,082 条可选的收集参考记录。常规标记包含原有的剧情参考地标和灰城参考赐福。分级材料以清单的现行路线替换原始补充点位。图层数量按标记记录统计，同一地点的多个物品分别计数，地图上成群的敌人按出没点分别计数。收集目录中仅有文字描述且无可用位置的条目不会生成坐标。
