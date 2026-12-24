/* 三山五园 · 小批量复原（第一批 4 景）· 数据与依据
 * 渲染与模型：本项目自建（Blender 4.5 + EEVEE），CC BY-SA 4.0
 * 参考影像均来自 Wikimedia Commons，许可证见各条 sources
 */
window.SSWY_RESTORE = {
  updatedAt: '2026-12-25',
  batches: [{ n: 1, label: '第一批 · 四园各一景' }, { n: 2, label: '第二批 · 清漪园 / 静宜园 / 畅春园' }],
  title: '小批量复原 · 第一、二批',
  intro: '已出两批共 8 景。第一批：清漪园佛香阁、静明园玉峰塔、静宜园香山寺、畅春园恩佑寺山门；第二批：清漪园排云殿、十七孔桥，静宜园勤政殿，畅春园恩慕寺山门。流程与圆明园站一致：先考据（公开馆藏影像 + 文献）并记录依据层级，再以 Blender 建模、Cycles 定机位渲染四视图，并标注热点与来源；随后以自建三维模型渲染为基准，用千问生图模型（qwen-image-3.0-pro 图生图）生成写实复原图。非考古测绘，三维体量与 AI 复原图均为示意复原。',
  tiers: [
    { k: 'A', name: '原始图档 / 实测 / 现存实物', note: '样式雷图档、实测图、现存建筑与遗址实测' },
    { k: 'B', name: '同时期影像 + 文献', note: '19 世纪末—20 世纪初照片、地方志与论文互证' },
    { k: 'C', name: '现代复原参照 / 推断', note: '复建参照、现状照片与形制推断，仅作示意' }
  ],
  licenseNote: '三维模型、Cycles 渲染与 AI 复原图：CC BY-SA 4.0（三山五园数字复原计划）；AI 复原图由 qwen-image-3.0-pro 以自建 3D 渲染为参考生成，已加 AI 生成标识说明，不是考古测绘或历史照片。参考照片版权归原作者，链接到 Wikimedia Commons 原页面，遵循各自许可（Public domain / CC0 / CC BY / CC BY-SA）；参考原图仅存于项目研究档案，不随站点再分发。',
  scenes: [
    {
      batch: 1,
      id: 'foxiangge', name: '佛香阁', en: 'Tower of Buddhist Incense', garden: '清漪园', gardenId: 'qingyiyuan', modern: '今颐和园 · 万寿山前山',
      status: '现存（光绪重建）', tier: 'B',
      hero: '../assets/restore/renders-c2/foxiangge-hero.webp',
      render: '../assets/restore/ai/foxiangge.webp',
      renderThumb: '../assets/restore/ai/foxiangge-760.webp',
      views: [
        { k: 'hero', label: '主视', src: '../assets/restore/renders-c2/foxiangge-hero.webp' },
        { k: 'oblique', label: '斜视', src: '../assets/restore/renders-c2/foxiangge-oblique.webp' },
        { k: 'front', label: '正视', src: '../assets/restore/renders-c2/foxiangge-front.webp' },
        { k: 'side', label: '侧视', src: '../assets/restore/renders-c2/foxiangge-side.webp' }
      ],
      model: '../map3d/models/foxiangge.glb',
      dims: '八角三层四重檐楼阁，通高约 41 米，下承约 20 米石台基（文献常用口径）。',
      note: '依 1890 年 Photoglob 着色照片与 1909 年旧照推定：八角三层塔身、底层重檐、绿琉璃腰檐、黄琉璃攒尖顶与铜鎏金宝顶；三层石台基与正面长阶为示意。',
      sources: [
        { t: 'Peking. Summerpalace, Mainbuildings（1890，Photoglob 着色照片）', a: 'Photoglob Co.', l: 'Public domain', u: 'https://commons.wikimedia.org/wiki/File:Peking._Summerpalace,_Mainbuildings_LCCN2017658053.jpg' },
        { t: 'Teil des Kaiserlichen Palastes Peking 1909（约 1900）', a: '佚名', l: 'Public domain', u: 'https://commons.wikimedia.org/wiki/File:Teil_des_Kaiserlichen_Palastes_Peking_1909.jpg' },
        { t: 'Foxiang Ge, Summer Palace（2014 现状参照）', a: 'Hermann Luyken', l: 'CC0', u: 'https://commons.wikimedia.org/wiki/File:2014.08.27.131613_Foxiang_Ge_Summer_Palace_Beijing.jpg' },
        { t: '《颐和园佛香阁考》', a: '耿刘同', l: '《文物》1979 年第 2 期（文献）', u: '' },
        { t: '《清漪园建园前的原初环境考》', a: '张冬冬', l: '《中国园林》2015 年第 2 期（文献）', u: '' }
      ],
      hotspots: [
        { n: '宝顶（铜鎏金）', p: [0, 39.2, 0], d: '攒尖屋面之上的宝顶与刹尖，总高约 41 米口径的顶点。' },
        { n: '顶层攒尖屋顶', p: [0, 31.5, 0], d: '黄琉璃攒尖顶，八角起翘檐口。' },
        { n: '佛香阁身（三层四重檐）', p: [0, 22.5, 0], d: '八角塔身：底层重檐、绿琉璃腰檐、四面隔扇窗与红色倚柱。' },
        { n: '三层石台基与石栏', p: [0, 11.2, 8.6], d: '三层汉白玉石台基，台顶设石栏，正面长阶上达。' },
        { n: '正面长阶（踏跺）', p: [0, 4.4, 17.5], d: '中轴踏跺，自前山仰视佛香阁的仪式性轴线（示意）。' }
      ]
    },
    {
      batch: 1,
      id: 'yufengta', name: '玉峰塔', en: 'Yufeng Pagoda', garden: '静明园', gardenId: 'jingmingyuan', modern: '今玉泉山（不对外开放）',
      status: '现存', tier: 'B',
      hero: '../assets/restore/renders-c2/yufengta-hero.webp',
      render: '../assets/restore/ai/yufengta.webp',
      renderThumb: '../assets/restore/ai/yufengta-760.webp',
      views: [
        { k: 'hero', label: '主视', src: '../assets/restore/renders-c2/yufengta-hero.webp' },
        { k: 'oblique', label: '斜视', src: '../assets/restore/renders-c2/yufengta-oblique.webp' },
        { k: 'front', label: '正视', src: '../assets/restore/renders-c2/yufengta-front.webp' },
        { k: 'side', label: '侧视', src: '../assets/restore/renders-c2/yufengta-side.webp' }
      ],
      model: '../map3d/models/yufengta.glb',
      dims: '八角七层楼阁式砖石塔，通高约 47.7 米，立于玉泉山顶。',
      note: '依 1879 年赖阿芳（Lai Afong）照片、1904–1910 年拉里贝照片与现存塔形：八角七层、叠涩腰檐、四面券门、砖石仿木转角倚柱，塔刹为覆钵—相轮—宝珠。',
      sources: [
        { t: '玉泉山右便白塔（约 1879）', a: 'Lai Afong（赖阿芳）', l: 'Public domain', u: 'https://commons.wikimedia.org/wiki/File:玉泉山右便白塔.jpg' },
        { t: 'Miaogao Pagoda & Jade Spring Hill（1904–1910）', a: 'Firmin Laribe（菲尔曼·拉里贝）', l: 'Public domain', u: 'https://commons.wikimedia.org/wiki/File:Miaogao_Pagoda_%26_Jade_Spring_Hill_1900.jpg' },
        { t: 'Yuquanshan - montagne de la Source de Jade（1912–1913）', a: 'Passet Stéphane', l: 'CC0', u: 'https://commons.wikimedia.org/wiki/File:Yuquanshan_(%22_montagne_de_la_Source_de_Jade_%22)_-_A68567X.jpg' },
        { t: '《解读光绪重修静明园工程——基于样式雷图档和历史照片的研究》', a: '杨菁、王其亨', l: '《中国园林》2012 年第 11 期（文献）', u: '' }
      ],
      hotspots: [
        { n: '塔刹（覆钵·相轮·宝珠）', p: [0, 37.2, 0], d: '覆钵、五重相轮与宝珠刹尖。' },
        { n: '塔身（八角七层）', p: [0, 20, 0], d: '砖石仿木塔身：转角倚柱、四面券门，逐层收分。' },
        { n: '叠涩腰檐', p: [0, 8, 0], d: '每层叠涩出檐，檐下斗栱带（示意）。' },
        { n: '石砌基座', p: [0, 2.2, 0], d: '石台基与八角须弥座。' }
      ]
    },
    {
      batch: 1,
      id: 'xiangshansi', name: '香山寺', en: 'Xiangshan Temple', garden: '静宜园', gardenId: 'jingyiyuan', modern: '今香山公园',
      status: '现存（2017 年复建开放）', tier: 'C',
      hero: '../assets/restore/renders-c2/xiangshansi-hero.webp',
      render: '../assets/restore/ai/xiangshansi.webp',
      renderThumb: '../assets/restore/ai/xiangshansi-760.webp',
      views: [
        { k: 'hero', label: '主视', src: '../assets/restore/renders-c2/xiangshansi-hero.webp' },
        { k: 'oblique', label: '斜视', src: '../assets/restore/renders-c2/xiangshansi-oblique.webp' },
        { k: 'front', label: '正视', src: '../assets/restore/renders-c2/xiangshansi-front.webp' },
        { k: 'side', label: '侧视', src: '../assets/restore/renders-c2/xiangshansi-side.webp' }
      ],
      model: '../map3d/models/xiangshansi.glb',
      dims: '静宜园二十八景之一；院落坐西朝东依坡而建，复建后 2017 年开放。',
      note: '依 2012 年遗址照片（台地、院墙格局）与 2021 年瞻卜香林阁/复建建筑影像示意：三级台地，山门—天王殿—大雄宝殿（重檐）—后殿及东西配殿，外围院墙与松柏。属 C 级示意，非原构测绘。',
      sources: [
        { t: '香山寺遗址（2012.11）', a: 'Panoramio 贡献者', l: 'CC BY 3.0', u: 'https://commons.wikimedia.org/wiki/File:香山寺遗址_-_Ruins_of_Xiangshan_Temple_-_2012.11_-_panoramio.jpg' },
        { t: '20210504 Zhanboxianglin Ge（2021 复建参照）', a: 'Yumeto', l: 'CC BY-SA 4.0', u: 'https://commons.wikimedia.org/wiki/File:20210504_Zhanboxianglin_Ge.jpg' },
        { t: '《香山静宜园来青轩园林建筑复原设计研究》', a: '葛嘉铭等', l: '《现代园艺》2019 年第 7 期（文献）', u: '' },
        { t: '《香山静宜园洪光寺毗卢圆殿及园林景观复原设计研究》', a: '李松波', l: '《城市建筑》2021 年第 13 期（文献）', u: '' }
      ],
      hotspots: [
        { n: '山门（三开间）', p: [0, 4.6, 24], d: '第一级台地尽端：山门殿，前接踏跺。' },
        { n: '天王殿', p: [0, 6.0, 11], d: '第二级台地正中殿宇。' },
        { n: '大雄宝殿（重檐）', p: [0, 9.2, -5], d: '第三级台地主体建筑，重檐歇山示意。' },
        { n: '后殿与配殿', p: [0, 7.5, -16], d: '中轴后殿与东西配殿围合。' },
        { n: '台地院墙与松柏', p: [0, 2.2, 22], d: '三级台地、外围红墙与松柏。' }
      ]
    },
    {
      batch: 1,
      id: 'enyousi', name: '恩佑寺山门', en: 'Enyou Temple Gate', garden: '畅春园', gardenId: 'changchunyuan', modern: '今北京大学西侧（现存）',
      status: '现存（2021 年公布为北京市文物保护单位）', tier: 'A',
      hero: '../assets/restore/renders-c2/enyousi-hero.webp',
      render: '../assets/restore/ai/enyousi.webp',
      renderThumb: '../assets/restore/ai/enyousi-760.webp',
      views: [
        { k: 'hero', label: '主视', src: '../assets/restore/renders-c2/enyousi-hero.webp' },
        { k: 'oblique', label: '斜视', src: '../assets/restore/renders-c2/enyousi-oblique.webp' },
        { k: 'front', label: '正视', src: '../assets/restore/renders-c2/enyousi-front.webp' },
        { k: 'side', label: '侧视', src: '../assets/restore/renders-c2/enyousi-side.webp' }
      ],
      model: '../map3d/models/enyousi.glb',
      dims: '单开间山门，面阔约 13–14 米（含翼墙，示意），红墙、汉白玉石券脸、黄琉璃顶。',
      note: '依 2024 年现状照片：单开间券门（圆拱接直边）、汉白玉石券脸、石匾、黄琉璃庑殿/歇山顶、正脊吻兽与两侧翼墙。石匾文字与匾额尺寸为示意，未刻字；雍正年间建以奉康熙御容。',
      sources: [
        { t: 'Gate of former Enyou Temple（2024 现状）', a: 'N509FZ', l: 'CC BY-SA 4.0', u: 'https://commons.wikimedia.org/wiki/File:Gate_of_former_Enyou_Temple_(20240722101131).jpg' },
        { t: 'Gate of former Enmu Temple（2024 相邻参照）', a: 'N509FZ', l: 'CC BY-SA 4.0', u: 'https://commons.wikimedia.org/wiki/File:Gate_of_former_Enmu_Temple_(20240722101149).jpg' },
        { t: '《清代畅春园复原及理法探析》', a: '朱强等', l: '《风景园林》2019 年第 2 期（文献）', u: '' },
        { t: '《畅春园西花园布局新探》', a: '鲍润生', l: '《中国园林》2024 年第 7 期（文献）', u: '' }
      ],
      hotspots: [
        { n: '黄琉璃顶与正脊', p: [0, 11.3, 0], d: '黄琉璃曲面屋顶、正脊与吻兽、脊中饰件（示意）。' },
        { n: '石匾', p: [0, 8.7, 5.2], d: '券门上方石匾（示意，未刻字）。' },
        { n: '券门与石券脸', p: [0, 3.4, 5.6], d: '圆拱接直边的一开间券门，汉白玉石券脸。' },
        { n: '红墙与翼墙', p: [5.5, 4, 4.5], d: '红墙墙身与两侧翼墙。' },
        { n: '石台基与踏跺', p: [0, 0.8, 5.4], d: '石台基、四级踏跺。' }
      ]
    }
    ,
    {
      batch: 2, id: 'paiyundian', name: '排云殿', en: 'Hall of Dispelling Clouds', garden: '清漪园', gardenId: 'qingyiyuan', modern: '今颐和园 · 万寿山前山',
      status: '现存（光绪重建）', tier: 'B',
      hero: '../assets/restore/renders-c2/paiyundian-hero.webp',
      render: '../assets/restore/ai/paiyundian.webp',
      renderThumb: '../assets/restore/ai/paiyundian-760.webp',
      views: [
        { k: 'hero', label: '主视', src: '../assets/restore/renders-c2/paiyundian-hero.webp' },
        { k: 'oblique', label: '斜视', src: '../assets/restore/renders-c2/paiyundian-oblique.webp' },
        { k: 'front', label: '正视', src: '../assets/restore/renders-c2/paiyundian-front.webp' },
        { k: 'side', label: '侧视', src: '../assets/restore/renders-c2/paiyundian-side.webp' }
      ],
      model: '../map3d/models/paiyundian.glb',
      dims: '重檐歇山黄琉璃大殿，面阔约 24 米（示意），坐落在万寿山前山石台基上，与佛香阁、大报恩延寿寺共一线中轴。',
      note: '依 1890 年 Photoglob 照片、约 1900 年旧照与 2014 年现状照片：重檐黄琉璃大殿居中，汉白玉石台基、石栏与正面宽阶，东西黄琉璃顶配殿与连接游廊，殿前铜香炉。',
      sources: [
        { t: 'Peking. Summerpalace, Mainbuildings（1890，含排云殿前景）', a: 'Photoglob Co.', l: 'Public domain', u: 'https://commons.wikimedia.org/wiki/File:Peking._Summerpalace,_Mainbuildings_LCCN2017658053.jpg' },
        { t: 'Summer Palace ca 1900（约 1900 旧照）', a: '佚名', l: 'Public domain', u: 'https://commons.wikimedia.org/wiki/File:Summer_Palace_ca_1900.jpg' },
        { t: 'Paiyun Dian (Hall of Dispelling Clouds)（2014 现状）', a: 'Hermann Luyken', l: 'CC0', u: 'https://commons.wikimedia.org/wiki/File:2014.08.27.134552_Paiyun_Dian_(Hall_of_Dispelling_Clouds)_Summer_Palace_Beijing.jpg' },
        { t: '《佛香阁排云殿营缮…》', a: '（文献）', l: '《中国园林》2005 年第 7 期', u: '' }
      ],
      hotspots: [
        { n: '重檐歇山屋顶', p: [0, 16.2, 0], d: '黄琉璃重檐歇山顶，正脊吻兽与翘角。' },
        { n: '排云殿身', p: [0, 10.5, 0], d: '朱红柱枋、隔扇门窗，面阔五开间（示意）。' },
        { n: '石台基与石栏', p: [0, 4.0, 10.5], d: '汉白玉大台基，台顶石栏，正面宽阶上达。' },
        { n: '正面踏跺', p: [0, 1.5, 14.5], d: '中轴宽阶，连接排云门方向。' },
        { n: '东西配殿与游廊', p: [18.5, 7.0, 4.0], d: '两侧黄琉璃配殿与低矮游廊围合。' }
      ]
    },
    {
      batch: 2, id: 'shiqikongqiao', name: '十七孔桥', en: 'Seventeen-Arch Bridge', garden: '清漪园', gardenId: 'qingyiyuan', modern: '今颐和园 · 昆明湖',
      status: '现存', tier: 'B',
      hero: '../assets/restore/renders-c2/shiqikongqiao-hero.webp',
      render: '../assets/restore/ai/shiqikongqiao.webp',
      renderThumb: '../assets/restore/ai/shiqikongqiao-760.webp',
      views: [
        { k: 'hero', label: '主视', src: '../assets/restore/renders-c2/shiqikongqiao-hero.webp' },
        { k: 'oblique', label: '斜视', src: '../assets/restore/renders-c2/shiqikongqiao-oblique.webp' },
        { k: 'front', label: '正视', src: '../assets/restore/renders-c2/shiqikongqiao-front.webp' },
        { k: 'side', label: '侧视', src: '../assets/restore/renders-c2/shiqikongqiao-side.webp' }
      ],
      model: '../map3d/models/shiqikongqiao.glb',
      dims: '石拱桥长约 150 米、宽约 8 米，连昆明湖东堤与南湖岛，因十七孔得名；中央一孔最大。',
      note: '依 1890 年 Photoglob 着色照片与 2014 年现状照片：十七孔自两端向中央渐大，桥面微隆，汉白玉望柱栏板，桥头抱鼓石与引桥；桥孔水中倒影为 AI 复原补充。',
      sources: [
        { t: 'Peking. Summerpalace, 17-Arches Bridge（1890）', a: 'Photoglob Co.', l: 'Public domain', u: 'https://commons.wikimedia.org/wiki/File:Peking._Summerpalace,_17-Arches_Bridge_LCCN2017658058.jpg' },
        { t: 'Kunming Hu 17-Arch Bridge（2014 现状）', a: 'Hermann Luyken', l: 'CC0', u: 'https://commons.wikimedia.org/wiki/File:2014.08.27.131641_Kunming_Hu_17-Arch_Bridge_Foxiang_Ge_Summer_Palace_Beijing.jpg' },
        { t: '《颐和园》公开测绘资料', a: '—', l: '公开资料 / OSM', u: '' }
      ],
      hotspots: [
        { n: '中央桥孔', p: [0, 5.5, 0], d: '十七孔中最大的一孔，位于桥身正中。' },
        { n: '桥面与桥身', p: [0, 8.0, 0], d: '桥面微微隆起，150 米长石拱桥横跨湖面。' },
        { n: '汉白玉望柱栏板', p: [0, 10.0, 4.4], d: '两侧望柱与栏板随桥面起伏。' },
        { n: '桥头与抱鼓石', p: [72, 6.5, 0], d: '桥头引桥与抱鼓石、望柱。' },
        { n: '桥墩与分水尖', p: [44, 3.0, 0], d: '十八座石墩承托十七孔。' }
      ]
    },
    {
      batch: 2, id: 'qinzhengdian', name: '勤政殿', en: 'Qinzheng Hall', garden: '静宜园', gardenId: 'jingyiyuan', modern: '今香山公园',
      status: '现存（2002—2003 年原址复建）', tier: 'C',
      hero: '../assets/restore/renders-c2/qinzhengdian-hero.webp',
      render: '../assets/restore/ai/qinzhengdian.webp',
      renderThumb: '../assets/restore/ai/qinzhengdian-760.webp',
      views: [
        { k: 'hero', label: '主视', src: '../assets/restore/renders-c2/qinzhengdian-hero.webp' },
        { k: 'oblique', label: '斜视', src: '../assets/restore/renders-c2/qinzhengdian-oblique.webp' },
        { k: 'front', label: '正视', src: '../assets/restore/renders-c2/qinzhengdian-front.webp' },
        { k: 'side', label: '侧视', src: '../assets/restore/renders-c2/qinzhengdian-side.webp' }
      ],
      model: '../map3d/models/qinzhengdian.glb',
      dims: '静宜园二十八景之首，乾隆驻跸听政正殿；2002—2003 年原址复建，单檐歇山灰绿瓦。',
      note: '依 2009、2021 年现状照片与文献示意：单檐歇山灰绿瓦大殿居中，朱红柱枋与木格门窗，汉白玉石台基、石栏与踏跺，东西配殿围合，院中古松侧柏与铜鼎。属复建后形制示意（C 级）。',
      sources: [
        { t: '香山勤政殿（2009 现状）', a: 'Charlie fong', l: 'Public domain', u: 'https://commons.wikimedia.org/wiki/File:香山勤政殿.jpg' },
        { t: '20210504 勤政殿（2021 现状）', a: 'Yumeto', l: 'CC BY-SA 4.0', u: 'https://commons.wikimedia.org/wiki/File:20210504_ᡩᠠᠰᠠᠨ_ᡳ_ᡴᡳᠴᡝᡵᡝ_ᡩᡳᠶᠠᠨ_勤政殿.jpg' },
        { t: '《宜静原同明静理，此山近接彼山青——清代皇家园林静宜园、静明园研究》', a: '殷亮', l: '天津大学硕士论文 2006（文献）', u: '' }
      ],
      hotspots: [
        { n: '单檐歇山屋顶', p: [0, 11.8, 0], d: '灰绿瓦歇山顶，正脊与翘角。' },
        { n: '勤政殿身', p: [0, 8.0, 0], d: '朱红柱枋与木格门窗，面阔五开间（示意）。' },
        { n: '石台基与石栏', p: [0, 3.0, 8.5], d: '汉白玉石台基、石栏与正面踏跺。' },
        { n: '东西配殿', p: [15.0, 6.0, 3.5], d: '两侧配殿围合院落。' },
        { n: '院中松柏铜鼎', p: [0, 2.6, 8.0], d: '殿前铜鼎与古松侧柏。' }
      ]
    },
    {
      batch: 2, id: 'enmusi', name: '恩慕寺山门', en: 'Enmu Temple Gate', garden: '畅春园', gardenId: 'changchunyuan', modern: '今北京大学西侧（现存）',
      status: '现存（2021 年公布为北京市文物保护单位）', tier: 'A',
      hero: '../assets/restore/renders-c2/enmusi-hero.webp',
      render: '../assets/restore/ai/enmusi.webp',
      renderThumb: '../assets/restore/ai/enmusi-760.webp',
      views: [
        { k: 'hero', label: '主视', src: '../assets/restore/renders-c2/enmusi-hero.webp' },
        { k: 'oblique', label: '斜视', src: '../assets/restore/renders-c2/enmusi-oblique.webp' },
        { k: 'front', label: '正视', src: '../assets/restore/renders-c2/enmusi-front.webp' },
        { k: 'side', label: '侧视', src: '../assets/restore/renders-c2/enmusi-side.webp' }
      ],
      model: '../map3d/models/enmusi.glb',
      dims: '单开间山门，面阔约 14 米（含翼墙，示意），红墙、汉白玉雕花券脸、素面石匾、黄琉璃顶。',
      note: '乾隆四十二年（1777）建，与恩佑寺山门南北相邻；依 2024 年现状照片：单开间券门（圆拱接直边）、汉白玉雕花石券脸、石匾（示意未刻字）、黄琉璃庑殿顶、两侧红墙翼墙。',
      sources: [
        { t: 'Gate of former Enmu Temple（2024 现状）', a: 'N509FZ', l: 'CC BY-SA 4.0', u: 'https://commons.wikimedia.org/wiki/File:Gate_of_former_Enmu_Temple_(20240722101149).jpg' },
        { t: 'Gate of former Enyou Temple（2024 相邻参照）', a: 'N509FZ', l: 'CC BY-SA 4.0', u: 'https://commons.wikimedia.org/wiki/File:Gate_of_former_Enyou_Temple_(20240722101131).jpg' },
        { t: '《清代畅春园复原及理法探析》', a: '朱强等', l: '《风景园林》2019 年第 2 期（文献）', u: '' }
      ],
      hotspots: [
        { n: '黄琉璃顶与正脊', p: [0, 11.6, 0], d: '黄琉璃曲面屋顶、正脊与吻兽、脊中饰件（示意）。' },
        { n: '石匾', p: [0, 9.1, 5.3], d: '券门上方素面石匾（示意，未刻字）。' },
        { n: '券门与雕花石券脸', p: [0, 3.5, 5.7], d: '一开间券门，汉白玉雕花石券脸。' },
        { n: '红墙与翼墙', p: [6.0, 4.0, 4.5], d: '红墙墙身与两侧翼墙。' },
        { n: '石台基与踏跺', p: [0, 0.8, 5.5], d: '石台基、四级踏跺。' }
      ]
    }
  ]
};
