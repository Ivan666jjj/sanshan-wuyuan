/* 三山五园 · 小批量复原（第一批 4 景）· 数据与依据
 * 渲染与模型：本项目自建（Blender 4.5 + EEVEE），CC BY-SA 4.0
 * 参考影像均来自 Wikimedia Commons，许可证见各条 sources
 */
window.SSWY_RESTORE = {
  updatedAt: '2026-12-25',
  batches: [{ n: 1, label: '第一批 · 四园各一景' }, { n: 2, label: '第二批 · 清漪园 / 静宜园 / 畅春园' }, { n: 3, label: '第三批 · 清漪园 / 静宜园 / 静明园 / 畅春园' }, { n: 4, label: '第四批 · 清漪园 / 静宜园 / 静明园' }, { n: 5, label: '第五批 · 清漪园 / 静明园 / 畅春园' }],
  title: '小批量复原 · 第一至五批',
  intro: '已出五批共 20 景：第一批 佛香阁 / 玉峰塔 / 香山寺 / 恩佑寺山门；第二批 排云殿 / 十七孔桥 / 勤政殿 / 恩慕寺山门；第三批 东宫门 / 见心斋 / 东岳庙 / 九经三事殿；第四批 玉带桥 / 知春亭 / 香山公园东宫门 / 玉泉趵突；第五批 长廊（一段）/ 妙高塔 / 西花园 / 景明楼。流程与圆明园站一致：先考据（公开馆藏影像 + 文献）并记录依据层级，再以 Blender 建模、Cycles 定机位渲染四视图，并标注热点与来源；随后以自建三维模型渲染为基准，用千问生图模型（qwen-image-3.0-pro 图生图）生成写实复原图。非考古测绘，三维体量与 AI 复原图均为示意复原。',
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
    ,
    {
      batch: 3, id: 'donggongmen', name: '东宫门', en: 'East Palace Gate', garden: '清漪园', gardenId: 'qingyiyuan', modern: '今颐和园 · 正门',
      status: '现存（光绪重建）', tier: 'B',
      hero: '../assets/restore/renders-c2/donggongmen-hero.webp',
      render: '../assets/restore/ai/donggongmen.webp',
      renderThumb: '../assets/restore/ai/donggongmen-760.webp',
      views: [
        { k: 'hero', label: '主视', src: '../assets/restore/renders-c2/donggongmen-hero.webp' },
        { k: 'oblique', label: '斜视', src: '../assets/restore/renders-c2/donggongmen-oblique.webp' },
        { k: 'front', label: '正视', src: '../assets/restore/renders-c2/donggongmen-front.webp' },
        { k: 'side', label: '侧视', src: '../assets/restore/renders-c2/donggongmen-side.webp' }
      ],
      model: '../map3d/models/donggongmen.glb',
      dims: '颐和园正门，面阔五间、三明两暗，单檐歇山灰瓦顶黄琉璃剪边，前设汉白玉台基、宽阶与铜狮一对。',
      note: '依 2010、1991 年现状照片与公开资料：五开间单檐歇山门殿，三间开门、两端槛墙木格窗，朱红檐柱与彩画额枋，汉白玉台基宽阶，铜狮立于石须弥座；正中匾额为素面示意（不刻字）。',
      sources: [
        { t: 'Summer palace gate（2010 现状）', a: 'Flickr 贡献者', l: 'CC BY 2.0', u: 'https://commons.wikimedia.org/wiki/File:Summer_palace_gate_(4284075171).jpg' },
        { t: 'Summer Palace（1991 幻灯片，铜狮与檐口细节）', a: 'WorldHistoryPics', l: 'CC0', u: 'https://commons.wikimedia.org/wiki/File:Summer_Palace_(9864423784).jpg' },
        { t: '《颐和园东宫门》公开资料', a: '—', l: '公开资料 / 现场照片', u: '' }
      ],
      hotspots: [
        { n: '歇山灰瓦屋顶', p: [0, 11.0, 0], d: '单檐歇山灰瓦顶，黄琉璃正脊与剪边。' },
        { n: '三明两暗门洞', p: [0, 6.2, 7.4], d: '中间三间为门洞，两端开间设槛墙木格窗。' },
        { n: '正中素面匾额', p: [0, 7.0, 8.8], d: '檐下正中匾额（示意，不刻字）。' },
        { n: '铜狮一对', p: [8.5, 3.2, 9.2], d: '门前铜狮立于石须弥座。' },
        { n: '汉白玉台基与踏跺', p: [0, 1.1, 9.4], d: '石台基与六步宽阶。' }
      ]
    },
    {
      batch: 3, id: 'jianxinzhai', name: '见心斋', en: 'Jianxinzhai', garden: '静宜园', gardenId: 'jingyiyuan', modern: '今香山公园',
      status: '现存（静宜园少数幸存建筑群之一）', tier: 'B',
      hero: '../assets/restore/renders-c2/jianxinzhai-hero.webp',
      render: '../assets/restore/ai/jianxinzhai.webp',
      renderThumb: '../assets/restore/ai/jianxinzhai-760.webp',
      views: [
        { k: 'hero', label: '主视', src: '../assets/restore/renders-c2/jianxinzhai-hero.webp' },
        { k: 'oblique', label: '斜视', src: '../assets/restore/renders-c2/jianxinzhai-oblique.webp' },
        { k: 'front', label: '正视', src: '../assets/restore/renders-c2/jianxinzhai-front.webp' },
        { k: 'side', label: '侧视', src: '../assets/restore/renders-c2/jianxinzhai-side.webp' }
      ],
      model: '../map3d/models/jianxinzhai.glb',
      dims: '正殿三开间临半圆水池，半圆回廊环抱池水，后侧重檐小楼与叠石假山。',
      note: '依 2012 年现状照片重建：正殿（灰瓦红柱格扇）面池而立，半圆形石砌水池与半圆形回廊（红柱、灰瓦廊顶、红栏板）环抱，右后重檐两层小楼（听松楼示意），右侧叠石假山与松柏。',
      sources: [
        { t: '见心斋 - Jianxin Hall（2012 现状）', a: 'Panoramio 贡献者', l: 'CC BY 3.0', u: 'https://commons.wikimedia.org/wiki/File:见心斋_-_Jianxin_Hall_-_2012.11_-_panoramio.jpg' },
        { t: '《宜静原同明静理，此山近接彼山青——清代皇家园林静宜园、静明园研究》', a: '殷亮', l: '天津大学硕士论文 2006（文献）', u: '' }
      ],
      hotspots: [
        { n: '灰瓦正殿', p: [0, 6.5, -3], d: '三开间灰瓦正殿，朱红柱枋与木格窗，面池而立。' },
        { n: '半圆水池', p: [0, 1.0, 7], d: '正殿前半月形石砌水池，池水反照廊影。' },
        { n: '半圆回廊', p: [0, 3.5, 14], d: '半圆形回廊：红柱、灰瓦廊顶、红栏板。' },
        { n: '重檐小楼', p: [10.5, 7.0, -9], d: '右后侧重檐两层小楼（听松楼示意）。' },
        { n: '叠石假山与松柏', p: [13.5, 2.2, 6], d: '右侧假山叠石与古松侧柏。' }
      ]
    },
    {
      batch: 3, id: 'temple', name: '东岳庙', en: 'Dongyue Temple', garden: '静明园', gardenId: 'jingmingyuan', modern: '玉泉山东麓（原构无存）',
      status: '已毁 · 位置示意', tier: 'C',
      hero: '../assets/restore/renders-c2/temple-hero.webp',
      render: '../assets/restore/ai/temple.webp',
      renderThumb: '../assets/restore/ai/temple-760.webp',
      views: [
        { k: 'hero', label: '主视', src: '../assets/restore/renders-c2/temple-hero.webp' },
        { k: 'oblique', label: '斜视', src: '../assets/restore/renders-c2/temple-oblique.webp' },
        { k: 'front', label: '正视', src: '../assets/restore/renders-c2/temple-front.webp' },
        { k: 'side', label: '侧视', src: '../assets/restore/renders-c2/temple-side.webp' }
      ],
      model: '../map3d/models/temple.glb',
      dims: '石台地上的佛寺院落：中轴山门与单檐歇山正殿，东西配殿与院墙，院中松柏与铜鼎。',
      note: '东岳庙在玉泉山东麓，原构无存；依 20 世纪初玉泉山旧影（亜細亜大観、赖阿芳、拉里贝）与 2020 年远景照片，按清代寺宇常见格局示意：石台地、山门、正殿、配殿、院墙、松柏。属 C 级推断复原。',
      sources: [
        { t: 'Jade Spring Hill2020（玉泉山远景）', a: 'Charlie fong', l: 'CC BY-SA 4.0', u: 'https://commons.wikimedia.org/wiki/File:Jade_Spring_Hill2020.jpg' },
        { t: '亜細亜大観 02 101「玉泉山」（20 世纪初）', a: '亜細亜大観（黑龙会）', l: 'Public domain', u: 'https://commons.wikimedia.org/wiki/File:亜細亜大観_02_101_%22玉泉山%22.jpg' },
        { t: '玉泉山右便白塔（约 1879）', a: 'Lai Afong（赖阿芳）', l: 'Public domain', u: 'https://commons.wikimedia.org/wiki/File:玉泉山右便白塔.jpg' },
        { t: '《解读光绪重修静明园工程——基于样式雷图档和历史照片的研究》', a: '杨菁、王其亨', l: '《中国园林》2012 年第 11 期（文献）', u: '' }
      ],
      hotspots: [
        { n: '山门', p: [0, 4.6, 14], d: '中轴前段山门殿，前接踏跺。' },
        { n: '正殿（单檐歇山）', p: [0, 8.0, 2], d: '石台地中轴正殿，灰瓦单檐歇山。' },
        { n: '东西配殿與院墙', p: [12, 5.0, 5], d: '两厢配殿与院墙围合。' },
        { n: '松柏与铜鼎', p: [0, 2.8, 7], d: '院中古松侧柏与铜鼎。' }
      ]
    },
    {
      batch: 3, id: 'jiujingsanshi', name: '九经三事殿', en: 'Jiujing Sanshi Hall', garden: '畅春园', gardenId: 'changchunyuan', modern: '今北京大学西侧（无地面遗存）',
      status: '已毁 · 位置示意', tier: 'C',
      hero: '../assets/restore/renders-c2/jiujingsanshi-hero.webp',
      render: '../assets/restore/ai/jiujingsanshi.webp',
      renderThumb: '../assets/restore/ai/jiujingsanshi-760.webp',
      views: [
        { k: 'hero', label: '主视', src: '../assets/restore/renders-c2/jiujingsanshi-hero.webp' },
        { k: 'oblique', label: '斜视', src: '../assets/restore/renders-c2/jiujingsanshi-oblique.webp' },
        { k: 'front', label: '正视', src: '../assets/restore/renders-c2/jiujingsanshi-front.webp' },
        { k: 'side', label: '侧视', src: '../assets/restore/renders-c2/jiujingsanshi-side.webp' }
      ],
      model: '../map3d/models/jiujingsanshi.glb',
      dims: '畅春园中路正殿，康熙听政理事之所；无地面遗存，位置与体量据文献图档推定。',
      note: '依《清代畅春园复原及理法探析》等文献与清代三山五园位置图示意：中轴山门—正殿—东西配殿—院墙，朴素灰瓦、素木朱柱、石台基石栏，殿前铜鼎与松柏；康熙早期御苑不事雕华的气质。属 C 级示意。',
      sources: [
        { t: 'Qing dynasty imperial gardens in Peking（清代三山五园位置图）', a: 'kallgan', l: 'CC BY-SA 3.0', u: 'https://commons.wikimedia.org/wiki/File:Qing_dynasty_imperial_gardens_in_Peking.jpg' },
        { t: '《清代畅春园复原及理法探析》', a: '朱强等', l: '《风景园林》2019 年第 2 期（文献）', u: '' },
        { t: '《畅春园西花园布局新探》', a: '鲍润生', l: '《中国园林》2024 年第 7 期（文献）', u: '' }
      ],
      hotspots: [
        { n: '九经三事殿（正殿）', p: [0, 9.0, 2], d: '单檐歇山灰瓦正殿，素木朱柱、朴素彩画。' },
        { n: '山门', p: [0, 4.4, 20], d: '中轴前段山门。' },
        { n: '东西配殿', p: [15, 5.2, 4], d: '两厢配殿与院墙围合。' },
        { n: '院墙与松柏', p: [0, 2.2, 15], d: '红墙院落与古松侧柏。' },
        { n: '殿前铜鼎', p: [0, 3.0, 6], d: '石台基前铜鼎。' }
      ]
    }
    ,
    {
      batch: 4, id: 'yudaiqiao', name: '玉带桥', en: 'Jade Belt Bridge', garden: '清漪园', gardenId: 'qingyiyuan', modern: '今颐和园 · 西堤',
      status: '现存（光绪重建）', tier: 'B',
      hero: '../assets/restore/renders-c2/yudaiqiao-hero.webp',
      render: '../assets/restore/ai/yudaiqiao.webp',
      renderThumb: '../assets/restore/ai/yudaiqiao-760.webp',
      views: [
        { k: 'hero', label: '主视', src: '../assets/restore/renders-c2/yudaiqiao-hero.webp' },
        { k: 'oblique', label: '斜视', src: '../assets/restore/renders-c2/yudaiqiao-oblique.webp' },
        { k: 'front', label: '正视', src: '../assets/restore/renders-c2/yudaiqiao-front.webp' },
        { k: 'side', label: '侧视', src: '../assets/restore/renders-c2/yudaiqiao-side.webp' }
      ],
      model: '../map3d/models/yudaiqiao.glb',
      dims: '西堤六桥之一，单孔高拱汉白玉石桥，桥身高耸如玉带，两侧汉白玉望柱栏板。',
      note: '依 1879 年赖阿芳照片与 2021 年现状照片：单孔高拱石桥，桥面陡峭起拱，汉白玉雕栏望柱，桥台与水面倒影；属清漪园西堤标志景观。',
      sources: [
        { t: 'Jade Belt Bridge（约 1879）', a: 'Lai Afong（赖阿芳）', l: 'Public domain', u: 'https://commons.wikimedia.org/wiki/File:Jade_Belt_Bridge.jpg' },
        { t: 'Jade Belt Bridge, Summer Palace（2021 现状）', a: '钉钉', l: 'CC BY-SA 4.0', u: 'https://commons.wikimedia.org/wiki/File:Jade_Belt_Bridge,_Summer_Palace.jpg' },
        { t: '《颐和园》公开资料', a: '—', l: '公开资料', u: '' }
      ],
      hotspots: [
        { n: '拱顶桥面', p: [0, 12.0, 0], d: '单孔高拱，桥面在中央隆起如玉带。' },
        { n: '单孔桥洞', p: [0, 4.0, 0], d: '圆拱桥孔，倒映水面。' },
        { n: '汉白玉望柱栏板', p: [0, 13.0, 3.5], d: '两侧望柱与栏板随桥面陡升。' },
        { n: '桥台与引桥', p: [16, 2.0, 0], d: '两端石砌桥台与引桥。' }
      ]
    },
    {
      batch: 4, id: 'zhichunting', name: '知春亭', en: 'Pavilion of Heralding Spring', garden: '清漪园', gardenId: 'qingyiyuan', modern: '今颐和园 · 昆明湖东岸',
      status: '现存（光绪重建）', tier: 'B',
      hero: '../assets/restore/renders-c2/zhichunting-hero.webp',
      render: '../assets/restore/ai/zhichunting.webp',
      renderThumb: '../assets/restore/ai/zhichunting-760.webp',
      views: [
        { k: 'hero', label: '主视', src: '../assets/restore/renders-c2/zhichunting-hero.webp' },
        { k: 'oblique', label: '斜视', src: '../assets/restore/renders-c2/zhichunting-oblique.webp' },
        { k: 'front', label: '正视', src: '../assets/restore/renders-c2/zhichunting-front.webp' },
        { k: 'side', label: '侧视', src: '../assets/restore/renders-c2/zhichunting-side.webp' }
      ],
      model: '../map3d/models/zhichunting.glb',
      dims: '湖中小岛上的重檐四角攒尖方亭，黄琉璃瓦顶与宝顶、朱红柱枋、石台基金栏，石桥连岸。',
      note: '依 1902 年旧照与 2010 年现状照片：重檐方形攒尖亭立于湖中小岛，岛上叠石与垂柳，石栏环绕，石桥连东岸；为昆明湖东岸标志景点。',
      sources: [
        { t: 'Sommerpalast 1902（1902 旧照）', a: 'Lichtdruck M. Glückstadt & Münden', l: 'Public domain', u: 'https://commons.wikimedia.org/wiki/File:Sommerpalast_1902.jpg' },
        { t: '2010 CHINE (4563543015)（2010 现状）', a: 'Flickr 贡献者', l: 'CC BY 2.0', u: 'https://commons.wikimedia.org/wiki/File:2010_CHINE_(4563543015).jpg' },
        { t: '《颐和园》公开资料', a: '—', l: '公开资料', u: '' }
      ],
      hotspots: [
        { n: '重檐攒尖亭', p: [0, 11.0, 2], d: '重檐四角攒尖方亭，黄琉璃瓦顶、朱红柱枋。' },
        { n: '宝顶', p: [0, 14.5, 2], d: '铜鎏金宝顶。' },
        { n: '亭基与石栏', p: [0, 2.2, 2], d: '石台基与汉白玉石栏。' },
        { n: '小岛叠石', p: [5, 1.6, 7], d: '湖中小岛与叠石。' },
        { n: '连岸石桥', p: [-14, 1.5, 0], d: '石桥连接湖东岸。' }
      ]
    },
    {
      batch: 4, id: 'xiangshangate', name: '香山公园东宫门', en: 'East Gate of Fragrant Hills Park', garden: '静宜园', gardenId: 'jingyiyuan', modern: '今香山公园正门',
      status: '现存（公园门殿）', tier: 'B',
      hero: '../assets/restore/renders-c2/xiangshangate-hero.webp',
      render: '../assets/restore/ai/xiangshangate.webp',
      renderThumb: '../assets/restore/ai/xiangshangate-760.webp',
      views: [
        { k: 'hero', label: '主视', src: '../assets/restore/renders-c2/xiangshangate-hero.webp' },
        { k: 'oblique', label: '斜视', src: '../assets/restore/renders-c2/xiangshangate-oblique.webp' },
        { k: 'front', label: '正视', src: '../assets/restore/renders-c2/xiangshangate-front.webp' },
        { k: 'side', label: '侧视', src: '../assets/restore/renders-c2/xiangshangate-side.webp' }
      ],
      model: '../map3d/models/xiangshangate.glb',
      dims: '五开间单檐歇山灰瓦门殿，三明两暗，石台基宽阶，门前石狮一对，背倚香山。',
      note: '依 2025 年现状照片：五开间单檐歇山灰瓦门殿，三间开门、两端槛墙木格窗，朱红檐柱与彩画额枋，门前石狮一对，红墙翼墙，背后香山苍松；门额题字为示意（不刻字）。',
      sources: [
        { t: 'Fragrant Hills Park East Palace Gate（2025 现状）', a: '颐园居', l: 'CC BY-SA 4.0', u: 'https://commons.wikimedia.org/wiki/File:Fragrant_Hills_Park_East_Palace_Gate_20251121.jpg' },
        { t: '《香山公园》公开资料', a: '—', l: '公开资料', u: '' }
      ],
      hotspots: [
        { n: '歇山灰瓦屋顶', p: [0, 8.4, 0], d: '五开间单檐歇山灰瓦顶。' },
        { n: '三明两暗', p: [0, 5.0, 6.2], d: '中间三间为门洞，两端槛墙木格窗。' },
        { n: '石狮一对', p: [6.8, 2.5, 7.4], d: '门前石狮立于石座。' },
        { n: '石台基与踏跺', p: [0, 1.0, 7.3], d: '汉白玉石台基与宽阶。' },
        { n: '红墙与松柏', p: [10, 4.0, 3.5], d: '两侧红墙翼墙与背后香山松柏。' }
      ]
    },
    {
      batch: 4, id: 'yuquanbaotu', name: '玉泉趵突', en: 'Jade Spring', garden: '静明园', gardenId: 'jingmingyuan', modern: '玉泉山麓（原构无存）',
      status: '已毁 · 位置示意', tier: 'C',
      hero: '../assets/restore/renders-c2/yuquanbaotu-hero.webp',
      render: '../assets/restore/ai/yuquanbaotu.webp',
      renderThumb: '../assets/restore/ai/yuquanbaotu-760.webp',
      views: [
        { k: 'hero', label: '主视', src: '../assets/restore/renders-c2/yuquanbaotu-hero.webp' },
        { k: 'oblique', label: '斜视', src: '../assets/restore/renders-c2/yuquanbaotu-oblique.webp' },
        { k: 'front', label: '正视', src: '../assets/restore/renders-c2/yuquanbaotu-front.webp' },
        { k: 'side', label: '侧视', src: '../assets/restore/renders-c2/yuquanbaotu-side.webp' }
      ],
      model: '../map3d/models/yuquanbaotu.glb',
      dims: '燕京八景之一，乾隆题「天下第一泉」；汉白玉方池、泉眼与碑亭示意。',
      note: '依文献与玉泉山旧影示意：汉白玉方池石栏，池心泉眼涌水；池北重檐碑亭，内立素面石碑；池畔松柏叠石；位置据文献与湖岸关系示意，属 C 级推断复原。',
      sources: [
        { t: '亜細亜大観 02 101「玉泉山」（20 世纪初）', a: '亜細亜大観（黑龙会）', l: 'Public domain', u: 'https://commons.wikimedia.org/wiki/File:亜細亜大観_02_101_%22玉泉山%22.jpg' },
        { t: 'Jade Spring Hill2020（2020 远景）', a: 'Charlie fong', l: 'CC BY-SA 4.0', u: 'https://commons.wikimedia.org/wiki/File:Jade_Spring_Hill2020.jpg' },
        { t: '《日下旧闻考》相关记载（转引）', a: '—', l: '文献', u: '' }
      ],
      hotspots: [
        { n: '汉白玉方池', p: [0, 1.2, 0.5], d: '方池石栏与池水。' },
        { n: '泉眼', p: [0, 1.4, 0], d: '池心泉眼涌水（趵突）。' },
        { n: '碑亭', p: [0, 6.4, -5.0], d: '池北重檐方亭，红柱琉璃瓦。' },
        { n: '素面石碑', p: [0, 3.0, -5.0], d: '碑亭内石碑（示意，不刻字）。' },
        { n: '松柏叠石', p: [8, 2.2, 5.0], d: '池畔松柏与叠石。' }
      ]
    },
    {
      batch: 5, id: 'changlang', name: '长廊（一段）', en: 'Long Corridor (segment)', garden: '清漪园', gardenId: 'qingyiyuan', modern: '今颐和园 · 万寿山前山',
      status: '现存（光绪重建）', tier: 'B',
      hero: '../assets/restore/renders-c2/changlang-hero.webp',
      render: '../assets/restore/ai/changlang.webp',
      renderThumb: '../assets/restore/ai/changlang-760.webp',
      views: [
        { k: 'hero', label: '主视', src: '../assets/restore/renders-c2/changlang-hero.webp' },
        { k: 'oblique', label: '斜视', src: '../assets/restore/renders-c2/changlang-oblique.webp' },
        { k: 'front', label: '正视', src: '../assets/restore/renders-c2/changlang-front.webp' },
        { k: 'side', label: '侧视', src: '../assets/restore/renders-c2/changlang-side.webp' }
      ],
      model: '../map3d/models/changlang.glb',
      dims: '长廊东起邀月门、西至石丈亭，共 273 间；本段取 14 间示意：灰瓦卷棚顶、彩画额枋、朱红柱枋与坐凳栏杆。',
      note: '依 2021 年现状照片与公开资料：廊柱成排、彩画额枋（绿蓝金）、灰瓦卷棚廊顶、临湖石基与坐凳栏杆；本模型仅取一段示意，整体长廊需按 273 间延续。',
      sources: [
        { t: 'Long Corridor, Summer Palace（2021 现状）', a: '钉钉', l: 'CC BY-SA 4.0', u: 'https://commons.wikimedia.org/wiki/File:Long_Corridor,_Summer_Palace.jpg' },
        { t: '《颐和园》公开资料', a: '—', l: '公开资料', u: '' }
      ],
      hotspots: [
        { n: '彩画额枋', p: [0, 5.2, 3.4], d: '绿蓝金彩画额枋与金饰。' },
        { n: '朱红廊柱', p: [0, 3.0, 2.4], d: '成排朱红廊柱（14 间）。' },
        { n: '坐凳栏杆', p: [0, 1.2, 2.4], d: '临湖坐凳栏杆。' },
        { n: '灰瓦卷棚顶', p: [0, 7.0, 0], d: '灰瓦卷棚廊顶。' },
        { n: '廊端垂柳', p: [31, 3.0, 2.0], d: '廊端湖岸垂柳。' }
      ]
    },
    {
      batch: 5, id: 'miaogaota', name: '妙高塔', en: 'Miaogao Pagoda', garden: '静明园', gardenId: 'jingmingyuan', modern: '玉泉山（不对外开放）',
      status: '现存', tier: 'B',
      hero: '../assets/restore/renders-c2/miaogaota-hero.webp',
      render: '../assets/restore/ai/miaogaota.webp',
      renderThumb: '../assets/restore/ai/miaogaota-760.webp',
      views: [
        { k: 'hero', label: '主视', src: '../assets/restore/renders-c2/miaogaota-hero.webp' },
        { k: 'oblique', label: '斜视', src: '../assets/restore/renders-c2/miaogaota-oblique.webp' },
        { k: 'front', label: '正视', src: '../assets/restore/renders-c2/miaogaota-front.webp' },
        { k: 'side', label: '侧视', src: '../assets/restore/renders-c2/miaogaota-side.webp' }
      ],
      model: '../map3d/models/miaogaota.glb',
      dims: '金刚宝座塔：方形高台座（四面券龛）上立五塔（中央一塔、四角四塔），玉泉山北麓。',
      note: '依 1904–1910 年拉里贝照片与 2020 年远景照片：方形高台座、四面券龛，座上五座小塔，中央最高、四角四座；塔刹金色。属依据同时期影像与现存塔形的示意复原。',
      sources: [
        { t: 'Miaogao Pagoda & Jade Spring Hill（1904–1910）', a: 'Firmin Laribe（菲尔曼·拉里贝）', l: 'Public domain', u: 'https://commons.wikimedia.org/wiki/File:Miaogao_Pagoda_%26_Jade_Spring_Hill_1900.jpg' },
        { t: 'Jade Spring Hill2020（2020 远景）', a: 'Charlie fong', l: 'CC BY-SA 4.0', u: 'https://commons.wikimedia.org/wiki/File:Jade_Spring_Hill2020.jpg' },
        { t: '《解读光绪重修静明园工程》', a: '杨菁、王其亨', l: '《中国园林》2012 年第 11 期（文献）', u: '' }
      ],
      hotspots: [
        { n: '金刚宝座', p: [0, 5.0, 6.2], d: '方形高台座，收分两层。' },
        { n: '券龛', p: [0, 4.2, 5.2], d: '四面券龛（暗）。' },
        { n: '中央主塔', p: [0, 17.0, 0], d: '座上中央主塔，四层出檐。' },
        { n: '四角小塔', p: [5.5, 14.0, 5.5], d: '四角四座小塔，各两层。' },
        { n: '塔刹', p: [0, 21.6, 0], d: '金色塔刹。' }
      ]
    },
    {
      batch: 5, id: 'xihuayuan', name: '西花园', en: 'West Garden of Changchun Yuan', garden: '畅春园', gardenId: 'changchunyuan', modern: '今海淀公园一带',
      status: '已毁 · 今海淀公园', tier: 'C',
      hero: '../assets/restore/renders-c2/xihuayuan-hero.webp',
      render: '../assets/restore/ai/xihuayuan.webp',
      renderThumb: '../assets/restore/ai/xihuayuan-760.webp',
      views: [
        { k: 'hero', label: '主视', src: '../assets/restore/renders-c2/xihuayuan-hero.webp' },
        { k: 'oblique', label: '斜视', src: '../assets/restore/renders-c2/xihuayuan-oblique.webp' },
        { k: 'front', label: '正视', src: '../assets/restore/renders-c2/xihuayuan-front.webp' },
        { k: 'side', label: '侧视', src: '../assets/restore/renders-c2/xihuayuan-side.webp' }
      ],
      model: '../map3d/models/xihuayuan.glb',
      dims: '畅春园附属园林，今海淀公园一带；湖池、水榭、曲桥与柳岸示意。',
      note: '依《畅春园西花园布局新探》《清代西花园盛期历史风貌考证》等文献与清代三山五园位置图示意：湖池居中，北岸临湖水榭，曲桥跨水，岸柳松柏与叠石；属 C 级示意，非原构实测。',
      sources: [
        { t: '《畅春园西花园布局新探》', a: '鲍润生', l: '《中国园林》2024 年第 7 期（文献）', u: '' },
        { t: '《清代西花园盛期历史风貌考证》', a: '王子龙等', l: '《北京农学院学报》2026 年第 2 期（文献）', u: '' },
        { t: 'Qing dynasty imperial gardens in Peking（清代三山五园位置图）', a: 'kallgan', l: 'CC BY-SA 3.0', u: 'https://commons.wikimedia.org/wiki/File:Qing_dynasty_imperial_gardens_in_Peking.jpg' }
      ],
      hotspots: [
        { n: '湖池', p: [0, 0.6, 0], d: '西花园中心水面。' },
        { n: '临湖水榭', p: [0, 5.0, 9.0], d: '北岸临湖方亭水榭（红柱灰瓦）。' },
        { n: '曲桥', p: [0, 1.2, 2.0], d: '跨水曲桥（红栏杆白桥面）。' },
        { n: '柳岸松柏', p: [12, 3.0, 8.0], d: '岸柳、松柏与叠石。' }
      ]
    },
    {
      batch: 5, id: 'jingminglou', name: '景明楼', en: 'Pavilion of Bright Scenery', garden: '清漪园', gardenId: 'qingyiyuan', modern: '今颐和园 · 西堤',
      status: '现存（现代重建）', tier: 'C',
      hero: '../assets/restore/renders-c2/jingminglou-hero.webp',
      render: '../assets/restore/ai/jingminglou.webp',
      renderThumb: '../assets/restore/ai/jingminglou-760.webp',
      views: [
        { k: 'hero', label: '主视', src: '../assets/restore/renders-c2/jingminglou-hero.webp' },
        { k: 'oblique', label: '斜视', src: '../assets/restore/renders-c2/jingminglou-oblique.webp' },
        { k: 'front', label: '正视', src: '../assets/restore/renders-c2/jingminglou-front.webp' },
        { k: 'side', label: '侧视', src: '../assets/restore/renders-c2/jingminglou-side.webp' }
      ],
      model: '../map3d/models/jingminglou.glb',
      dims: '西堤景明楼：清乾隆时仿岳阳楼建，1860 毁，1990 年代于西堤重建（两层临湖楼阁示意）。',
      note: '依 2006 年现状照片与公开资料示意：两层楼阁临湖而立，灰瓦重檐、朱红柱枋、石台基石栏，两侧垂柳；属现代重建参照（C 级），非乾隆原构。',
      sources: [
        { t: 'Pavilion of Bright Scenery（2006 现状）', a: 'Wikimedia Commons 贡献者', l: 'CC BY-SA 3.0', u: 'https://commons.wikimedia.org/wiki/File:Pavilion_of_Bright_Scenery_2006.jpg' },
        { t: '《颐和园》公开资料', a: '—', l: '公开资料', u: '' }
      ],
      hotspots: [
        { n: '重檐楼阁', p: [0, 9.0, 0], d: '两层临湖楼阁，灰瓦重檐。' },
        { n: '上层楼身', p: [0, 7.0, 0], d: '上层三开间楼身。' },
        { n: '石台基石栏', p: [0, 1.5, 6.0], d: '石台基与汉白玉石栏。' },
        { n: '临湖石栏', p: [0, 0.8, 7.5], d: '临湖石栏与湖面。' },
        { n: '柳岸', p: [10, 3.0, 4.0], d: '西堤垂柳。' }
      ]
    }
  ]
};
