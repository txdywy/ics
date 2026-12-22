const hasDocument = typeof document !== 'undefined';

// ---------- Mascots ----------
// Original chibi characters, one per theme, each a nod to a calendar's world
// without copying any official artwork. They live once in an inline SVG
// sprite; every avatar on the page is a two-element <svg><use> clone.
const INK = '#4a3226';
export const MASCOT_INK = INK;
const face = (y, gap = 13, blush = '#ffadc2') => `
  <ellipse cx="${60 - gap}" cy="${y}" rx="4.4" ry="5.4" fill="${INK}" stroke="none"/>
  <ellipse cx="${60 + gap}" cy="${y}" rx="4.4" ry="5.4" fill="${INK}" stroke="none"/>
  <circle cx="${61.6 - gap}" cy="${y - 2}" r="1.6" fill="#fff" stroke="none"/>
  <circle cx="${61.6 + gap}" cy="${y - 2}" r="1.6" fill="#fff" stroke="none"/>
  <ellipse cx="${60 - gap - 10}" cy="${y + 9}" rx="6.5" ry="3.6" fill="${blush}" stroke="none" opacity=".85"/>
  <ellipse cx="${60 + gap + 10}" cy="${y + 9}" rx="6.5" ry="3.6" fill="${blush}" stroke="none" opacity=".85"/>
  <path d="M55 ${y + 8} q2.5 3.5 5 0 q2.5 3.5 5 0" fill="none" stroke-width="2.6"/>`;
const sparkle = (x, y, s, color) =>
  `<path d="M${x} ${y - s} L${x + s * 0.28} ${y - s * 0.28} L${x + s} ${y} L${x + s * 0.28} ${y + s * 0.28} L${x} ${y + s} L${x - s * 0.28} ${y + s * 0.28} L${x - s} ${y} L${x - s * 0.28} ${y - s * 0.28}Z" fill="${color}" stroke="none"/>`;

// A small original carrot; (x, y) shifts it, s scales it, flip mirrors it.
const carrot = (x, y, s = 1, flip = '') => `<g transform="translate(${x} ${y})${flip ? ` translate(${36 * s} 0) ${flip}` : ''} scale(${s})">
    <path d="M31 23 C29 13 33 8 37 10 C38 16 35 21 31 23Z" fill="#5cbf5a"/>
    <path d="M33 25 C38 16 46 15 47 19 C44 25 38 27 33 25Z" fill="#7fd36b"/>
    <path d="M23 23 C29 17 38 22 37 29 L17 49 C14 52 10 49 12 46Z" fill="#ff8a2a"/>
    <path d="M22 33 l4 3 M19 40 l3 2" fill="none" stroke-width="2"/>
  </g>`;

export const MASCOTS = {
  dango: {
    name: '团团', theme: '软萌团子',
    lines: ['软乎乎地订阅一下？', '今天也要好好吃饭哦', '纪念日到了我会冒出来提醒你！', '戳我也不会变扁的～'],
    art: `<circle cx="38" cy="42" r="11" fill="#fff"/><circle cx="82" cy="42" r="11" fill="#fff"/>
      <circle cx="38" cy="42" r="5" fill="#ffc7d6" stroke="none"/><circle cx="82" cy="42" r="5" fill="#ffc7d6" stroke="none"/>
      <path d="M18 80 C18 50 36 36 60 36 C84 36 102 50 102 80 C102 102 86 110 60 110 C34 110 18 102 18 80Z" fill="#fff"/>
      <path d="M60 36 C59 28 61 22 64 18" fill="none"/>
      <path d="M63 21 C69 12 80 11 84 15 C80 22 70 25 63 21Z" fill="#9ad986"/>
      ${face(74)}`,
  },
  bunny: {
    name: '蝶结兔', theme: '蝴蝶结甜心',
    lines: ['蝴蝶结系好啦，出发！', '生日要一起过呀', '把可爱装进日历里～', '今天的心情是草莓味的'],
    art: `<path d="M42 50 C30 32 30 6 42 6 C54 6 56 30 54 50Z" fill="#fff"/>
      <path d="M66 50 C64 30 66 6 78 6 C90 6 90 32 78 50Z" fill="#fff"/>
      <path d="M43 44 C37 30 38 14 42 14 C47 14 48 30 48 44Z" fill="#ffc7d6" stroke="none"/>
      <path d="M72 44 C72 30 73 14 78 14 C82 14 83 30 77 44Z" fill="#ffc7d6" stroke="none"/>
      <ellipse cx="60" cy="78" rx="40" ry="32" fill="#fff"/>
      <path d="M84 40 C72 26 62 34 67 45 C70 52 79 48 84 40Z" fill="#e0464f"/>
      <path d="M84 40 C96 26 106 34 101 45 C98 52 89 48 84 40Z" fill="#e0464f"/>
      <circle cx="84" cy="40" r="5" fill="#ff7a84"/>
      ${face(78, 14)}
      <ellipse cx="60" cy="85" rx="3.4" ry="2.4" fill="#ff8fa8" stroke="none"/>`,
  },
  owl: {
    name: '咕咕博士', theme: '魔法学院',
    lines: ['咕咕，猫头鹰邮差来送信啦', '魔杖一挥，日期记牢', '今晚也有星星作伴', '入学通知书？不，是纪念日提醒！'],
    art: `<ellipse cx="60" cy="80" rx="36" ry="31" fill="#c08f61"/>
      <path d="M26 76 C16 88 22 102 34 104" fill="#a8774b"/><path d="M94 76 C104 88 98 102 86 104" fill="#a8774b"/>
      <ellipse cx="60" cy="92" rx="20" ry="16" fill="#f6e3c4" stroke="none"/>
      <path d="M52 90 l3 3 l3 -3 M62 90 l3 3 l3 -3 M57 98 l3 3 l3 -3" fill="none" stroke-width="2"/>
      <circle cx="46" cy="72" r="11.5" fill="#fff"/><circle cx="74" cy="72" r="11.5" fill="#fff"/>
      <path d="M57.5 70 q2.5 -3 5 0" fill="none"/>
      <circle cx="47" cy="73" r="5" fill="${INK}" stroke="none"/><circle cx="73" cy="73" r="5" fill="${INK}" stroke="none"/>
      <circle cx="48.6" cy="71" r="1.7" fill="#fff" stroke="none"/><circle cx="74.6" cy="71" r="1.7" fill="#fff" stroke="none"/>
      <path d="M55.5 82 L64.5 82 L60 90Z" fill="#f2b13c"/>
      <path d="M32 52 L60 6 L88 52Z" fill="#5b45a8"/>
      <ellipse cx="60" cy="52" rx="34" ry="7" fill="#4a3891"/>
      ${sparkle(62, 30, 7, '#ffd75e')}`,
  },
  star: {
    name: '星星仔', theme: '星海冒险',
    lines: ['旅行者，生日别错过！', '每一位伙伴的生日我都记着', '今天也闪闪发光', '前方发现纪念日宝箱！'],
    art: `<ellipse cx="60" cy="9" rx="15" ry="4.5" fill="none" stroke="#17917f" stroke-width="3.4"/>
      <path d="M60 18 L75.3 41 L101.8 48.4 L84.7 70 L85.9 99 L60 88 L34.1 99 L35.3 70 L18.2 48.4 L44.7 41Z" fill="#ffd75e" stroke-width="3.6"/>
      <path d="M44.7 41 L60 18 L75.3 41" fill="none" stroke="#fff6c9" stroke-width="2.5" opacity=".9"/>
      ${face(62, 11, '#ff9f7a')}
      ${sparkle(16, 22, 8, '#7fe0c9')}${sparkle(104, 20, 6, '#7fe0c9')}${sparkle(106, 96, 5, '#ffb3c7')}`,
  },
  boba: {
    name: '啵啵', theme: '奶茶琴键',
    lines: ['来一杯，听首歌', '三分糖，七分旋律', '这首歌我能单曲循环一整年', '琴键一响，纪念日到了'],
    art: `<rect x="64" y="4" width="8" height="40" rx="3" transform="rotate(14 68 24)" fill="#e0464f"/>
      <path d="M26 42 Q60 20 94 42Z" fill="#fff"/>
      <rect x="22" y="40" width="76" height="9" rx="4.5" fill="#fff"/>
      <path d="M28 49 L36 106 Q60 113 84 106 L92 49Z" fill="#f2d3a8"/>
      <path d="M31 60 L89 60 L88 72 L32 72Z" fill="#fff"/>
      <rect x="39" y="60" width="4.5" height="7" fill="${INK}" stroke="none"/><rect x="48" y="60" width="4.5" height="7" fill="${INK}" stroke="none"/>
      <rect x="62" y="60" width="4.5" height="7" fill="${INK}" stroke="none"/><rect x="71" y="60" width="4.5" height="7" fill="${INK}" stroke="none"/>
      <rect x="80" y="60" width="4.5" height="7" fill="${INK}" stroke="none"/>
      ${face(84, 12)}
      <circle cx="46" cy="102" r="4" fill="#6b4430" stroke="none"/><circle cx="56" cy="104" r="4" fill="#6b4430" stroke="none"/>
      <circle cx="66" cy="104" r="4" fill="#6b4430" stroke="none"/><circle cx="75" cy="101" r="4" fill="#6b4430" stroke="none"/>
      <circle cx="104" cy="36" r="5" fill="${INK}" stroke="none"/><path d="M108 36 V16 L116 20" fill="none" stroke-width="2.6"/>`,
  },
  guitar: {
    name: '蓝吉他', theme: '蓝海胡萝卜',
    lines: ['一起跳，一起唱！', '蓝色荧光棒准备好了吗', '把青春写进日历', '下一首，献给今天的你', '胡萝卜也来应援啦 🥕', '今天的能量来自一根胡萝卜'],
    art: `<rect x="56" y="12" width="10" height="44" rx="3" fill="#c98b52"/>
      <path d="M59 16 V52 M63 16 V52" fill="none" stroke="#fff3d6" stroke-width="1.3"/>
      <rect x="51" y="2" width="20" height="14" rx="5" fill="#2f6bff"/>
      <path d="M61 48 C40 42 25 54 32 70 C21 78 25 106 48 110 C56 112 66 112 74 110 C97 106 101 78 90 70 C97 54 82 42 61 48Z" fill="#5a8dff"/>
      ${face(76, 12, '#ffb3c7')}
      <circle cx="46" cy="99" r="2.6" fill="#ffe066" stroke="none"/><circle cx="76" cy="99" r="2.6" fill="#ffe066" stroke="none"/>
      ${carrot(2, 2, 0.9)}${carrot(95, 79, 0.62, 'scale(-1 1)')}
      ${sparkle(100, 30, 9, '#ffe066')}`,
  },
  heartpop: {
    name: '粉墨酱', theme: '粉墨舞台',
    lines: ['粉墨就位，BLINK 集合！', '今天也要粉粉地闪耀', '演唱会的日子我替你记着', '心动值已经满格啦'],
    art: `<path d="M60 108 C30 90 14 74 14 53 C14 35 27 25 41 25 C50 25 56 30 60 37 C64 30 70 25 79 25 C93 25 106 35 106 53 C106 74 90 90 60 108Z" fill="#ff7aa8"/>
      <path d="M30 60 C28 48 34 38 44 36" fill="none" stroke="#ffd0e0" stroke-width="3.4" opacity=".9"/>
      <path d="M40 22 L24 12 L22 32Z" fill="#2b2230"/><path d="M40 22 L56 12 L58 32Z" fill="#2b2230"/>
      <circle cx="40" cy="22" r="5" fill="#ff7aa8"/>
      ${face(64, 13, '#ff4f8b')}
      ${sparkle(102, 18, 8, '#2b2230')}${sparkle(14, 98, 6, '#ff7aa8')}`,
  },
  swan: {
    name: '鹅宝', theme: '天鹅湖',
    lines: ['DIVE，今天也一起潜入快乐', '优雅地记住每个纪念日', '小天鹅也会为你应援', '皇冠戴好，准备上台'],
    art: `<path d="M8 108 q8 -5 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0" fill="none" stroke="#7fc4ff" stroke-width="3"/>
      <ellipse cx="62" cy="92" rx="40" ry="14" fill="#fff"/>
      <path d="M86 86 C100 80 108 70 104 62 C96 66 88 74 84 84Z" fill="#fff"/>
      <circle cx="58" cy="58" r="30" fill="#fff"/>
      <path d="M40 34 L44 18 L52 28 L58 14 L64 28 L72 18 L76 34Z" fill="#ffd75e"/>
      <circle cx="58" cy="25" r="3" fill="#ff7aa8" stroke="none"/>
      ${face(56, 12, '#ffb3c7')}
      <path d="M52 66 L64 66 L58 75Z" fill="#ff9a3c"/>
      ${sparkle(102, 26, 7, '#ff9ac0')}`,
  },
  chip: {
    name: '星芯', theme: '赛博星河',
    lines: ['信号接入，MY 请就位', '正在同步纪念日数据…', '赛博星河里也有生日蛋糕', '下一站：你的日历'],
    art: `<path d="M60 34 V16" fill="none"/>
      ${sparkle(60, 12, 9, '#b9a3ff')}
      <rect x="12" y="58" width="12" height="22" rx="5" fill="#b9bdd2"/><rect x="96" y="58" width="12" height="22" rx="5" fill="#b9bdd2"/>
      <rect x="20" y="32" width="80" height="74" rx="24" fill="#e4e7f3"/>
      <rect x="29" y="46" width="62" height="38" rx="15" fill="#2a2450"/>
      <ellipse cx="47" cy="64" rx="5" ry="6.5" fill="#c8b8ff" stroke="none"/><ellipse cx="73" cy="64" rx="5" ry="6.5" fill="#c8b8ff" stroke="none"/>
      <circle cx="49" cy="61.5" r="1.8" fill="#fff" stroke="none"/><circle cx="75" cy="61.5" r="1.8" fill="#fff" stroke="none"/>
      <path d="M55 73 q2.5 3 5 0 q2.5 3 5 0" fill="none" stroke="#c8b8ff" stroke-width="2.4"/>
      <ellipse cx="38" cy="94" rx="6.5" ry="3.6" fill="#ffadc2" stroke="none" opacity=".85"/><ellipse cx="82" cy="94" rx="6.5" ry="3.6" fill="#ffadc2" stroke="none" opacity=".85"/>
      <circle cx="60" cy="96" r="3.2" fill="#8b6cff" stroke="none"/>
      ${sparkle(106, 30, 6, '#7fe0ff')}`,
  },
  flame: {
    name: '火羽', theme: '无畏火焰',
    lines: ['FEARNOT，无所畏惧！', '火力全开，冲呀', '今天也要燃起来', '翅膀张开，纪念日到啦'],
    art: `<path d="M28 74 C14 70 6 58 8 46 C18 52 26 54 32 62Z" fill="#fff"/><path d="M92 74 C106 70 114 58 112 46 C102 52 94 54 88 62Z" fill="#fff"/>
      <path d="M60 8 C70 30 96 44 94 76 C92 100 78 110 60 110 C42 110 28 100 26 76 C24 56 38 44 44 28 C49 37 53 41 56 45 C56 31 57 19 60 8Z" fill="#ff7a3d"/>
      <path d="M60 46 C68 58 82 66 80 84 C78 98 70 104 60 104 C50 104 42 98 40 84 C39 72 50 62 60 46Z" fill="#ffc04d" stroke="none"/>
      ${face(80, 11, '#ff5a5a')}
      ${sparkle(100, 22, 7, '#ffc04d')}${sparkle(18, 22, 5, '#ff7a3d')}`,
  },
  magnet: {
    name: '吸吸', theme: '粉色磁场',
    lines: ['好日子都被我吸过来啦', 'GLLIT 磁力满格', '咻——吸住你的日历', '靠近一点，有惊喜'],
    art: `<path d="M20 22 L20 64 C20 92 38 110 60 110 C82 110 100 92 100 64 L100 22 L74 22 L74 64 C74 74 68 80 60 80 C52 80 46 74 46 64 L46 22Z" fill="#ff8cc0"/>
      <rect x="20" y="10" width="26" height="16" rx="4" fill="#f3f3fa"/><rect x="74" y="10" width="26" height="16" rx="4" fill="#f3f3fa"/>
      <path d="M8 12 q-5 8 0 16 M112 12 q5 8 0 16" fill="none" stroke="#ff5aa5" stroke-width="2.6"/>
      <ellipse cx="50" cy="94" rx="3.8" ry="4.6" fill="${INK}" stroke="none"/><ellipse cx="70" cy="94" rx="3.8" ry="4.6" fill="${INK}" stroke="none"/>
      <circle cx="51.4" cy="92.2" r="1.4" fill="#fff" stroke="none"/><circle cx="71.4" cy="92.2" r="1.4" fill="#fff" stroke="none"/>
      <ellipse cx="39" cy="99" rx="5" ry="3" fill="#ff5aa5" stroke="none" opacity=".6"/><ellipse cx="81" cy="99" rx="5" ry="3" fill="#ff5aa5" stroke="none" opacity=".6"/>
      <path d="M56 101 q2 2.6 4 0 q2 2.6 4 0" fill="none" stroke-width="2.4"/>
      ${sparkle(60, 40, 8, '#ffd75e')}`,
  },
  perfume: {
    name: '香香', theme: '香氛花园',
    lines: ['喷一下，今天是什么味道？', '每张专辑都有自己的香气', 'REMINE，闻到纪念日了吗', '把好日子装进香水瓶'],
    art: `<path d="M84 18 c6 -6 14 -4 14 2 M90 30 c8 -4 16 0 14 6" fill="none" stroke="#3fa88a" stroke-width="2.6" opacity=".8"/>
      <rect x="43" y="10" width="34" height="18" rx="6" fill="#3fa88a"/>
      <rect x="49" y="27" width="22" height="15" rx="3" fill="#fff"/>
      <rect x="22" y="40" width="76" height="70" rx="20" fill="#cdeee2"/>
      <path d="M32 52 C32 47 35 45 40 45" fill="none" stroke="#fff" stroke-width="3.4"/>
      ${face(78, 13)}
      <g transform="translate(90 92)"><circle cx="0" cy="-8" r="6" fill="#ffb3c7"/><circle cx="7.6" cy="-2.5" r="6" fill="#ffb3c7"/><circle cx="4.7" cy="6.5" r="6" fill="#ffb3c7"/><circle cx="-4.7" cy="6.5" r="6" fill="#ffb3c7"/><circle cx="-7.6" cy="-2.5" r="6" fill="#ffb3c7"/><circle cx="0" cy="0" r="4" fill="#ffe066"/></g>`,
  },
  capsule: {
    name: '扭扭', theme: '冒险扭蛋',
    lines: ['训练家，今天也去冒险吧', '纪念日已收入图鉴', '扭一下，好日子掉出来', '2 月 27 日别忘了庆祝！'],
    art: `<path d="M60 20 C58 12 60 8 64 5" fill="none"/>
      <path d="M63 8 C70 0 80 1 83 5 C78 11 69 12 63 8Z" fill="#8fd16a"/>
      <path d="M22 62 C22 36 39 20 60 20 C81 20 98 36 98 62Z" fill="#ffd84d"/>
      <path d="M22 62 H98 C98 90 81 108 60 108 C39 108 22 90 22 62Z" fill="#fff"/>
      <path d="M33 44 C36 34 44 28 53 26" fill="none" stroke="#fff6c2" stroke-width="3.4"/>
      ${face(80, 13, '#ff9f7a')}
      <path d="M104 14 L94 32 L101 32 L95 46 L111 26 L103 26 L109 14Z" fill="#ffd84d" stroke-width="2.4"/>
      <circle cx="12" cy="98" r="3" fill="${INK}" stroke="none" opacity=".5"/><circle cx="18" cy="108" r="3" fill="${INK}" stroke="none" opacity=".5"/>`,
  },
  hero: {
    name: '光仔', theme: '光之星',
    lines: ['光之能量充满！', '7 月 10 日，一起变身！', '每一部开播日我都记着', '守护你的每一个纪念日'],
    art: `<path d="M30 58 C20 82 22 102 34 110 H86 C98 102 100 82 90 58Z" fill="#e8394d"/>
      <circle cx="60" cy="62" r="34" fill="#e9edf5"/>
      <path d="M36 44 C40 36 48 31 56 30" fill="none" stroke="#fff" stroke-width="3.4"/>
      ${face(60, 13, '#ffb3c7')}
      <circle cx="60" cy="88" r="10" fill="#bfefff" stroke="none" opacity=".7"/>
      <circle cx="60" cy="88" r="5.5" fill="#4fc3ff"/>
      ${sparkle(18, 22, 9, '#ffd75e')}${sparkle(104, 20, 7, '#6fd3ff')}${sparkle(106, 52, 4, '#ffd75e')}`,
  },
  hoop: {
    name: '篮篮', theme: '热血球场',
    lines: ['灌篮！纪念日得分', '热血不止，篮下见', '放弃的话，比赛就结束啦', '今天也要练一百次投篮'],
    art: `<circle cx="60" cy="68" r="40" fill="#ff8a3d"/>
      <path d="M33 38 C45 54 45 82 33 98 M87 38 C75 54 75 82 87 98" fill="none" stroke-width="2.4"/>
      <path d="M22 52 C40 43 80 43 98 52 L97 62 C80 54 40 54 23 62Z" fill="#e8394d"/>
      <path d="M97 54 L111 46 L109 60Z" fill="#e8394d"/>
      ${face(78, 13, '#ffcf9e')}
      <path d="M101 74 C96 81 98 88 102 88 C106 88 108 81 101 74Z" fill="#9fdcff" stroke-width="2.2"/>
      <path d="M4 70 H13 M2 81 H11 M6 92 H14" fill="none" stroke-width="2.4"/>`,
  },
  sprout: {
    name: '芽芽', theme: '森之秘境',
    lines: ['海拉鲁的风吹来了', '新的冒险就在前方', '纪念日藏在宝箱里', '跟着风去探险吧'],
    art: `<path d="M60 32 C52 18 40 14 31 18 C35 30 48 35 60 32Z" fill="#4fae5c"/>
      <path d="M60 32 C66 16 78 10 89 14 C87 28 72 35 60 32Z" fill="#6cc46b"/>
      <path d="M60 30 C84 30 100 50 100 76 C100 98 84 110 60 110 C36 110 20 98 20 76 C20 50 36 30 60 30Z" fill="#a8e08f"/>
      ${face(74, 13, '#ffb38a')}
      <path d="M84 82 H106 V95 C106 103 100 108 95 111 C90 108 84 103 84 95Z" fill="#c98b52"/>
      <path d="M95 86 C91 92 92 99 95 104 C98 99 99 92 95 86Z" fill="#ffd75e" stroke="none"/>
      <circle cx="20" cy="30" r="7" fill="#d6f6ff"/>
      <path d="M14 24 C8 17 5 26 12 28 M26 24 C32 17 35 26 28 28" fill="none" stroke="#7fc4ff" stroke-width="2.2"/>
      ${sparkle(106, 26, 7, '#ffd75e')}`,
  },
  candy: {
    name: '糖糖', theme: '糖果派对',
    lines: ['ONCE，糖分补给到！', '甜甜地数着每个纪念日', '九种口味，一颗都不能少', '心动得像 TT 一样'],
    art: `<rect x="56" y="84" width="8" height="30" rx="4" fill="#fff"/>
      <path d="M60 96 C52 90 44 92 46 98 C48 104 56 100 60 96 C64 100 72 104 74 98 C76 92 68 90 60 96Z" fill="#ff5fa2"/>
      <circle cx="60" cy="50" r="40" fill="#ffc89b"/>
      <path d="M60 44 a6 6 0 1 1 -6 6 a12 12 0 0 1 12 -12 a18 18 0 0 1 18 18 a24 24 0 0 1 -24 24 a30 30 0 0 1 -30 -30" fill="none" stroke="#ff5fa2" stroke-width="5" opacity=".5"/>
      <path d="M34 34 C38 26 46 21 54 20" fill="none" stroke="#fff" stroke-width="3.4" opacity=".9"/>
      ${face(54, 13, '#ff5fa2')}
      ${sparkle(104, 18, 7, '#ff5fa2')}${sparkle(14, 84, 5, '#ffc89b')}`,
  },
  monster: {
    name: '怪怪', theme: '小怪兽乐园',
    lines: ['MONSTIEZ，小怪兽出动！', '嗷呜～纪念日到啦', '我只负责吓跑坏日子', '跳起来，CHOOM 一下'],
    art: `<path d="M34 40 L28 14 L48 32Z" fill="#2e2630"/><path d="M86 40 L92 14 L72 32Z" fill="#2e2630"/>
      <path d="M22 76 C22 50 38 32 60 32 C82 32 98 50 98 76 L98 104 C98 110 92 112 88 106 C84 112 78 112 74 106 C70 112 64 112 60 106 C56 112 50 112 46 106 C42 112 36 112 32 106 C28 112 22 110 22 104Z" fill="#ff5a5f"/>
      <path d="M32 58 C32 50 38 44 46 42" fill="none" stroke="#ffc2c4" stroke-width="3.4" opacity=".9"/>
      ${face(68, 13, '#ffb3b5')}
      <path d="M50 79 L54 86 L58 80Z M62 80 L66 86 L70 79Z" fill="#fff" stroke-width="1.6"/>
      ${sparkle(106, 46, 7, '#2e2630')}${sparkle(12, 30, 5, '#ff5a5f')}`,
  },
  bolt: {
    name: '闪闪', theme: '闪电跑道',
    lines: ['MIDZY，闪电出发！', 'Dalla Dalla，今天也与众不同', '跑得够快才赶得上纪念日', '电量满格，准备好了吗'],
    art: `<path d="M70 6 L18 68 L50 68 L40 114 L102 48 L70 48 L84 6Z" fill="#ffd23f"/>
      <path d="M66 16 L42 44" fill="none" stroke="#fff3b8" stroke-width="3.4" opacity=".9"/>
      ${face(56, 9, '#ff9fb6')}
      ${sparkle(104, 18, 8, '#4c8dff')}${sparkle(16, 96, 6, '#4c8dff')}`,
  },
  card: {
    name: '卡卡', theme: '王牌卡牌',
    lines: ['Neverland，王牌登场', '这张卡叫「今天很特别」', '女王卡已经发出', '翻开看看，是纪念日哦'],
    art: `<path d="M40 30 L44 14 L52 24 L60 10 L68 24 L76 14 L80 30Z" fill="#ffd75e"/>
      <rect x="24" y="28" width="72" height="84" rx="13" fill="#fff"/>
      <path d="M36 44 c-4 -5 -11 0 -6 6 l6 6 l6 -6 c5 -6 -2 -11 -6 -6Z" fill="#ff4f6b"/>
      <path d="M84 100 c-4 -5 -11 0 -6 6 l6 6 l6 -6 c5 -6 -2 -11 -6 -6Z" fill="#9b6bff" transform="rotate(180 84 104)"/>
      ${face(72, 13)}
      ${sparkle(106, 30, 7, '#9b6bff')}${sparkle(12, 100, 5, '#ff4f6b')}`,
  },
  moon: {
    name: '月月', theme: '月光少女',
    lines: ['Orbit，今晚月色真美', '每个月都有一位少女', '月亮替你记住纪念日', '抬头看看，我一直都在'],
    art: `<circle cx="60" cy="62" r="44" fill="#ffe89a"/>
      <circle cx="38" cy="44" r="6" fill="#ffd66b" stroke="none"/><circle cx="84" cy="88" r="5" fill="#ffd66b" stroke="none"/><circle cx="88" cy="46" r="3.5" fill="#ffd66b" stroke="none"/>
      <path d="M60 22 C50 12 38 14 40 22 C42 28 52 26 60 22 C68 26 78 28 80 22 C82 14 70 12 60 22Z" fill="#7d8cff"/>
      <circle cx="60" cy="22" r="4.5" fill="#5866e0"/>
      ${face(68, 13)}
      ${sparkle(108, 22, 7, '#7d8cff')}${sparkle(14, 100, 6, '#ffe89a')}`,
  },
  gizmo: {
    name: '屏宝', theme: '数码果园',
    lines: ['One more thing… 今天是纪念日！', '发布会的日子我都存好了', '电量满格，准备开箱', '屏宝也想换新机'],
    art: `<path d="M60 26 V15" fill="none"/>
      <path d="M60 17 C53 8 44 9 43 14 C47 19 54 19 60 17Z" fill="#5cbf5a"/>
      <path d="M60 15 C66 5 76 6 77 11 C73 17 66 17 60 15Z" fill="#7fd36b"/>
      <rect x="30" y="25" width="60" height="88" rx="17" fill="#e9edf3"/>
      <rect x="37" y="34" width="46" height="66" rx="10" fill="#22324f"/>
      <rect x="52" y="38.5" width="16" height="4.5" rx="2.2" fill="${INK}" stroke="none"/>
      <ellipse cx="50" cy="62" rx="4.6" ry="5.6" fill="#bfe3ff" stroke="none"/><ellipse cx="70" cy="62" rx="4.6" ry="5.6" fill="#bfe3ff" stroke="none"/>
      <circle cx="51.8" cy="59.6" r="1.7" fill="#fff" stroke="none"/><circle cx="71.8" cy="59.6" r="1.7" fill="#fff" stroke="none"/>
      <ellipse cx="43" cy="72" rx="5.2" ry="3" fill="#ff9ab8" stroke="none" opacity=".75"/><ellipse cx="77" cy="72" rx="5.2" ry="3" fill="#ff9ab8" stroke="none" opacity=".75"/>
      <path d="M55 71 q2.5 3.2 5 0 q2.5 3.2 5 0" fill="none" stroke="#bfe3ff" stroke-width="2.4"/>
      <rect x="52" y="91" width="16" height="3" rx="1.5" fill="#bfe3ff" stroke="none"/>
      ${sparkle(103, 32, 8, '#4f9bff')}${sparkle(16, 94, 6, '#ffd75e')}`,
  },
  bubble: {
    name: '泡泡', theme: '对话气泡',
    lines: ['你好呀，今天想聊点什么？', '正在生成纪念日…', '提示词：别忘了今天', '每个回答都从一个问题开始'],
    art: `<path d="M20 30 C20 20 28 14 38 14 H82 C92 14 100 20 100 30 V70 C100 80 92 86 82 86 H56 L36 104 L40 86 H38 C28 86 20 80 20 70Z" fill="#c9f2e3"/>
      ${face(48)}
      <circle cx="80" cy="102" r="4" fill="#0d8a6a" stroke="none"/><circle cx="92" cy="102" r="4" fill="#0d8a6a" stroke="none" opacity=".7"/><circle cx="104" cy="102" r="4" fill="#0d8a6a" stroke="none" opacity=".45"/>
      ${sparkle(106, 12, 7, '#ffd75e')}`,
  },
  lantern: {
    name: '暖暖', theme: '暖光书房',
    lines: ['慢慢想，认真答', '今天也替你点亮一盏灯', '纪念日记在纸上啦', '有问题，一起想想看'],
    art: `<path d="M50 18 C50 7 70 7 70 18" fill="none"/>
      <rect x="44" y="15" width="32" height="9" rx="3" fill="#8a5a44"/>
      <path d="M30 32 C30 25 36 22 44 22 H76 C84 22 90 25 90 32 V90 C90 98 84 102 76 102 H44 C36 102 30 98 30 90Z" fill="#f4c9a8"/>
      <ellipse cx="60" cy="62" rx="22" ry="30" fill="#ffe9bd" stroke="none"/>
      <rect x="44" y="100" width="32" height="9" rx="3" fill="#8a5a44"/>
      ${face(60, 12, '#ff9a7a')}
      ${sparkle(102, 26, 7, '#d97757')}${sparkle(18, 94, 5, '#ffd75e')}`,
  },
  lens: {
    name: '搜搜', theme: '彩虹搜索',
    lines: ['手气不错，今天是纪念日！', '搜到啦，就是今天', '正在为你检索好日子', '放大看看，有惊喜'],
    art: `<path d="M82 74 L104 98" fill="none" stroke="${INK}" stroke-width="15"/><path d="M82 74 L104 98" fill="none" stroke="#f5b400" stroke-width="9"/>
      <circle cx="60" cy="50" r="34" fill="#fff"/>
      <circle cx="60" cy="50" r="27" fill="#e8f0fe" stroke="#5b7cf0" stroke-width="5"/>
      ${face(48, 10)}
      ${sparkle(18, 98, 6, '#ea4335')}${sparkle(16, 20, 6, '#34a853')}${sparkle(106, 22, 7, '#4285f4')}`,
  },
  cloud: {
    name: '云宝', theme: '晴空云端',
    lines: ['云端同步完毕，纪念日已就位', '今天也是晴天', '开机！今天是纪念日', '把好日子都存到云上'],
    art: `<path d="M30 92 C14 92 8 78 14 68 C18 60 26 58 32 60 C32 44 44 34 58 36 C66 24 86 24 94 38 C108 38 116 52 110 64 C118 72 112 92 98 92Z" fill="#dff1ff"/>
      ${face(66)}
      ${sparkle(104, 16, 7, '#ffb900')}${sparkle(16, 106, 6, '#2aa8e0')}${sparkle(100, 108, 5, '#7fd36b')}`,
  },
  battery: {
    name: '电电', theme: '满电出发',
    lines: ['电量 100%，出发！', '充电中…纪念日马上到', '今天也全速前进', '满电冲向纪念日'],
    art: `<rect x="50" y="10" width="20" height="10" rx="3" fill="#c8ccd4"/>
      <rect x="28" y="18" width="64" height="94" rx="16" fill="#f2f3f5"/>
      <rect x="35" y="62" width="50" height="43" rx="9" fill="#7ad37a" stroke="none"/>
      <path d="M64 26 L48 50 H60 L54 64 L74 40 H62Z" fill="#ffd23f"/>
      ${face(82, 12, '#ff8fa3')}
      ${sparkle(104, 30, 7, '#e8333a')}${sparkle(14, 96, 5, '#ffd23f')}`,
  },
  rocket: {
    name: '冲冲', theme: '星际发射',
    lines: ['3、2、1，点火！', '着陆成功，纪念日到啦', '下一站：火星', '回收火箭，也回收好心情'],
    art: `<path d="M38 62 L22 86 L40 80Z" fill="#5b6b8c"/><path d="M82 62 L98 86 L80 80Z" fill="#5b6b8c"/>
      <path d="M46 80 C46 96 54 106 60 114 C66 106 74 96 74 80Z" fill="#ffb347"/>
      <path d="M53 80 C53 92 57 98 60 104 C63 98 67 92 67 80Z" fill="#ffe066" stroke="none"/>
      <path d="M60 6 C79 20 85 46 82 80 H38 C35 46 41 20 60 6Z" fill="#f4f6fa"/>
      <circle cx="60" cy="36" r="10" fill="#9fd0ff"/>
      ${face(60, 9)}
      ${sparkle(102, 22, 7, '#ffd75e')}${sparkle(16, 30, 5, '#9fd0ff')}${sparkle(104, 104, 4, '#ffd75e')}`,
  },
  bell: {
    name: '铃铃', theme: '神奇口袋',
    lines: ['叮铃，纪念日到啦', '口袋里装满了好日子', '9 月 3 日记得一起庆祝', '来块铜锣烧再出发'],
    art: `<path d="M60 8 V22" fill="none"/>
      <circle cx="60" cy="12" r="5" fill="#ffd75e"/>
      <path d="M24 92 C24 52 38 24 60 24 C82 24 96 52 96 92Z" fill="#ffd23f"/>
      <rect x="16" y="88" width="88" height="14" rx="7" fill="#f2a900"/>
      <circle cx="60" cy="108" r="6" fill="#f2a900"/>
      <path d="M36 52 C38 42 44 34 52 30" fill="none" stroke="#fff6c2" stroke-width="3.4"/>
      ${face(64, 13, '#ff9f7a')}
      <g transform="translate(100 30)"><ellipse cx="0" cy="-3" rx="13" ry="6" fill="#d9964f"/><rect x="-12" y="-1.5" width="24" height="4" fill="#7a3e2a" stroke="none"/><ellipse cx="0" cy="4" rx="13" ry="6" fill="#d9964f"/></g>
      ${sparkle(16, 26, 8, '#6fc0ff')}${sparkle(14, 66, 5, '#ffd75e')}`,
  },
  cherry: {
    name: '樱樱', theme: '樱桃小镇',
    lines: ['今天也悠哉悠哉地过吧', '5 月 8 日是我的生日哦', '大家一起来跳舞吧', '作业明天再写也不迟'],
    art: `<path d="M66 10 C62 22 60 32 60 40 M66 10 C78 30 90 50 96 70" fill="none" stroke="#4f8a3a" stroke-width="3"/>
      <path d="M66 10 C74 2 88 3 92 9 C84 17 72 17 66 10Z" fill="#7fd36b"/>
      <circle cx="98" cy="86" r="16" fill="#d9434f"/>
      <circle cx="58" cy="74" r="36" fill="#ff5a64"/>
      <path d="M36 60 C38 52 44 46 52 44" fill="none" stroke="#ffc2c6" stroke-width="3.4"/>
      ${face(76, 13, '#ffd0a8')}
      ${sparkle(18, 24, 7, '#ffd75e')}`,
  },
  crayon: {
    name: '蜡蜡', theme: '涂鸦乐园',
    lines: ['把好日子涂成彩色', '画个圈圈纪念一下', '春日部今天也是好天气', '涂鸦时间到！'],
    art: `<path d="M42 30 L60 6 L78 30Z" fill="#ff7a3d"/>
      <rect x="38" y="28" width="44" height="82" rx="8" fill="#ff9a5c"/>
      <rect x="38" y="52" width="44" height="42" fill="#fff3d6"/>
      <path d="M38 52 H82 M38 94 H82" fill="none" stroke-width="2.4"/>
      ${face(70, 10, '#ffb38a')}
      <path d="M90 102 q5 -8 10 0 t10 0" fill="none" stroke="#5aa8ff" stroke-width="3"/>
      <path d="M8 96 q4 -10 10 -4 t10 -6" fill="none" stroke="#ff5fa2" stroke-width="3"/>
      ${sparkle(102, 24, 8, '#ffd75e')}${sparkle(16, 30, 6, '#6fd3a0')}`,
  },
  sleuth: {
    name: '侦侦', theme: '推理事务所',
    lines: ['线索指向：今天是纪念日', '放大一下，好日子在这', '推理完毕，记得订阅', '每一个日期都是线索'],
    art: `<path d="M86 84 L108 108" fill="none" stroke="#8a5a3c" stroke-width="11"/>
      <circle cx="56" cy="62" r="40" fill="#2c4f9e"/>
      <circle cx="56" cy="62" r="31" fill="#e6f1ff"/>
      <path d="M36 50 C38 42 44 37 51 35" fill="none" stroke="#fff" stroke-width="3.4"/>
      <path d="M28 28 C32 8 80 8 84 28Z" fill="#a07a4f"/>
      <path d="M22 28 H90" fill="none" stroke-width="3"/>
      ${face(66, 11, '#ffb3c7')}
      ${sparkle(104, 18, 7, '#ffd75e')}`,
  },
  cosmo: {
    name: '小宙', theme: '星座圣域',
    lines: ['小宇宙燃烧起来啦', '星座守护着每个纪念日', '12 月 1 日，星光闪耀', '抬头看看今晚的星空'],
    art: `<circle cx="60" cy="66" r="44" fill="#ffe9a8" stroke="none" opacity=".55"/>
      <circle cx="60" cy="66" r="34" fill="#ffd86b"/>
      <path d="M36 36 L46 50 L60 28 L74 50 L84 36 L80 56 H40Z" fill="#c9a227"/>
      <path d="M40 66 C40 60 44 56 49 54" fill="none" stroke="#fff6c2" stroke-width="3.4"/>
      ${face(72, 12, '#ff9f7a')}
      <path d="M6 22 L18 12 L30 22 L24 34" fill="none" stroke-width="1.6"/>
      <circle cx="6" cy="22" r="2.6" fill="#fff"/><circle cx="18" cy="12" r="2.6" fill="#fff"/><circle cx="30" cy="22" r="2.6" fill="#fff"/><circle cx="24" cy="34" r="2.6" fill="#fff"/>
      ${sparkle(104, 20, 8, '#8f9bff')}${sparkle(108, 96, 5, '#ffd75e')}`,
  },
  gearbot: {
    name: '齿齿', theme: '机械变形',
    lines: ['变形，出发！', '齿轮转起来，纪念日到', '我能变成一个日历提醒', '新片上映日我替你记着'],
    art: `<path d="M60 12 l4 6 h7 l-2 7 l5 5 l-7 2 l-1 7 l-6 -4 l-6 4 l-1 -7 l-7 -2 l5 -5 l-2 -7 h7Z" fill="#9aa6b8"/>
      <circle cx="60" cy="27" r="4" fill="#e9edf5"/>
      <rect x="12" y="58" width="14" height="26" rx="6" fill="#9aa6b8"/><rect x="94" y="58" width="14" height="26" rx="6" fill="#9aa6b8"/>
      <rect x="24" y="40" width="72" height="60" rx="14" fill="#d64545"/>
      <rect x="32" y="50" width="56" height="32" rx="10" fill="#e9edf5"/>
      ${face(64, 11, '#ffb3c7')}
      <circle cx="38" cy="106" r="9" fill="#3a3f4a"/><circle cx="82" cy="106" r="9" fill="#3a3f4a"/>
      <path d="M50 90 H70" fill="none" stroke="#ffd75e" stroke-width="3"/>`,
  },
  cape: {
    name: '披披', theme: '英雄集结',
    lines: ['集结！纪念日出动', '英雄也要记得过生日', '一起守护每个好日子', '下一部上映日我替你记着'],
    art: `<path d="M30 56 C14 78 16 100 24 112 H96 C104 100 106 78 90 56Z" fill="#a8232a"/>
      <circle cx="60" cy="64" r="34" fill="#ffd9b0"/>
      <path d="M27 50 C40 40 80 40 93 50 L92 56 C78 48 42 48 28 56Z" fill="#2d4a9a"/>
      <path d="M93 52 L110 44 L106 60Z" fill="#2d4a9a"/>
      ${face(68, 13, '#ff9f8a')}
      ${sparkle(60, 104, 8, '#ffd75e')}
      ${sparkle(14, 22, 7, '#ffd75e')}${sparkle(106, 22, 5, '#ff8a8a')}`,
  },
  planet: {
    name: '星球球', theme: '遥远星系',
    lines: ['愿好日子与你同在', '5 月 4 日，星战日快乐', '遥远的银河也有纪念日', '跃迁到下一个纪念日'],
    art: `<circle cx="60" cy="58" r="36" fill="#6b7cff"/>
      <path d="M36 42 C40 34 47 28 56 26" fill="none" stroke="#c9d0ff" stroke-width="3.4"/>
      ${face(56, 13, '#ffadc2')}
      <path d="M8 82 C30 96 92 92 112 70" fill="none" stroke="#ffd75e" stroke-width="6"/>
      <circle cx="98" cy="22" r="4" fill="#fff"/>
      <path d="M94 26 L78 42" fill="none" stroke="#ffd75e" stroke-width="2.4" opacity=".8"/>
      ${sparkle(16, 20, 7, '#ffd75e')}${sparkle(18, 106, 5, '#9fdcff')}${sparkle(104, 104, 6, '#ffffff')}`,
  },
  boxie: {
    name: '拆拆', theme: '精灵盲盒',
    lines: ['拆开看看，是纪念日哦', '隐藏款就是今天！', '摇一摇，猜猜里面是谁', '今天也想被你抽中～'],
    art: `<path d="M34 58 C26 52 26 40 32 36 C36 42 38 50 40 56Z" fill="#e3c8ac"/>
      <path d="M86 58 C94 52 94 40 88 36 C84 42 82 50 80 56Z" fill="#e3c8ac"/>
      <path d="M33 70 C28 64 30 56 36 54 C38 46 46 42 52 45 C56 40 64 40 68 45 C74 42 82 46 84 54 C90 56 92 64 87 70Z" fill="#efdcc6"/>
      <ellipse cx="60" cy="66" rx="22" ry="14" fill="#fbf1e4" stroke="none"/>
      ${face(62, 11, '#ffb0a0')}
      <path d="M58.4 70.6 l1.6 3 l1.6 -3" fill="#fff" stroke-width="1.6"/>
      <rect x="24" y="74" width="72" height="40" rx="6" fill="#ffd9e2"/>
      <rect x="54" y="74" width="12" height="40" fill="#f2849e" stroke="none"/>
      <path d="M20 76 L100 70 L101 79 L21 85Z" fill="#ffc3d1"/>
      <path d="M55 73.5 L66 72.7 L66.6 81.6 L55.7 82.4Z" fill="#e8657f" stroke="none"/>
      <path d="M52 98 q0 -6 8 -6 q8 0 8 5 q0 4 -6 6 v3" fill="none" stroke="#fff" stroke-width="3"/>
      <circle cx="62" cy="111" r="1.8" fill="#fff" stroke="none"/>
      ${sparkle(104, 34, 8, '#ffd75e')}${sparkle(14, 96, 6, '#ff9ab8')}`,
  },
  stitchbear: {
    name: '缝缝', theme: '手作小熊屋',
    lines: ['一针一线，记住你的好日子', '七个好朋友今天也在等你', '抱抱我吧，软乎乎的', '纪念日缝进日历里啦'],
    art: `<circle cx="30" cy="40" r="15" fill="#d9a76a"/><circle cx="90" cy="40" r="15" fill="#d9a76a"/>
      <circle cx="30" cy="40" r="7.5" fill="#f6d3c4" stroke="none"/><circle cx="90" cy="40" r="7.5" fill="#f6d3c4" stroke="none"/>
      <ellipse cx="60" cy="70" rx="40" ry="36" fill="#e2b47c"/>
      <path d="M60 35 V50" fill="none" stroke-width="2" stroke-dasharray="3 3"/>
      ${face(64, 15)}
      <ellipse cx="60" cy="80" rx="14" ry="10" fill="#f7e6cc"/>
      <ellipse cx="60" cy="76" rx="4.6" ry="3.4" fill="${INK}" stroke="none"/>
      <path d="M84 84 c-3 -4 -9 -1 -5 4 l5 5 l5 -5 c4 -5 -2 -8 -5 -4z" fill="#ff8fab" stroke-width="1.8"/>
      <path d="M44 106 C38 96 48 92 60 102 C72 92 82 96 76 106 C70 114 62 106 60 104 C58 106 50 114 44 106Z" fill="#9bd3f0"/>
      <circle cx="60" cy="103" r="4.5" fill="#6fb9e3"/>
      ${sparkle(106, 30, 7, '#ffd75e')}${sparkle(14, 92, 6, '#9bd3f0')}`,
  },
  popcorn: {
    name: '爆爆', theme: '经典小剧场',
    lines: ['掌声响起，经典登场！', '今天是谁过生日呀？', '爆米花准备好啦', '一起重温老动画吧'],
    art: `<circle cx="40" cy="52" r="9" fill="#fff6dc"/><circle cx="52" cy="44" r="10" fill="#fff6dc"/>
      <circle cx="66" cy="43" r="10" fill="#fff1c8"/><circle cx="80" cy="51" r="9" fill="#fff6dc"/>
      <circle cx="60" cy="54" r="9" fill="#ffeab0"/>
      <path d="M30 60 L90 60 L82 112 L38 112Z" fill="#fff"/>
      <path d="M30 60 H42 L46.8 112 H38Z M54 60 H66 L64.4 112 H55.6Z M78 60 H90 L82 112 H73.2Z" fill="#e2384f" stroke="none"/>
      <path d="M30 60 L90 60 L82 112 L38 112Z" fill="none"/>
      <rect x="26" y="55" width="68" height="9" rx="4.5" fill="#ffd36b"/>
      <ellipse cx="60" cy="86" rx="19" ry="16" fill="#fff8ec"/>
      ${face(83, 8, '#ff9fb0')}
      <path d="M52 101 L60 97 L68 101 L60 105Z" fill="#ffd36b" stroke-width="1.6"/>
      <circle cx="100" cy="70" r="5" fill="#fff6dc"/>
      ${sparkle(104, 34, 8, '#ffd36b')}${sparkle(15, 90, 6, '#e2384f')}`,
  },
  pagey: {
    name: '日历本', theme: '暖心书架',
    lines: ['点我换个主题吧', '每一天都值得纪念', '翻开新的一页吧', '我会把好日子都记下来'],
    art: `<rect x="20" y="24" width="80" height="84" rx="14" fill="#fff"/>
      <path d="M20 38 a14 14 0 0 1 14 -14 h52 a14 14 0 0 1 14 14 v8 h-80Z" fill="#ff8fb0"/>
      <rect x="38" y="12" width="7" height="22" rx="3.5" fill="#fff"/><rect x="75" y="12" width="7" height="22" rx="3.5" fill="#fff"/>
      ${face(74, 13)}`,
  },
};

// Object.hasOwn needs iOS 15.4+; older WeChat/Safari would stop at startup.
function hasMascot(id) {
  return Object.prototype.hasOwnProperty.call(MASCOTS, id);
}

const CATEGORY_MASCOTS = {cute: 'dango', fantasy: 'owl', music: 'guitar', game: 'star', kpop: 'heartpop', anime: 'hero', tech: 'gizmo'};

export function mascotFor(calendar) {
  const named = calendar?.visual?.mascot;
  if (named && hasMascot(named)) return named;
  return CATEGORY_MASCOTS[calendar?.category?.id] ?? 'pagey';
}

// Distinct mascots in calendar order, the shelf's own mascot first.
export function themeOptions(calendars = []) {
  return [...new Set(['pagey', ...calendars.map(mascotFor)])];
}

export function pickLine(id, previous = '', random = Math.random) {
  const lines = MASCOTS[id]?.lines ?? MASCOTS.pagey.lines;
  const choices = lines.length > 1 ? lines.filter(line => line !== previous) : lines;
  return choices[Math.floor(random() * choices.length)] ?? lines[0];
}

// A mascot as a standalone SVG document, for drawing on a canvas (posters).
export function mascotMarkup(id, size = 240) {
  const {art} = MASCOTS[hasMascot(id) ? id : 'pagey'];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="${size}" height="${size}"><g stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${art}</g></svg>`;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
function installMascotSprite() {
  if (document.getElementById('mascot-sprite')) return;
  const symbols = Object.entries(MASCOTS).map(([id, {art}]) =>
    `<symbol id="mascot-${id}" viewBox="0 0 120 120"><g stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${art}</g></symbol>`).join('');
  const holder = document.createElement('div');
  holder.innerHTML = `<svg id="mascot-sprite" xmlns="${SVG_NS}" width="0" height="0" aria-hidden="true" focusable="false">${symbols}</svg>`;
  const sprite = holder.firstElementChild;
  sprite.classList.add('mascot-sprite');
  document.body.prepend(sprite);
}

function mascotSvg(id, className = 'mascot') {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 120 120');
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const use = document.createElementNS(SVG_NS, 'use');
  use.setAttribute('href', `#mascot-${hasMascot(id) ? id : 'pagey'}`);
  svg.append(use);
  return svg;
}

const today = new Date();
const state = {
  calendars: [],
  categories: [],
  selectedCategory: 'all',
  query: '',
  sortMode: 'eventCount',
  viewMode: 'grid',
  showPreview: true,
  monthYear: today.getFullYear(),
  month: today.getMonth() + 1,
  selectedDate: toDateKey(today),
  todayKey: toDateKey(today),
  monthEvents: new Map(),
  hiddenCalendars: new Set(),
  favorites: new Set(),
  upcomingScope: 'all',
  agendaScope: 'all',
  agendaOpen: false,
  theme: 'pagey',
  scheme: '',
};

// Viewer conveniences only: storage can be blocked (private mode, in-app
// browsers), so every access is optional and the page works without it.
const PREFS_KEY = 'ics-shelf:prefs';
function readPrefs() {
  try {
    const prefs = JSON.parse(globalThis.localStorage?.getItem(PREFS_KEY) ?? 'null');
    return prefs && typeof prefs === 'object' ? prefs : {};
  } catch {
    return {};
  }
}
function savePrefs() {
  try {
    globalThis.localStorage?.setItem(PREFS_KEY, JSON.stringify({
      sortMode: state.sortMode, viewMode: state.viewMode, showPreview: state.showPreview,
      hiddenCalendars: [...state.hiddenCalendars], theme: state.theme, scheme: state.scheme,
      favorites: [...state.favorites], upcomingScope: state.upcomingScope,
    }));
  } catch {}
}

const searchIndex = new WeakMap();
function toSearchText(value) {
  return String(value ?? '').normalize('NFKC').toLocaleLowerCase();
}

function appendText(parent, tagName, text, className) {
  const element = document.createElement(tagName);
  if (className) {
    element.className = className;
  }
  element.textContent = text;
  parent.append(element);
  return element;
}

function setStatus(message) {
  const status = document.getElementById('status');
  if (status) {
    status.textContent = message;
  }
}

export function filterCalendars(calendars, { category = 'all', query = '', favorites = null } = {}) {
  const normalizedQuery = toSearchText(query).trim();

  return calendars.filter((calendar) => {
    const categoryId = calendar.category?.id ?? 'other';
    if (category === 'favorites') {
      if (!favorites?.has(calendar.id)) return false;
    } else if (category && category !== 'all' && categoryId !== category) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    if (!searchIndex.has(calendar)) {
      searchIndex.set(calendar, [...new Set([
        calendar.title, calendar.description, calendar.category?.label, ...(calendar.keywords ?? []),
        ...(calendar.eventSeries ? calendar.eventSeries.map(([summary])=>summary)
          : (calendar.events ?? calendar.previewEvents ?? []).map(event => event.summary)),
      ].map(toSearchText))]);
    }
    return searchIndex.get(calendar).some(value => value.includes(normalizedQuery));

  });
}

// Starred calendars stay at the front of the shelf in every sort order.
export function sortCalendars(calendars, sortMode = 'eventCount', favorites = null) {
  const sorted = orderCalendars(calendars, sortMode);
  if (!favorites?.size) return sorted;
  return [...sorted.filter(c => favorites.has(c.id)), ...sorted.filter(c => !favorites.has(c.id))];
}

function orderCalendars(calendars, sortMode) {
  const sorted = [...calendars];

  if (sortMode === 'name') {
    return sorted.sort((a, b) => String(a.title ?? '').localeCompare(String(b.title ?? ''), 'zh-CN'));
  }

  if (sortMode === 'theme') {
    return sorted.sort((a, b) => {
      const categoryCompare = String(a.category?.label ?? '').localeCompare(String(b.category?.label ?? ''), 'zh-CN');
      return categoryCompare || String(a.title ?? '').localeCompare(String(b.title ?? ''), 'zh-CN');
    });
  }

  return sorted.sort((a, b) => {
    const countCompare = (b.eventCount ?? 0) - (a.eventCount ?? 0);
    return countCompare || String(a.title ?? '').localeCompare(String(b.title ?? ''), 'zh-CN');
  });
}

export function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isValidDateKey(value) {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(0, 0, 0, 0);

  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function buildMonthGrid(year, month) {
  const firstOfMonth = new Date(year, month - 1, 1);
  const mondayOffset = (firstOfMonth.getDay() + 6) % 7;
  const start = new Date(year, month - 1, 1 - mondayOffset);
  const todayKey = toDateKey(new Date());

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
    return {
      date: toDateKey(date),
      day: date.getDate(),
      weekday: (date.getDay() + 6) % 7,
      isCurrentMonth: date.getMonth() === month - 1,
      isToday: toDateKey(date) === todayKey,
    };
  });
}

function* calendarEvents(calendar) {
  if (Array.isArray(calendar.eventSeries)) {
    for (const [summary, dates, details] of calendar.eventSeries) {
      for (let i = 0; i + 8 <= dates.length; i += 8) {
        yield {...details, summary, date:`${dates.slice(i,i+4)}-${dates.slice(i+4,i+6)}-${dates.slice(i+6,i+8)}`};
      }
    }
    return;
  }
  yield* calendar.events ?? calendar.previewEvents ?? [];
}

const compareEvents = (a, b) => String(a.date ?? '').localeCompare(String(b.date ?? '')) ||
  String(a.summary ?? '').localeCompare(String(b.summary ?? ''), 'zh-CN');

// Cards preview what is coming next for the visitor, not the first events of
// the year the index happened to be built in.
export function upcomingEvents(calendar, fromKey = toDateKey(new Date()), limit = 5) {
  const upcoming = [];
  const ranges = new Set();
  for (const event of [...calendarEvents(calendar)].filter(event => String(event.date ?? '') >= fromKey).sort(compareEvents)) {
    const range = eventRangeKey(event);
    if (range && ranges.has(range)) continue;
    if (range) ranges.add(range);
    upcoming.push(event);
    if (upcoming.length >= limit) break;
  }
  // Nothing left ahead: show the latest ones instead of an empty card.
  if (!upcoming.length) return {events: [...calendarEvents(calendar)].sort(compareEvents).slice(-limit), upcoming: false};
  return {events: upcoming, upcoming: true};
}

// Events whose own title matches the search, each at its next date (or its
// last one, once it is over), soonest first.
export function searchEvents(calendars, query, fromKey = toDateKey(new Date()), limit = 6) {
  const wanted = toSearchText(query).trim();
  if (!wanted) return {events: [], total: 0};
  const found = [];
  for (const calendar of calendars) {
    const next = new Map();
    for (const event of calendarEvents(calendar)) {
      if (!toSearchText(event.summary).includes(wanted)) continue;
      const known = next.get(event.summary);
      const better = !known || (event.date >= fromKey
        ? known.date < fromKey || event.date < known.date
        : known.date < fromKey && event.date > known.date);
      if (better) next.set(event.summary, event);
    }
    for (const event of next.values()) {
      found.push({...event, calendarId: calendar.id, calendarTitle: calendar.title, category: calendar.category, visual: calendar.visual});
    }
  }
  found.sort((a, b) => Number(a.date < fromKey) - Number(b.date < fromKey) || compareEvents(a, b));
  return {events: found.slice(0, limit), total: found.length};
}

// WeChat, QQ and similar in-app browsers block webcal: links and file
// downloads, so both ways of adding a calendar silently fail there.
export function isInAppBrowser(userAgent = '') {
  return /MicroMessenger|\bQQ\/|Weibo|DingTalk|AlipayClient/i.test(userAgent);
}

// Google Calendar has no webcal handler on Android; its "add by URL" page
// takes the feed address as cid and subscribes the signed-in account.
export function createGoogleCalendarUrl(webcalUrl) {
  const feed = sanitizeCopyUrl(webcalUrl);
  if (!feed) return '';
  return `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(feed.replace(/^https?:\/\//i, 'webcal://'))}`;
}

// Google's "new event" page, filled in with one event. Yearly events keep
// repeating, multi-day ones keep their span and timed ones their exact hour.
export function createGoogleEventUrl(event, {description = '', sourceUrl = '', rule = ''} = {}) {
  const date = String(event?.date ?? '');
  if (!isValidDateKey(date)) return '';
  const compact = key => key.replaceAll('-', '');
  const utc = value => new Date(value).toISOString().replace(/[-:]|\.\d{3}/g, '');
  let dates;
  if (event.localStart) {
    if (Number.isNaN(Date.parse(event.localStart))) return '';
    dates = `${utc(event.localStart)}/${utc(event.localEnd ?? event.localStart)}`;
  } else {
    const end = new Date(`${event.rangeEnd ?? date}T12:00:00Z`);
    end.setUTCDate(end.getUTCDate() + 1);
    dates = `${compact(event.rangeStart ?? date)}/${compact(end.toISOString().slice(0, 10))}`;
  }
  const params = new URLSearchParams({action: 'TEMPLATE', text: String(event.summary ?? ''), dates});
  const details = [description, sourceUrl].filter(Boolean).join('\n');
  if (details) params.set('details', details);
  if (!event.oneOff) params.set('recur', `RRULE:${rule || 'FREQ=YEARLY'}`);
  return `https://calendar.google.com/calendar/render?${params}`;
}

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
export function formatDayLabel(key) {
  if (!isValidDateKey(String(key ?? ''))) return String(key ?? '');
  const date = new Date(`${key}T12:00:00`);
  return `${date.getMonth() + 1}月${date.getDate()}日 ${WEEKDAYS[date.getDay()]}`;
}

// "12月10日 周四", with the year in front when it is not the current one.
export function formatEventDate(key, todayKey = toDateKey(new Date())) {
  const value = String(key ?? '');
  if (!isValidDateKey(value)) return value || '日期待整理';
  const label = formatDayLabel(value);
  return value.slice(0, 4) === String(todayKey).slice(0, 4) ? label : `${value.slice(0, 4)}年${label}`;
}

export function daysBetween(fromKey, toKey) {
  const day = (key) => {
    const [y, m, d] = String(key).split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  const diff = (day(toKey) - day(fromKey)) / 86400000;
  return Number.isFinite(diff) ? Math.round(diff) : NaN;
}

// A short countdown for the next few months; nothing for the past or far away.
export function relativeDayLabel(key, todayKey = toDateKey(new Date())) {
  const days = daysBetween(todayKey, key);
  if (!Number.isFinite(days) || days < 0 || days > 99) return '';
  return days === 0 ? '今天' : days === 1 ? '明天' : days === 2 ? '后天' : `${days} 天后`;
}

// Years since an anniversary began, when the calendar says where it began.
// Round numbers (and the first year) are worth a little celebration.
export function anniversaryOf(event) {
  const since = Number(event?.since);
  const year = Number(String(event?.date ?? '').slice(0, 4));
  if (!Number.isInteger(since) || !Number.isInteger(year) || since < 1000) return null;
  const years = year - since;
  if (years < 1 || years > 500) return null;
  return {years, milestone: years === 1 || years % 5 === 0, label: `${years} 周年`};
}

function anniversaryBadge(event, className = 'anniversary') {
  const info = anniversaryOf(event);
  if (!info) return null;
  const badge = document.createElement('span');
  badge.className = info.milestone ? `${className} is-milestone` : className;
  badge.textContent = info.milestone ? `🎉 ${info.label}` : info.label;
  return badge;
}

// Events of every calendar in the next few days, for the "coming up" list.
function eventRangeKey(event) {
  return event.rangeStart ? JSON.stringify([event.calendarId,event.summary,event.rangeStart,event.rangeEnd]) : '';
}

export function upcomingAcrossCalendars(grouped, fromKey, days = 14, limit = 6, include = null) {
  const start = new Date(`${fromKey}T12:00:00`);
  const result = [];
  const ranges = new Set();
  for (let offset = 0; offset < days && result.length < limit; offset += 1) {
    const day = new Date(start);
    day.setDate(start.getDate() + offset);
    const key = toDateKey(day);
    for (const event of grouped.get(key) ?? []) {
      if (result.length >= limit) break;
      if (include && !include(event)) continue;
      const range = eventRangeKey(event);
      if (range && ranges.has(range)) continue;
      if (range) ranges.add(range);
      result.push({...event, date: key, daysAway: offset});
    }
  }
  return result;
}

export function groupEventsByDate(calendars) {
  const grouped = new Map();

  for (const calendar of calendars) {
    for (const event of calendarEvents(calendar)) {
      const date = String(event.date ?? '');
      if (!isValidDateKey(date)) {
        continue;
      }

      const enrichedEvent = {
        ...event,
        calendarId: event.calendarId ?? calendar.id,
        calendarTitle: event.calendarTitle ?? calendar.title,
        category: event.category ?? calendar.category,
        visual: event.visual ?? calendar.visual,
        downloadUrl: calendar.downloadUrl,
        importUrl: calendar.importUrl,
        quietUrl: calendar.quietUrl,
        remindUrl: calendar.remindUrl,
        webcalUrl: calendar.webcalUrl,
        notesUrl: calendar.notesUrl,
      };
      if (!grouped.has(date)) {
        grouped.set(date, []);
      }
      grouped.get(date).push(enrichedEvent);
    }
  }

  // What happens on the day itself comes first; a season or exhibition that has
  // been running for weeks follows, so it doesn't head every day it covers.
  const underway = event => Number(Boolean(event.rangeStart) && String(event.rangeStart) < String(event.date));
  for (const events of grouped.values()) {
    events.sort((a, b) => underway(a) - underway(b) || String(a.calendarTitle ?? '').localeCompare(String(b.calendarTitle ?? ''), 'zh-CN') || String(a.summary ?? '').localeCompare(String(b.summary ?? ''), 'zh-CN'));
  }

  return grouped;
}

export function getYearOptions(calendars, currentYear = new Date().getFullYear(), grouped = groupEventsByDate(calendars)) {
  const years = new Set([...grouped.keys()].map(date => Number(date.slice(0,4))));

  if (years.size === 0) {
    return [currentYear - 2, currentYear - 1, currentYear, currentYear + 1, currentYear + 2];
  }

  const min = Math.min(...years, currentYear);
  const max = Math.max(...years, currentYear);
  return Array.from({ length: max - min + 1 }, (_, index) => min + index);
}

const CONTROL_CHARACTER_PATTERN = /[\u0000-\u001f\u007f]/;
const ABSOLUTE_SCHEME_PATTERN = /^[a-z][a-z0-9+.-]*:/i;
const SAFE_DOWNLOAD_PROTOCOLS = new Set(['http:', 'https:']);
const SAFE_COPY_PROTOCOLS = new Set(['http:', 'https:', 'webcal:']);

function normalizeCalendarUrl(value) {
  if (typeof value !== 'string') {
    return '';
  }

  if (CONTROL_CHARACTER_PATTERN.test(value)) {
    return '';
  }

  return value.trim();
}

function splitPath(url) {
  return url.split(/[?#]/, 1)[0];
}

function hasUnsafePathSegment(path) {
  return path.split('/').some((segment) => {
    if (!segment) {
      return false;
    }

    try {
      const decodedSegment = decodeURIComponent(segment);
      return decodedSegment === '.' || decodedSegment === '..' || decodedSegment.includes('/') || decodedSegment.includes('\\');
    } catch {
      return true;
    }
  });
}

function isSafeRelativeIcsPath(url) {
  if (!url || url.startsWith('//') || url.startsWith('?') || url.startsWith('#') || url.includes('\\') || ABSOLUTE_SCHEME_PATTERN.test(url)) {
    return false;
  }

  const path = splitPath(url);
  if (!path || !path.toLocaleLowerCase().endsWith('.ics')) {
    return false;
  }

  if (path.startsWith('./')) {
    const sameDirectoryPath = path.slice(2);
    return Boolean(sameDirectoryPath) && !sameDirectoryPath.includes('/') && !hasUnsafePathSegment(sameDirectoryPath);
  }

  if (!path.startsWith('/') && path.includes('/')) {
    return false;
  }

  return !hasUnsafePathSegment(path);
}

function sanitizeAbsoluteUrl(value, allowedProtocols) {
  try {
    const url = new URL(value);
    if (!allowedProtocols.has(url.protocol)) {
      return '';
    }
    if (url.protocol === 'webcal:' && !value.toLocaleLowerCase().startsWith('webcal://')) {
      return '';
    }
    return url.href;
  } catch {
    return '';
  }
}

export function sanitizeDownloadUrl(value) {
  const url = normalizeCalendarUrl(value);
  if (!url) {
    return '';
  }

  if (isSafeRelativeIcsPath(url)) {
    return url;
  }

  return sanitizeAbsoluteUrl(url, SAFE_DOWNLOAD_PROTOCOLS);
}

export function sanitizeCopyUrl(value) {
  const url = normalizeCalendarUrl(value);
  if (!url) {
    return '';
  }

  if (isSafeRelativeIcsPath(url)) {
    return url;
  }

  return sanitizeAbsoluteUrl(url, SAFE_COPY_PROTOCOLS);
}

function isSafeHttpUrl(value) {
  return Boolean(sanitizeAbsoluteUrl(value, SAFE_DOWNLOAD_PROTOCOLS));
}

export function createSubscriptionUrl(downloadUrl) {
  const safeDownloadUrl = sanitizeDownloadUrl(downloadUrl);
  if (!safeDownloadUrl || !isSafeHttpUrl(safeDownloadUrl)) {
    return '';
  }

  return safeDownloadUrl.replace(/^https?:\/\//i, 'webcal://');
}

export function sanitizeSubscriptionUrl(webcalUrl, downloadUrl) {
  const safeWebcalUrl = sanitizeCopyUrl(webcalUrl);
  if (safeWebcalUrl && safeWebcalUrl.toLocaleLowerCase().startsWith('webcal://')) {
    return safeWebcalUrl;
  }

  return createSubscriptionUrl(downloadUrl);
}

function createButton(label, type = 'button') {
  const button = document.createElement('button');
  button.type = type;
  button.textContent = label;
  return button;
}

function renderStats(index) {
  const statCalendars = document.getElementById('stat-calendars');
  const statEvents = document.getElementById('stat-events');
  const statUpdated = document.getElementById('stat-updated');

  if (statCalendars) {
    statCalendars.textContent = String(index.totalCalendars ?? state.calendars.length);
  }
  if (statEvents) {
    statEvents.textContent = String(index.totalEvents ?? state.calendars.reduce((sum, calendar) => sum + (calendar.eventCount ?? 0), 0));
  }
  if (statUpdated) {
    statUpdated.textContent = index.generatedAt ? new Date(index.generatedAt).toLocaleDateString('zh-CN') : '未知';
  }
}

function renderCategoryFilters() {
  const container = document.getElementById('category-filters');
  if (!container) {
    return;
  }

  const chips = [];
  const allButton = createButton(`全部 (${state.calendars.length})`);
  allButton.dataset.category = 'all';
  allButton.className = state.selectedCategory === 'all' ? 'chip is-active' : 'chip';
  allButton.setAttribute('aria-pressed', String(state.selectedCategory === 'all'));
  chips.push(allButton);

  if (state.favorites.size || state.selectedCategory === 'favorites') {
    const count = state.calendars.filter(calendar => state.favorites.has(calendar.id)).length;
    const button = createButton(`★ 我的收藏 (${count})`);
    button.dataset.category = 'favorites';
    button.className = state.selectedCategory === 'favorites' ? 'chip chip--favorites is-active' : 'chip chip--favorites';
    button.setAttribute('aria-pressed', String(state.selectedCategory === 'favorites'));
    chips.push(button);
  }

  for (const category of state.categories) {
    const count = state.calendars.filter((calendar) => calendar.category?.id === category.id).length;
    if (!count && state.selectedCategory !== category.id) continue;
    const button = createButton(`${category.emoji ?? ''} ${category.label} (${count})`.trim());
    button.dataset.category = category.id;
    button.className = state.selectedCategory === category.id ? 'chip is-active' : 'chip';
    button.setAttribute('aria-pressed', String(state.selectedCategory === category.id));
    chips.push(button);
  }

  container.replaceChildren(...chips);
}

const motionOK = () => hasDocument && !matchMedia('(prefers-reduced-motion: reduce)').matches;

// Restart a one-shot CSS animation class, even on a quick second tap.
function replayClass(element, className, ms = 700) {
  if (!element) return;
  element.classList.remove(className);
  void element.getBoundingClientRect();
  element.classList.add(className);
  clearTimeout(element[`${className}Timer`]);
  element[`${className}Timer`] = setTimeout(() => element.classList.remove(className), ms);
}

const CONFETTI_COLORS = ['#ff8fb0', '#ffd75e', '#7fe0c9', '#8fb4ff', '#c9a7ff', '#ff9f7a'];
// A small burst of paper confetti from a point on screen: plain spans with a
// CSS transform animation, removed again after a second and a half.
export function confettiPieces(count, random = Math.random, {carrots = false} = {}) {
  return Array.from({length: count}, (_, index) => {
    const carrot = carrots && index % 3 === 0;
    const angle = (index / count) * Math.PI * 2 + random() * 0.6;
    const distance = 70 + random() * 110;
    return {
      x: Math.round(Math.cos(angle) * distance),
      y: Math.round(Math.sin(angle) * distance * 0.8 - 60 - random() * 60),
      rotate: Math.round(random() * 720 - 360),
      color: carrot ? '#ff8a2a' : CONFETTI_COLORS[index % CONFETTI_COLORS.length],
      round: !carrot && random() < 0.35,
      carrot,
      delay: Math.round(random() * 90),
    };
  });
}

// Carrot bits join the confetti whenever the 蓝吉他 (五月天) world is involved.
function wantsCarrots(origin, events = []) {
  return state.theme === 'guitar'
    || Boolean(origin?.closest?.('[data-mascot="guitar"]'))
    || events.some(event => mascotFor(event) === 'guitar');
}

function burstConfetti(origin, count = 26, events = []) {
  if (!motionOK() || !origin) return;
  const rect = origin.getBoundingClientRect();
  if (!rect.width && !rect.height) return;
  const layer = document.createElement('div');
  layer.className = 'confetti';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.setProperty('--cx', `${Math.round(rect.left + rect.width / 2)}px`);
  layer.style.setProperty('--cy', `${Math.round(rect.top + rect.height / 2)}px`);
  for (const piece of confettiPieces(count, Math.random, {carrots: wantsCarrots(origin, events)})) {
    const bit = document.createElement('i');
    if (piece.round) bit.className = 'is-round';
    if (piece.carrot) bit.className = 'is-carrot';
    bit.style.setProperty('--x', `${piece.x}px`);
    bit.style.setProperty('--y', `${piece.y}px`);
    bit.style.setProperty('--r', `${piece.rotate}deg`);
    bit.style.setProperty('--c', piece.color);
    bit.style.setProperty('--d', `${piece.delay}ms`);
    layer.append(bit);
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), 1500);
}

function sayLine(bubble, id) {
  if (!bubble) return;
  const line = pickLine(id, bubble.dataset.line);
  bubble.dataset.line = line;
  bubble.textContent = line;
  bubble.hidden = false;
  replayClass(bubble, 'is-popping', 400);
  clearTimeout(bubble.hideTimer);
  bubble.hideTimer = setTimeout(() => { bubble.hidden = true; }, 2600);
}

function applyTheme(id, origin) {
  const theme = hasMascot(id) ? id : 'pagey';
  const previous = state.theme;
  state.theme = theme;
  const change = () => {
    if (theme === 'pagey') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
    for (const button of document.querySelectorAll('#theme-options button')) {
      button.setAttribute('aria-pressed', String(button.dataset.theme === theme));
    }
  };
  if (!origin || !motionOK() || !document.startViewTransition || theme === previous) {
    change();
    return;
  }
  const rect = origin.getBoundingClientRect();
  const x = Math.round(rect.left + rect.width / 2);
  const y = Math.round(rect.top + rect.height / 2);
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const transition = document.startViewTransition(change);
  transition.ready?.then(() => {
    document.documentElement.animate(
      {clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${Math.ceil(radius)}px at ${x}px ${y}px)`]},
      {duration: 520, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', pseudoElement: '::view-transition-new(root)'});
  }).catch(() => {});
}

// Light, dark or as the device. index.html holds the switch itself, since it
// has to run before the first paint.
function bindScheme() {
  const options = document.getElementById('scheme-options');
  if (!options || typeof globalThis.applyColorScheme !== 'function') { options?.remove(); return; }
  const sync = () => {
    for (const button of options.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.scheme === state.scheme));
  };
  sync();
  options.addEventListener('click', event => {
    const button = event.target.closest('button[data-scheme]');
    if (!button) return;
    state.scheme = button.dataset.scheme;
    globalThis.applyColorScheme(state.scheme);
    savePrefs();
    sync();
  });
}

function renderThemePicker() {
  const container = document.getElementById('theme-options');
  if (!container) return;
  container.replaceChildren(...themeOptions(state.calendars).map(id => {
    const button = createButton('');
    button.className = 'theme-option';
    button.dataset.theme = id;
    button.setAttribute('aria-pressed', String(id === state.theme));
    button.setAttribute('aria-label', `${MASCOTS[id].theme}主题（${MASCOTS[id].name}）`);
    button.append(mascotSvg(id, 'mascot theme-option__mascot'));
    appendText(button, 'span', MASCOTS[id].name, 'theme-option__name');
    return button;
  }));
  const count = document.getElementById('theme-count');
  if (count) count.textContent = String(container.children.length);
  revealActiveTheme(false);
  updateThemeRail();
}

// The skin strip is one swipeable row; it keeps the chosen mascot in view.
function revealActiveTheme(smooth = true) {
  const container = document.getElementById('theme-options');
  const active = container?.querySelector('[aria-pressed="true"]');
  if (!container || !active || container.closest('.is-expanded')) return;
  const left = active.offsetLeft - (container.clientWidth - active.offsetWidth) / 2;
  container.scrollTo({left: Math.max(0, left), behavior: smooth && motionOK() ? 'smooth' : 'auto'});
}

function updateThemeRail() {
  const container = document.getElementById('theme-options');
  const rail = container?.parentElement;
  if (!container || !rail) return;
  const max = container.scrollWidth - container.clientWidth;
  rail.classList.toggle('can-back', container.scrollLeft > 4);
  rail.classList.toggle('can-forward', container.scrollLeft < max - 4);
}

function bindThemePicker() {
  const container = document.getElementById('theme-options');
  const bubble = document.getElementById('mascot-says');
  const picker = container?.closest('.theme-picker');
  let railFrame = 0;
  container?.addEventListener('scroll', () => {
    cancelAnimationFrame(railFrame);
    railFrame = requestAnimationFrame(updateThemeRail);
  }, {passive: true});
  picker?.addEventListener('click', event => {
    const nudge = event.target.closest('[data-nudge]');
    if (nudge && container) {
      container.scrollBy({left: Number(nudge.dataset.nudge) * container.clientWidth * 0.8, behavior: motionOK() ? 'smooth' : 'auto'});
      return;
    }
    const expand = event.target.closest('#theme-expand');
    if (!expand || !picker) return;
    const open = !picker.classList.contains('is-expanded');
    picker.classList.toggle('is-expanded', open);
    expand.setAttribute('aria-expanded', String(open));
    expand.firstChild.textContent = open ? '收起 ' : '全部 ';
    if (!open) revealActiveTheme(false);
    updateThemeRail();
  });
  addEventListener('resize', () => { cancelAnimationFrame(railFrame); railFrame = requestAnimationFrame(updateThemeRail); }, {passive: true});
  container?.addEventListener('click', event => {
    const button = event.target.closest('button[data-theme]');
    if (!button) return;
    const id = button.dataset.theme;
    applyTheme(id, button);
    savePrefs();
    replayClass(button, 'is-hopping');
    sayLine(bubble, id);
    if (bubble && !bubble.hidden) bubble.textContent = `${MASCOTS[id].name}：${bubble.textContent}`;
  });
}

function createCover(calendar) {
  const cover = document.createElement('div');
  cover.className = 'card__cover';

  if (calendar.visual?.image) {
    const image = document.createElement('img');
    image.src = calendar.visual.image;
    image.alt = '';
    image.loading = 'lazy';
    image.addEventListener('error', () => image.remove(), { once: true });
    cover.append(image);
  }

  const id = mascotFor(calendar);
  const mascot = createButton('');
  mascot.className = 'card__mascot';
  mascot.dataset.mascot = id;
  mascot.setAttribute('aria-label', `和${MASCOTS[id].name}打个招呼`);
  mascot.append(mascotSvg(id));
  const bubble = appendText(cover, 'span', '', 'card__bubble');
  bubble.hidden = true;
  bubble.setAttribute('aria-live', 'polite');
  cover.append(mascot);
  if (calendar.id) cover.append(favoriteButton(calendar));
  return cover;
}

function favoriteButton(calendar) {
  const button = createButton('');
  button.className = 'card__fav';
  button.dataset.favorite = calendar.id;
  syncFavoriteButton(button, calendar.title ?? '这份日历');
  return button;
}

function syncFavoriteButton(button, title = button.dataset.title) {
  const on = state.favorites.has(button.dataset.favorite);
  button.dataset.title = title;
  button.setAttribute('aria-pressed', String(on));
  button.setAttribute('aria-label', on ? `取消收藏「${title}」` : `收藏「${title}」`);
  button.textContent = on ? '★' : '☆';
}

// Stars live in the viewer's own browser only: a personal shelf on top of
// the shared one, used for ordering, the 我的收藏 filter and quick views.
function toggleFavorite(id, origin) {
  if (!id) return;
  const adding = !state.favorites.has(id);
  if (adding) state.favorites.add(id);
  else state.favorites.delete(id);
  savePrefs();
  if (adding) burstConfetti(origin, 10);
  // Only a star inside the shelf is rebuilt; the shared-calendar card's star survives.
  const refocus = document.activeElement === origin && Boolean(origin?.closest('#calendar-grid'));
  const favoritesView = state.selectedCategory === 'favorites';
  if (!state.favorites.size && favoritesView) state.selectedCategory = 'all';
  if (!state.favorites.size) {
    state.upcomingScope = 'all';
    if (state.agendaScope === 'favorites') state.agendaScope = 'all';
  }
  refreshFavorites();
  // Hand focus back to the same star without scrolling the page out from
  // under the viewer.
  for (const button of document.querySelectorAll('.card__fav')) {
    if (button.dataset.favorite !== id) continue;
    syncFavoriteButton(button);
    if (adding) replayClass(button, 'is-popping', 500);
    if (refocus && button.closest('#calendar-grid')) button.focus({preventScroll: true});
  }
  if (!favoritesView) setStatus(adding ? '已收藏，已排到最前面。' : '已取消收藏，恢复原来的顺序。');
}

// Tap a card's mascot: it hops and says something; five quick taps in a row
// set off a little confetti easter egg.
function bindCardMascots() {
  // Delegated from the document, so the shared-calendar card above the hero works too.
  document.addEventListener('click', event => {
    const star = event.target.closest('.card__fav');
    if (star) {
      toggleFavorite(star.dataset.favorite, star);
      return;
    }
    const mascot = event.target.closest('.card__mascot');
    if (!mascot) return;
    replayClass(mascot, 'is-hopping');
    sayLine(mascot.parentElement.querySelector('.card__bubble'), mascot.dataset.mascot);
    const now = Date.now();
    mascot.taps = now - (mascot.lastTap ?? 0) < 600 ? (mascot.taps ?? 0) + 1 : 1;
    mascot.lastTap = now;
    if (mascot.taps >= 5) {
      mascot.taps = 0;
      burstConfetti(mascot, 34);
      const bubble = mascot.parentElement.querySelector('.card__bubble');
      if (bubble) bubble.textContent = '被你发现啦！🎉';
    }
  });
}

function sleepingMascot(text) {
  const box = document.createElement('div');
  box.className = 'mascot-empty';
  const art = document.createElement('span');
  art.className = 'mascot-empty__art';
  art.append(mascotSvg(state.theme, 'mascot mascot--sleepy'));
  appendText(art, 'span', 'z z', 'mascot-empty__zz');
  box.append(art);
  appendText(box, 'p', text);
  return box;
}

function miniMascot(calendarLike) {
  return mascotSvg(mascotFor(calendarLike), 'mascot mascot--mini');
}

export function sanitizeImportUrl(value, quiet = false) {
  const url = normalizeCalendarUrl(value);
  const prefix = quiet ? './import-quiet/' : './import/';
  const file = url.startsWith(prefix) ? url.slice(prefix.length) : '';
  return file && !file.includes('/') && !/[?#]/.test(file) && isSafeRelativeIcsPath(file) ? url : '';
}

function makeCalendarLink(url, label, description, download = false, className = 'button') {
  if (!url) return null;
  const link = document.createElement('a');
  link.href = url;
  link.className = className;
  link.textContent = label;
  link.title = description;
  if (download) link.download = '';
  return link;
}

// Action names describe the whole calendar, even when launched from one date.
function createAddCalendar(calendar, {event = null} = {}) {
  const detail = document.createElement('details');
  detail.className = 'calendar-add';
  const summary = appendText(detail, 'summary', '添加到日历', 'button button--primary calendar-add__toggle');
  const title = calendar.calendarTitle ?? calendar.title ?? '';
  const subject = event ? event.summary : title;
  if (subject) summary.setAttribute('aria-label', `${summary.textContent}：${subject}`);
  const body = document.createElement('div');
  body.className = 'calendar-add__body';
  detail.append(body);
  const subscriptionSource = sanitizeDownloadUrl(calendar.downloadUrl) || sanitizeDownloadUrl(calendar.url);
  if (isInAppBrowser(navigator.userAgent)) {
    appendText(body, 'p', '请先在 Safari 或系统浏览器打开此页，再添加日历。', 'calendar-add__explain');
    body.append(makeCalendarLink('#in-app-notice', '查看打开方法', '内置浏览器的打开方法', false, 'link-button'));
    return detail;
  }

  if (event) {
    const single = document.createElement('div');
    single.className = 'calendar-add__single';
    single.hidden = true;
    body.append(single);
    loadNotes(event).then(notes => fillSingleEvent(single, event, notes[event.summary]));
  }

  const subscription = makeCalendarLink(sanitizeSubscriptionUrl(calendar.webcalUrl, subscriptionSource),
    'Apple 日历 / 系统日历', '订阅整份日历，自动更新');
  const google = makeCalendarLink(createGoogleCalendarUrl(subscriptionSource && calendar.webcalUrl),
    'Google 日历', '在 Google 日历网页中订阅，手机随账号同步');
  const copyUrl = sanitizeCopyUrl(subscriptionSource);
  if (subscription || google || copyUrl) {
    appendText(body, 'h3', event ? `订阅整份「${title}」` : '订阅 · 自动更新', 'calendar-add__heading');
    appendText(body, 'p', '只读，不能逐条删除；不想看时可取消整份订阅。', 'calendar-add__explain');
    const choices = document.createElement('div');
    choices.className = 'calendar-add__options';
    if (subscription) choices.append(subscription);
    if (google) { google.target = '_blank'; google.rel = 'noopener'; choices.append(google); }
    const reminding = sanitizeDownloadUrl(calendar.remindUrl);
    let remind = null;
    if (copyUrl) {
      const copy = createButton('复制订阅地址');
      copy.className = 'link-button';
      copy.addEventListener('click', async () => {
        const copied = await copyText(remind?.checked ? reminding : copyUrl, body, '订阅地址，手动复制');
        setTemporaryLabel(copy, copied ? '已复制订阅地址' : '请手动复制下方地址', '复制订阅地址');
      });
      choices.append(copy);
    }
    if (reminding && subscription) {
      const plain = subscription.href;
      const label = document.createElement('label');
      label.className = 'calendar-add__remind';
      remind = document.createElement('input');
      remind.type = 'checkbox';
      label.append(remind);
      appendText(label, 'span', '提前一天提醒我（上午 9 点）');
      const hint = appendText(body, 'p', '系统询问时，不要勾选「移除提醒」。Google 日历不采用订阅自带的提醒，要在它的设置里打开通知。', 'calendar-add__explain');
      hint.hidden = true;
      remind.addEventListener('change', () => {
        subscription.href = remind.checked ? createSubscriptionUrl(reminding) : plain;
        hint.hidden = !remind.checked;
      });
      body.append(label, hint);
    }
    body.append(choices);
  }
  if (event) {
    const more = makeCalendarLink(`#cal-${encodeURIComponent(calendar.calendarId)}`, '下载可编辑版等更多方式', '跳到这份日历的卡片', false, 'link-button');
    // The card may be filtered out right now; bring the whole shelf back first.
    more.addEventListener('click', () => {
      if (!document.getElementById(`cal-${calendar.calendarId}`)) resetCalendarFilters();
    });
    body.append(more);
    return detail;
  }

  const editable = makeCalendarLink(sanitizeImportUrl(calendar.importUrl),
    '下载可编辑版 .ics', '导入自己新建的日历，不会随源文件更新', true);
  const quiet = makeCalendarLink(sanitizeImportUrl(calendar.quietUrl,true),
    '下载无提醒版 .ics', '同一份可编辑日历，只移除文件自带提醒', true);
  if (editable || quiet) {
    appendText(body, 'h3', '导入 · 可以逐条删除', 'calendar-add__heading');
    appendText(body, 'p', '下载到一份新建的空白日历，不会自动更新。两种方式选一种，避免重复。', 'calendar-add__explain');
    const choices = document.createElement('div');
    choices.className = 'calendar-add__options';
    if (editable) choices.append(editable);
    if (quiet) {
      quiet.download = decodeURIComponent(quiet.getAttribute('href').split('/').pop()).replace(/\.ics$/i,'-无提醒.ics');
      choices.append(quiet);
    }
    body.append(choices);
  }
  if (!subscription && !google && !copyUrl && !editable && !quiet)
    appendText(body, 'p', '暂时没有可用的日历地址。', 'calendar-add__explain');
  return detail;
}

// ---------- Event notes ----------
// What each event is about, its source and its own .ics file. One small file
// per calendar, fetched when one of its events is first opened, so the page
// itself stays light.
const NOTES_PATTERN = /^notes\/[a-z0-9-]+\.json\?v=[0-9a-f]{10}$/;
const notesByUrl = new Map();
function loadNotes({notesUrl}) {
  if (typeof notesUrl !== 'string' || !NOTES_PATTERN.test(notesUrl)) return Promise.resolve({});
  if (!notesByUrl.has(notesUrl)) {
    notesByUrl.set(notesUrl, fetch(notesUrl).then(response => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    }).catch(() => {
      // Offline for a moment: the event still shows, and the next open retries.
      notesByUrl.delete(notesUrl);
      return {};
    }));
  }
  return notesByUrl.get(notesUrl);
}

export function singleEventUrl(notesUrl, id) {
  const slug = /^notes\/([a-z0-9-]+)\.json/.exec(notesUrl ?? '')?.[1];
  return slug && /^[0-9a-f]{8}$/.test(id ?? '') ? `event/${slug}-${id}.ics` : '';
}

function fillSingleEvent(box, event, note) {
  const file = singleEventUrl(event.notesUrl, note?.[2]);
  if (!file) return;
  const [description, sourceUrl, , rule] = note;
  appendText(box, 'h3', '只加这一条', 'calendar-add__heading');
  appendText(box, 'p', event.oneOff ? '只有这一次，前一天会提醒。' : '以后每年自动出现，前一天会提醒。', 'calendar-add__explain');
  const choices = document.createElement('div');
  choices.className = 'calendar-add__options';
  // No download attribute: iPhone then opens its own 添加到日历 sheet.
  choices.append(makeCalendarLink(file, '系统日历', '把这一条事件加进手机或电脑的日历'));
  const google = makeCalendarLink(createGoogleEventUrl(event, {description, sourceUrl: sourceLink(sourceUrl), rule}), 'Google 日历', '在 Google 日历里新建这一条事件');
  if (google) { google.target = '_blank'; google.rel = 'noopener'; choices.append(google); }
  box.append(choices);
  box.hidden = false;
}

function shiftMonth(offset) {
  const date = new Date(state.monthYear, state.month - 1 + offset, 1);
  state.monthYear = date.getFullYear();
  state.month = date.getMonth() + 1;
  state.selectedDate = toDateKey(new Date(state.monthYear, state.month - 1, 1));
  syncMonthSelects();
  renderMonthCalendar();
}

function syncMonthSelects() {
  const yearSelect = document.getElementById('month-year');
  const monthSelect = document.getElementById('month-select');

  if (yearSelect) {
    const years = getYearOptions(state.calendars, state.monthYear, state.monthEvents);
    const yearsKey = years.join(',');
    if (yearSelect.dataset.years !== yearsKey) {
      yearSelect.dataset.years = yearsKey;
      yearSelect.replaceChildren(...years.map((year) => {
      const option = document.createElement('option');
      option.value = String(year);
      option.textContent = `${year}年`;
      return option;
      }));
    }
    yearSelect.value = String(state.monthYear);
  }

  if (monthSelect) {
    monthSelect.value = String(state.month);
  }
}

const STARTS_WITH_EMOJI = /^\p{Extended_Pictographic}/u;

function renderMonthEventPill(event) {
  const pill = document.createElement('span');
  const eventColor = event.visual?.accent ?? event.visual?.colors?.[0] ?? event.category?.colors?.[0] ?? '#c7486c';
  pill.className = 'month-event-pill';
  pill.style.setProperty('--event-color', eventColor);
  const summary = String(event.summary ?? '未命名事件');
  // Most titles already open with their own emoji; only add the calendar's when they don't.
  if (!STARTS_WITH_EMOJI.test(summary)) {
    appendText(pill, 'span', `${event.visual?.emoji ?? event.category?.emoji ?? '•'} `, 'month-event-pill__emoji');
  }
  appendText(pill, 'span', summary, 'month-event-pill__text');
  if (anniversaryOf(event)?.milestone) pill.classList.add('is-milestone');
  return pill;
}

function visibleEvents(key) {
  const events = state.monthEvents.get(key) ?? [];
  return state.hiddenCalendars.size ? events.filter(event => !state.hiddenCalendars.has(event.calendarId)) : events;
}

function legendChip(calendar) {
  const shown = !state.hiddenCalendars.has(calendar.id);
  const button = createButton('');
  button.className = 'legend-chip';
  button.dataset.calendar = calendar.id;
  button.setAttribute('aria-pressed', String(shown));
  button.style.setProperty('--event-color', calendar.visual?.accent ?? calendar.visual?.colors?.[0] ?? '#c7486c');
  appendText(button, 'span', calendar.visual?.emoji ?? '•', 'legend-chip__emoji');
  appendText(button, 'span', calendar.title ?? '未命名日历');
  if (state.favorites.has(calendar.id)) appendText(button, 'span', '★', 'legend-chip__star');
  return button;
}

// Dozens of calendars: the month view keeps a one-line summary with quick
// choices, and the full list, grouped by category, opens on request.
function renderMonthLegend() {
  const legend = document.getElementById('month-legend');
  const summary = document.getElementById('legend-summary');
  const bar = document.getElementById('legend-bar');
  if (!legend) return;
  if (state.calendars.length < 2) {
    legend.replaceChildren();
    if (bar) bar.hidden = true;
    return;
  }
  if (bar) bar.hidden = false;
  const total = state.calendars.length;
  const shown = state.calendars.filter(calendar => !state.hiddenCalendars.has(calendar.id)).length;
  if (summary) {
    summary.replaceChildren();
    appendText(summary, 'span', '月历里显示 ');
    appendText(summary, 'strong', String(shown));
    appendText(summary, 'span', ` / ${total} 个日历`);
  }
  const favoritesOnly = state.favorites.size > 0 && state.calendars.every(calendar =>
    state.hiddenCalendars.has(calendar.id) !== state.favorites.has(calendar.id));
  for (const button of document.querySelectorAll('#legend-bar [data-legend]')) {
    const mode = button.dataset.legend;
    if (mode === 'favorites') {
      button.hidden = !state.favorites.size;
      button.setAttribute('aria-pressed', String(favoritesOnly));
    } else {
      button.setAttribute('aria-pressed', String(shown === total));
    }
  }

  const groups = [];
  const order = state.categories.length ? state.categories : [];
  const byCategory = new Map();
  for (const calendar of state.calendars) {
    const id = calendar.category?.id ?? 'other';
    if (!byCategory.has(id)) byCategory.set(id, []);
    byCategory.get(id).push(calendar);
  }
  const known = new Set(order.map(category => category.id));
  const categories = [...order, ...[...byCategory.keys()].filter(id => !known.has(id)).map(id => ({id, label: '其他', emoji: '🗓️'}))];
  for (const category of categories) {
    const members = byCategory.get(category.id);
    if (!members?.length) continue;
    const group = document.createElement('section');
    group.className = 'legend-group';
    const head = document.createElement('div');
    head.className = 'legend-group__head';
    appendText(head, 'h4', `${category.emoji ?? ''} ${category.label ?? '其他'}`.trim());
    const allShown = members.every(calendar => !state.hiddenCalendars.has(calendar.id));
    const toggle = createButton(allShown ? '这组都隐藏' : '这组都显示');
    toggle.className = 'legend-group__toggle';
    toggle.dataset.legendGroup = category.id;
    head.append(toggle);
    const chips = document.createElement('div');
    chips.className = 'legend-group__chips';
    chips.append(...members.map(legendChip));
    group.append(head, chips);
    groups.push(group);
  }
  legend.replaceChildren(...groups);
}

function renderMonthDayCell(day) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'month-day';
  button.dataset.date = day.date;
  button.tabIndex = day.date === state.selectedDate ? 0 : -1;
  button.setAttribute('aria-pressed', String(day.date === state.selectedDate));

  if (!day.isCurrentMonth) {
    button.classList.add('is-outside-month');
  }
  if (day.isToday) {
    button.classList.add('is-today');
  }
  if (day.date === state.selectedDate) {
    button.classList.add('is-selected');
  }

  const events = visibleEvents(day.date);
  button.setAttribute('aria-label', `${formatDayLabel(day.date)}，${events.length ? `${events.length} 个事件` : '无事件'}`);
  if (events.length) button.classList.add('has-events');
  appendText(button, 'span', String(day.day), 'month-day__number');

  for (const event of events.slice(0, 3)) {
    button.append(renderMonthEventPill(event));
  }

  if (events.length > 3) {
    appendText(button, 'span', `+${events.length - 3} 更多`, 'month-day__more');
  }


  return button;
}

function selectDate(key, keyboard = false) {
  const previous = state.selectedDate;
  const selected = new Date(`${key}T12:00:00`);
  const changedMonth = selected.getFullYear() !== state.monthYear || selected.getMonth() + 1 !== state.month;
  state.selectedDate = key;
  state.monthYear = selected.getFullYear();
  state.month = selected.getMonth() + 1;
  if (changedMonth) {
    const restoreFocus = keyboard || document.activeElement?.matches('#month-grid button');
    syncMonthSelects();
    renderMonthCalendar();
    if (restoreFocus) document.querySelector(`#month-grid [data-date="${key}"]`)?.focus({preventScroll:true});
  } else if (previous !== key) {
    for (const [date, active] of [[previous, false],[key, true]]) {
      const cell = document.querySelector(`#month-grid [data-date="${date}"]`);
      if (!cell) continue;
      cell.tabIndex = active ? 0 : -1;
      cell.classList.toggle('is-selected', active);
      cell.setAttribute('aria-pressed', String(active));
      if (active && keyboard) cell.focus({preventScroll:true});
    }
    updateDayDetail();
  }
}

// A show at 20:00 in Seoul is 19:00 for a visitor in Shanghai, and one in
// Mexico can fall on the next day. Null when both clocks read the same.
export function visitorTime(localStart, timeZone) {
  const at = new Date(localStart ?? '');
  if (Number.isNaN(at.getTime())) return null;
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit',
    day: '2-digit', hour: '2-digit', minute: '2-digit'}).formatToParts(at).map(({type, value}) => [type, value]));
  const date = `${parts.year}-${parts.month}-${parts.day}`;
  const time = `${parts.hour}:${parts.minute}`;
  return `${date}T${time}` === localStart.slice(0, 16) ? null : {date, time};
}

export function eventTiming(event, timeZone) {
  const parse = (s) => /^([0-9]{4}-[0-9]{2}-[0-9]{2})T([0-9]{2}:[0-9]{2})([+-][0-9]{2}:[0-9]{2})$/.exec(s ?? '');
  const start = parse(event.localStart);
  const end = parse(event.localEnd);
  if (start) {
    const ending = end ? `–${end[1] === start[1] ? '' : `${end[1]} `}${end[2]}` : '';
    const venue = `${event.rangeStart ? `${start[1]} ` : ''}${start[2]}${ending}`;
    const mine = visitorTime(event.localStart, timeZone);
    if (!mine) return venue;
    // Non-breaking spaces keep each label on the same line as its time.
    return `当地\u00a0${venue} · 你这里\u00a0${mine.date === start[1] ? '' : `${formatDayLabel(mine.date).split(' ')[0]} `}${mine.time}`;
  }
  if (event.rangeStart && event.rangeEnd) return `${event.rangeStart} 至 ${event.rangeEnd}`;
  return '';
}

function sourceLink(value) {
  if (typeof value !== 'string' || !/^https:\/\//i.test(value)) return '';
  try {
    const url = new URL(value);
    return url.hostname && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}

function renderDayDetailEvent(event) {
  const item = document.createElement('article');
  item.className = 'day-detail__event';
  item.dataset.summary = event.summary ?? '';
  appendText(item, 'h4', event.summary ?? '未命名事件');
  item.style.setProperty('--event-color', event.visual?.accent ?? event.visual?.colors?.[0] ?? '#c7486c');
  const badge = anniversaryBadge(event);
  if (badge) item.querySelector('h4').append(' ', badge);
  const from = appendText(item, 'p', event.calendarTitle ?? '未知日历', 'day-detail__calendar');
  from.prepend(miniMascot(event));
  const timing = eventTiming(event);
  if (timing || event.tentative) appendText(item,'p',[timing,event.tentative ? '时间待定' : ''].filter(Boolean).join(' · '),'day-detail__calendar');
  const story = appendText(item, 'p', '', 'day-detail__story');
  story.hidden = true;
  const add = createAddCalendar(event, {event});
  item.append(add);
  loadNotes(event).then(notes => {
    const [description, sourceUrl] = notes[event.summary] ?? [];
    if (!description) return;
    story.textContent = description;
    const source = sourceLink(sourceUrl);
    if (source) {
      story.append(' ');
      const link = appendText(story, 'a', '资料来源');
      link.href = source; link.target = '_blank'; link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', `「${event.summary}」的资料来源`);
    }
    story.hidden = false;
  });
  return item;
}

function renderSelectedDayDetail() {
  const detail = document.getElementById('day-detail');
  if (!detail) {
    return;
  }

  const events = visibleEvents(state.selectedDate);
  const head = document.createElement('div');
  head.className = 'day-detail__head';
  detail.append(head);
  if (state.sharedDay === state.selectedDate) appendText(head, 'p', '📮 朋友分享给你的这一天', 'day-detail__shared');
  const heading = appendText(head, 'h3', formatDayLabel(state.selectedDate));
  const soon = relativeDayLabel(state.selectedDate, state.todayKey);
  appendText(heading, 'small', [soon, events.length ? `${events.length} 个事件` : ''].filter(Boolean).map(part => ` · ${part}`).join(''));
  const key = state.selectedDate;
  const isToday = key === state.todayKey;
  const share = createButton(isToday ? '📮 分享今天' : '📮 分享这天');
  share.className = 'day-detail__share';
  share.setAttribute('aria-label', `${isToday ? '把今天' : `把 ${formatDayLabel(key)}`}的纪念日做成分享海报`);
  share.addEventListener('click', () => openDayShareSheet(key, share));
  head.append(share);

  if (events.length === 0) {
    detail.append(sleepingMascot('这一天还没有事件，适合发呆和喝奶茶。'));
    return;
  }

  const list = document.createElement('div');
  list.className = 'day-detail__list';
  list.append(...events.map(renderDayDetailEvent));
  detail.append(list);
}

function updateDayDetail() {
  document.getElementById('day-detail')?.replaceChildren();
  renderSelectedDayDetail();
}

function renderMonthCalendar() {
  const heading = document.getElementById('month-heading');
  const grid = document.getElementById('month-grid');
  if (!grid) {
    updateDayDetail();
    return;
  }

  if (heading) {
    heading.textContent = `${state.monthYear}年${state.month}月`;
  }

  const cells = buildMonthGrid(state.monthYear, state.month).map(renderMonthDayCell);
  grid.replaceChildren(...cells);
  renderMonthLegend();

  updateDayDetail();
}

// Arrow keys move by day or week, Home/End to the week's ends and
// PageUp/PageDown by month (clamped to the month's last day).
export function nextKeyboardDate(key, pressed) {
  const current = new Date(`${key}T12:00:00`);
  const weekday = (current.getDay() + 6) % 7;
  const step = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7,Home:-weekday,End:6-weekday}[pressed];
  if (step !== undefined) {
    current.setDate(current.getDate() + step);
    return toDateKey(current);
  }
  const months = {PageUp:-1,PageDown:1}[pressed];
  if (!months) return '';
  const target = new Date(current.getFullYear(), current.getMonth() + months, 1, 12);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(current.getDate(), lastDay));
  return toDateKey(target);
}

function initializeMonthControls() {
  const prevButton = document.getElementById('month-prev');
  const nextButton = document.getElementById('month-next');
  const todayButton = document.getElementById('month-today');
  const yearSelect = document.getElementById('month-year');
  const monthSelect = document.getElementById('month-select');

  document.getElementById('month-legend')?.addEventListener('click', event => {
    const groupButton = event.target.closest('button[data-legend-group]');
    if (groupButton) {
      const group = groupButton.dataset.legendGroup;
      const members = state.calendars.filter(calendar => (calendar.category?.id ?? 'other') === group);
      const hide = members.every(calendar => !state.hiddenCalendars.has(calendar.id));
      for (const calendar of members) {
        if (hide) state.hiddenCalendars.add(calendar.id);
        else state.hiddenCalendars.delete(calendar.id);
      }
      savePrefs();
      renderMonthCalendar();
      renderTodayParty();
      document.querySelector(`#month-legend [data-legend-group="${CSS.escape(group)}"]`)?.focus({preventScroll:true});
      return;
    }
    const id = event.target.closest('button[data-calendar]')?.dataset.calendar;
    if (!id) return;
    if (state.hiddenCalendars.has(id)) state.hiddenCalendars.delete(id);
    else state.hiddenCalendars.add(id);
    savePrefs();
    renderMonthCalendar();
    renderTodayParty();
    document.querySelector(`#month-legend [data-calendar="${CSS.escape(id)}"]`)?.focus({preventScroll:true});
  });

  document.getElementById('legend-bar')?.addEventListener('click', event => {
    const toggle = event.target.closest('#legend-toggle');
    const legend = document.getElementById('month-legend');
    if (toggle && legend) {
      const open = legend.hidden;
      legend.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.firstChild.textContent = open ? '收起列表 ' : '挑选日历 ';
      return;
    }
    const mode = event.target.closest('button[data-legend]')?.dataset.legend;
    if (!mode) return;
    if (mode === 'favorites') {
      state.hiddenCalendars = new Set(state.calendars.filter(calendar => !state.favorites.has(calendar.id)).map(calendar => calendar.id));
    } else {
      state.hiddenCalendars = new Set();
    }
    savePrefs();
    renderMonthCalendar();
    renderTodayParty();
  });

  const grid = document.getElementById('month-grid');
  grid?.addEventListener('click', event => {
    const cell = event.target.closest('button[data-date]');
    const key = cell?.dataset.date;
    if (!key) return;
    const fresh = key !== state.selectedDate;
    selectDate(key);
    if (fresh && visibleEvents(key).some(item => /生日|birthday/i.test(item.summary ?? ''))) {
      burstConfetti(document.querySelector(`#month-grid [data-date="${key}"]`) ?? cell, 18, visibleEvents(key));
    }
  });
  grid?.addEventListener('keydown', event => {
    const key = event.target.closest('button[data-date]')?.dataset.date;
    const next = key && nextKeyboardDate(key, event.key);
    if (!next) return;
    event.preventDefault();
    selectDate(next,true);
  });

  syncMonthSelects();

  prevButton?.addEventListener('click', () => shiftMonth(-1));
  nextButton?.addEventListener('click', () => shiftMonth(1));
  todayButton?.addEventListener('click', () => {
    const now = new Date();
    state.monthYear = now.getFullYear();
    state.month = now.getMonth() + 1;
    state.selectedDate = toDateKey(now);
    syncMonthSelects();
    renderMonthCalendar();
  });
  yearSelect?.addEventListener('change', (event) => {
    state.monthYear = Number(event.currentTarget.value);
    state.selectedDate = toDateKey(new Date(state.monthYear, state.month - 1, 1));
    renderMonthCalendar();
  });
  monthSelect?.addEventListener('change', (event) => {
    state.month = Number(event.currentTarget.value);
    state.selectedDate = toDateKey(new Date(state.monthYear, state.month - 1, 1));
    renderMonthCalendar();
  });
}

function createActions(calendar) {
  const wrapper = document.createElement('div');
  wrapper.className = 'card__footer';
  const shareButton = createButton(calendar.share ? '分享 · 海报' : '分享');
  shareButton.className = 'button share-button';
  shareButton.addEventListener('click', () => openShareSheet(calendar, shareButton, state.siteShare?.url));
  wrapper.append(createAddCalendar(calendar), shareButton);
  return wrapper;
}

let previewCache = new WeakMap();
function cardPreview(calendar) {
  if (!previewCache.has(calendar)) previewCache.set(calendar, upcomingEvents(calendar, state.todayKey));
  return previewCache.get(calendar);
}

function createCard(calendar, {shared = false} = {}) {
  const card = document.createElement('article');
  card.className = 'calendar-card';
  card.dataset.mascot = mascotFor(calendar);
  if (!shared) { card.id = `cal-${calendar.id}`; card.tabIndex = -1; }
  const colors = calendar.visual?.colors ?? calendar.category?.colors ?? [];
  card.style.setProperty('--card-accent', calendar.visual?.accent ?? '#c7486c');
  if (colors[0]) {
    card.style.setProperty('--card-a', colors[0]);
  }
  if (colors[1]) {
    card.style.setProperty('--card-b', colors[1]);
  }

  card.append(createCover(calendar));

  const body = document.createElement('div');
  body.className = 'card__body';

  const header = document.createElement('div');
  header.className = 'card__header';
  appendText(header, 'h2', calendar.title ?? calendar.fileName ?? '未命名日历');
  appendText(header, 'p', calendar.category?.label ?? '其他', 'card__tag');
  body.append(header);

  const count = calendar.eventCount ?? 0;
  const once = calendar.oneOffCount ?? 0;
  const cadence = once === count && count ? '均为一次性' : once ? `含 ${once} 个一次性日程` : '周期事件';
  appendText(body, 'p', `${count} 个事件 · ${cadence}`, 'card__meta');
  if (calendar.description) appendText(body, 'p', calendar.description, 'card__description');

  if (calendar.parseWarning) {
    appendText(body, 'p', `解析提示：${calendar.parseWarning}`, 'card__warning');
  }

  body.append(createActions(calendar));

  const preview = state.showPreview || shared ? cardPreview(calendar) : null;
  if (preview?.events.length) {
    appendText(body, 'p', preview.upcoming ? '接下来' : '事件预览', 'card__events-title');
    const list = document.createElement('ul');
    list.className = 'card__events';
    for (const event of shared ? preview.events.slice(0,3) : preview.events) {
      const item = document.createElement('li');
      const time = appendText(item, 'time', formatEventDate(event.date, state.todayKey));
      if (isValidDateKey(String(event.date ?? ''))) time.dateTime = event.date;
      const text = appendText(item, 'span', '', 'card__event-title');
      appendText(text, 'span', [event.summary ?? '未命名事件', eventTiming(event)].filter(Boolean).join(' · '), 'card__event-text');
      const badge = anniversaryBadge(event);
      if (badge) text.append(badge);
      const soon = preview.upcoming ? relativeDayLabel(event.date, state.todayKey) : '';
      if (soon && daysBetween(state.todayKey, event.date) <= 30) {
        appendText(item, 'span', soon, soon === '今天' ? 'countdown is-today' : 'countdown');
      }
      list.append(item);
    }
    body.append(list);
  }

  card.append(body);
  return card;
}

function renderQuickResults(calendars) {
  const results = document.getElementById('quick-results');
  if (!results) return;
  results.hidden = !state.query.trim() && state.selectedCategory === 'all';
  if (results.hidden) { results.replaceChildren(); return; }
  const pool = state.calendars.filter(calendar => state.selectedCategory === 'all' ||
    (state.selectedCategory === 'favorites' ? state.favorites.has(calendar.id) : calendar.category?.id === state.selectedCategory));
  const {events, total} = searchEvents(pool, state.query, state.todayKey);
  if (!calendars.length) {
    const empty = document.createElement('div');
    appendText(empty,'p','没找到匹配的日历。试试换个关键词，或切回「全部」。');
    const reset = createButton('清空筛选');
    reset.className = 'link-button';
    reset.addEventListener('click',resetCalendarFilters);
    empty.append(reset);
    results.replaceChildren(empty);
    return;
  }
  const list = document.createElement('ul');
  for (const calendar of calendars.slice(0,4)) {
    const item = document.createElement('li');
    const link = appendText(item,'a',`${calendar.visual?.emoji ?? '🗓️'} ${calendar.title}`);
    link.href = `#cal-${encodeURIComponent(calendar.id)}`;
    list.append(item);
  }
  if (calendars.length > 4) {
    const item = document.createElement('li');
    const link = appendText(item,'a',`查看全部 ${calendars.length} 个结果 ↓`);
    link.href = '#catalog-controls';
    list.append(item);
  }
  if (selectedBundle()) {
    const item = document.createElement('li');
    const link = appendText(item,'a',`一次订阅这 ${calendars.length} 份 ↓`);
    link.href = '#category-bundle';
    list.prepend(item);
  }
  results.replaceChildren(list);
  if (!events.length) return;
  appendText(results, 'p', total > events.length ? `事件 · 最近的 ${events.length} 个，共 ${total} 个` : `事件 · ${total} 个`, 'quick-finder__label');
  const found = document.createElement('ul');
  for (const event of events) {
    const item = document.createElement('li');
    const button = createButton('');
    button.className = 'quick-finder__event';
    button.dataset.date = event.date;
    button.dataset.calendar = event.calendarId;
    button.dataset.summary = event.summary;
    const text = appendText(button, 'span', '', 'quick-finder__event-text');
    appendText(text, 'span', event.summary);
    appendText(text, 'small', event.calendarTitle ?? '');
    const when = appendText(button, 'span', formatEventDate(event.date, state.todayKey), 'quick-finder__when');
    const soon = relativeDayLabel(event.date, state.todayKey);
    if (soon) appendText(when, 'small', soon);
    item.append(button);
    found.append(item);
  }
  results.append(found);
}

// Browsing one category: offer all of its calendars as a single feed.
function selectedBundle() {
  if (state.query.trim()) return null;
  const category = state.categories.find(({id}) => id === state.selectedCategory);
  return category && sanitizeDownloadUrl(category.bundleUrl) ? category : null;
}

function renderCategoryBundle() {
  const box = document.getElementById('category-bundle');
  if (!box) return;
  if (state.selectedCategory === 'favorites' && !state.query.trim()) {
    renderFavoritesBundle(box);
    return;
  }
  const category = selectedBundle();
  box.hidden = !category;
  if (box.dataset.category === (category?.id ?? '')) return;
  box.dataset.category = category?.id ?? '';
  box.setAttribute('aria-label', '整个分类的合集');
  if (!category) { box.replaceChildren(); return; }
  const members = state.calendars.filter(calendar => calendar.category?.id === category.id);
  const title = `${category.label}合集`;
  const text = document.createElement('div');
  text.className = 'category-bundle__text';
  appendText(text, 'h2', `${category.emoji ?? ''} ${title}`.trim());
  appendText(text, 'p', `${members.length} 份日历合成一份订阅，以后这个分类有新日历也会自动加进来。已经单独订阅过的会重复显示，选一种就好。`);
  box.replaceChildren(text, createAddCalendar({title, downloadUrl: category.bundleUrl,
    webcalUrl: createSubscriptionUrl(category.bundleUrl), remindUrl: category.remindUrl}));
}

// ---------- Favourites as a set ----------
// Stars live in one browser. A link carries them to another (out of WeChat
// into Safari, or to a friend), and one file imports them all at once.
export function favoritesLink(calendars, siteUrl = '') {
  const base = sanitizeAbsoluteUrl(normalizeCalendarUrl(siteUrl), SAFE_DOWNLOAD_PROTOCOLS).replace(/[#?].*$/, '');
  const slugs = calendars.map(calendar => calendar.share?.slug).filter(Boolean);
  return base && slugs.length ? `${base}#f=${slugs.join(',')}` : '';
}

export function sharedFavorites(hash = '', calendars = []) {
  const slugs = /^#f=([a-z0-9-]+(?:(?:,|%2C)[a-z0-9-]+)*)$/i.exec(hash)?.[1].split(/,|%2C/i) ?? [];
  return [...new Set(slugs)].map(slug => calendars.find(calendar => calendar.share?.slug === slug)).filter(Boolean);
}

const siteAddress = () => state.siteShare?.url ?? location.origin + location.pathname.replace(/[^/]*$/, '');
const favoriteCalendars = () => state.calendars.filter(calendar => state.favorites.has(calendar.id));

function renderFavoritesBundle(box) {
  const members = favoriteCalendars();
  const key = `favorites:${members.map(({id}) => id).join()}`;
  box.hidden = !members.length;
  if (box.dataset.category === key) return;
  box.dataset.category = key;
  box.setAttribute('aria-label', '我的收藏合集');
  const text = document.createElement('div');
  text.className = 'category-bundle__text';
  appendText(text, 'h2', '★ 我的收藏合集');
  const inApp = isInAppBrowser(navigator.userAgent);
  appendText(text, 'p', inApp
    ? '收藏只记在这个浏览器里。复制收藏链接，到 Safari 或系统浏览器打开，收藏会跟过去，再从那里添加。'
    : `把收藏的 ${members.length} 份日历打包成一个文件，导入一份新建的空白日历就全有了。这是一次性的，以后不会自动更新；想自动更新，请在每张卡片上订阅。`);
  const tools = document.createElement('div');
  tools.className = 'category-bundle__tools';
  const actions = document.createElement('div');
  actions.className = 'calendar-add__options';
  if (!inApp) {
    const count = members.reduce((sum, calendar) => sum + (calendar.eventCount ?? 0), 0);
    const label = `下载收藏 .ics（${count} 个事件）`;
    const download = createButton(label);
    download.className = 'button button--primary';
    const remind = document.createElement('label');
    remind.className = 'calendar-add__remind';
    const check = document.createElement('input');
    check.type = 'checkbox';
    remind.append(check);
    appendText(remind, 'span', '提前一天提醒我（上午 9 点）');
    download.addEventListener('click', async () => {
      download.disabled = true;
      try {
        await downloadFavorites(members, check.checked);
        setTemporaryLabel(download, '已下载，去导入吧', label);
      } catch {
        setTemporaryLabel(download, '没下载成功，请再试一次', label);
      } finally {
        download.disabled = false;
      }
    });
    tools.append(remind);
    actions.append(download);
  }
  const link = favoritesLink(members, siteAddress());
  if (link) {
    const copy = createButton('复制收藏链接');
    copy.className = inApp ? 'button button--primary' : 'button';
    copy.title = '换台设备打开，或发给朋友';
    copy.addEventListener('click', async () => {
      const copied = await copyText(link, tools, '收藏链接，手动复制');
      setTemporaryLabel(copy, copied ? '已复制，换台设备打开就行' : '请手动复制下方链接', '复制收藏链接');
    });
    actions.append(copy);
  }
  tools.append(actions);
  box.replaceChildren(text, tools);
}

async function downloadFavorites(members, remind) {
  const [{bundleFeed, reminderFeed}, ...sources] = await Promise.all([import('./calendar-merge.js'), ...members.map(async calendar => {
    const response = await fetch(sanitizeImportUrl(calendar.importUrl));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return {title: calendar.title, source: await response.text()};
  })]);
  const feed = bundleFeed({name: '我的收藏', description: `${members.map(({title}) => title).join('、')}。`, feed: false}, sources);
  const url = URL.createObjectURL(new Blob([remind ? reminderFeed(feed) : feed], {type: 'text/calendar;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = '我的收藏日历.ics';
  document.body.append(link);
  link.click();
  link.remove();
  // Safari reads the file after the click returns.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function renderSharedFavorites() {
  const members = sharedFavorites(location.hash, state.calendars);
  if (!members.length) return;
  document.getElementById('shared-favorites')?.remove();
  const section = document.createElement('section');
  section.id = 'shared-favorites';
  section.className = 'shared-calendar';
  section.setAttribute('aria-labelledby', 'shared-favorites-title');
  const heading = appendText(section, 'h2', `★ 链接里有 ${members.length} 份收藏的日历`);
  heading.id = 'shared-favorites-title';
  heading.tabIndex = -1;
  appendText(section, 'p', members.map(calendar => `${calendar.visual?.emoji ?? '🗓️'} ${calendar.title}`).join('　'));
  const actions = document.createElement('div');
  actions.className = 'calendar-add__options';
  const show = () => {
    section.remove();
    state.selectedCategory = 'favorites';
    state.query = '';
    const search = document.getElementById('search-input');
    if (search) search.value = '';
    refreshFavorites();
    document.getElementById('category-bundle')?.scrollIntoView({block: 'start'});
  };
  const fresh = members.filter(calendar => !state.favorites.has(calendar.id));
  const add = createButton(fresh.length ? '加入我的收藏' : '已经都在收藏里，去看看');
  add.className = 'button button--primary';
  add.addEventListener('click', () => {
    for (const calendar of fresh) state.favorites.add(calendar.id);
    savePrefs();
    show();
  });
  const skip = createButton('不用了');
  skip.className = 'button';
  skip.addEventListener('click', () => section.remove());
  actions.append(add, skip);
  section.append(actions);
  document.querySelector('.hero')?.before(section);
  section.scrollIntoView({block: 'nearest'});
}

// Everything on the page that follows the stars.
function refreshFavorites() {
  renderCategoryFilters();
  renderMonthLegend();
  renderUpcoming();
  renderAgenda();
  // Re-sort the shelf so favourites really sit first.
  renderCalendars();
}

function resetCalendarFilters() {
  state.query = '';
  state.selectedCategory = 'all';
  const search = document.getElementById('search-input');
  if (search) search.value = '';
  renderCategoryFilters();
  renderCalendars();
  search?.focus({preventScroll:true});
}

// Cards are built once and moved around, so sorting, starring or searching
// never folds an open 添加到日历 menu and typing stays quick on phones. They
// are rebuilt only when what they show changes: the preview switch or the day.
let shelfCards = {key: '', byId: new Map()};
function shelfCard(calendar) {
  const key = `${state.todayKey} ${state.showPreview}`;
  if (shelfCards.key !== key) shelfCards = {key, byId: new Map()};
  let card = shelfCards.byId.get(calendar.id);
  if (!card) shelfCards.byId.set(calendar.id, card = createCard(calendar));
  // A card filtered out of view may have missed a change to its star.
  const star = card.querySelector('.card__fav');
  if (star) syncFavoriteButton(star);
  return card;
}

function renderCalendars() {
  const grid = document.getElementById('calendar-grid');
  if (!grid) {
    return;
  }

  const calendars = sortCalendars(filterCalendars(state.calendars, {
    category: state.selectedCategory,
    query: state.query,
    favorites: state.favorites,
  }), state.sortMode, state.favorites);

  document.body?.classList.toggle('is-compact-view', state.viewMode === 'compact');
  renderCategoryBundle();
  renderQuickResults(calendars);

  if (calendars.length === 0) {
    const empty = document.createElement('article');
    empty.className = 'empty-card';
    const art = document.createElement('span');
    art.className = 'empty-card__art';
    art.append(mascotSvg(state.theme, 'mascot mascot--puzzled'));
    appendText(art, 'span', '?', 'empty-card__q');
    empty.append(art);
    appendText(empty, 'h2', '没有找到匹配的日历');
    appendText(empty, 'p', '请尝试清空搜索词或切换分类。');
    const reset = createButton('清空搜索和分类');
    reset.className = 'button button--primary empty-card__reset';
    reset.addEventListener('click',resetCalendarFilters);
    empty.append(reset);
    grid.replaceChildren(empty);
    setStatus('没有找到匹配的日历。');
    return;
  }

  grid.replaceChildren(...calendars.map(shelfCard));
  // Cards rise in once when the page opens, not on every search keystroke.
  if (!grid.dataset.rendered) {
    grid.dataset.rendered = '1';
    grid.classList.add('is-entering');
    setTimeout(() => grid.classList.remove('is-entering'), 900);
  }
  setStatus(`已显示 ${calendars.length} 个日历。`);
}

function bindControls() {
  const searchInput = document.getElementById('search-input');
  const categoryFilters = document.getElementById('category-filters');
  const sortSelect = document.getElementById('sort-select');
  const viewSelect = document.getElementById('view-select');
  const previewToggle = document.getElementById('preview-toggle');

  const prefs = readPrefs();
  if (['eventCount','name','theme'].includes(prefs.sortMode)) state.sortMode = prefs.sortMode;
  if (['grid','compact'].includes(prefs.viewMode)) state.viewMode = prefs.viewMode;
  if (typeof prefs.showPreview === 'boolean') state.showPreview = prefs.showPreview;
  if (Array.isArray(prefs.hiddenCalendars)) state.hiddenCalendars = new Set(prefs.hiddenCalendars.filter(id => typeof id === 'string'));
  if (Array.isArray(prefs.favorites)) state.favorites = new Set(prefs.favorites.filter(id => typeof id === 'string'));
  if (prefs.upcomingScope === 'favorites' && state.favorites.size) state.upcomingScope = 'favorites';
  if (typeof prefs.theme === 'string' && hasMascot(prefs.theme)) applyTheme(prefs.theme);
  if (['light','dark'].includes(prefs.scheme)) state.scheme = prefs.scheme;
  bindScheme();
  if (sortSelect) sortSelect.value = state.sortMode;
  if (viewSelect) viewSelect.value = state.viewMode;
  if (previewToggle) previewToggle.checked = state.showPreview;

  // Wait for pinyin composition to finish, and let fast typing settle.
  let searchTimer;
  const runSearch = () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      if (state.query === searchInput.value) return;
      state.query = searchInput.value;
      renderCalendars();
    }, 120);
  };
  searchInput?.addEventListener('input', (event) => { if (!event.isComposing) runSearch(); });
  searchInput?.addEventListener('compositionend', runSearch);
  // "/" jumps to the search box, as on many sites; Esc clears it.
  document.addEventListener('keydown', event => {
    if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey || !searchInput || document.documentElement.classList.contains('has-share-sheet')) return;
    if (event.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
    event.preventDefault();
    searchInput.focus();
    searchInput.select();
  });
  searchInput?.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !searchInput.value) return;
    searchInput.value = '';
    runSearch();
  });

  document.getElementById('quick-results')?.addEventListener('click', event => {
    const button = event.target.closest('button[data-date]');
    if (button) openEvent(button.dataset);
  });

  categoryFilters?.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-category]');
    if (!button) {
      return;
    }
    state.selectedCategory = button.dataset.category ?? 'all';
    renderCategoryFilters();
    [...categoryFilters.querySelectorAll('button[data-category]')].find(el => el.dataset.category === state.selectedCategory)?.focus({preventScroll:true});
    renderCalendars();
  });

  sortSelect?.addEventListener('change', (event) => {
    state.sortMode = event.currentTarget.value;
    savePrefs();
    renderCalendars();
  });

  viewSelect?.addEventListener('change', (event) => {
    state.viewMode = event.currentTarget.value;
    savePrefs();
    renderCalendars();
  });

  previewToggle?.addEventListener('change', (event) => {
    state.showPreview = event.currentTarget.checked;
    savePrefs();
    renderCalendars();
  });
}

export function upcomingSections(grouped, todayKey, days, include = () => true) {
  const get = (limit, predicate) => upcomingAcrossCalendars(grouped,todayKey,days,limit,
    event => include(event) && predicate(event));
  const schedules = get(3,event => event.oneOff);
  const recurring = get(6-schedules.length,event => !event.oneOff);
  return [
    ...(schedules.length ? [{title:'演出、开售与新活动', events:schedules}] : []),
    ...(recurring.length ? [{title:schedules.length ? '纪念日与生日' : '', events:recurring}] : []),
  ];
}

function renderUpcoming() {
  const list = document.getElementById('upcoming-list');
  if (!list) return;
  const favoritesOnly = state.upcomingScope === 'favorites' && state.favorites.size > 0;
  renderUpcomingScope(favoritesOnly);
  const sections = upcomingSections(state.monthEvents, state.todayKey, favoritesOnly ? 60 : 14,
    event => !favoritesOnly || state.favorites.has(event.calendarId));
  const heading = document.getElementById('upcoming-title');
  if (heading) heading.textContent = favoritesOnly ? '收藏的接下来' : '接下来两周';
  if (!sections.length) {
    const empty = document.createElement('li');
    empty.className = 'upcoming__empty';
    empty.append(sleepingMascot(favoritesOnly ? '收藏的日历两个月内没有事件，去收藏更多吧。' : '接下来两周没有事件。'));
    list.replaceChildren(empty);
    return;
  }
  list.replaceChildren(...sections.flatMap(({title:label,events}) => {
    const rows = events.map(event => {
      const item = document.createElement('li');
      const button = createButton('');
      button.className = 'upcoming__item';
      button.dataset.date = event.date;
      button.dataset.calendar = event.calendarId;
      button.dataset.summary = event.summary ?? '';
      button.style.setProperty('--event-color', event.visual?.accent ?? event.visual?.colors?.[0] ?? '#c7486c');
      const when = event.daysAway === 0 ? '今天' : event.daysAway === 1 ? '明天' : formatDayLabel(event.date).split(' ')[0];
      const whenBox = appendText(button, 'span', when, 'upcoming__when');
      if (event.daysAway > 1) appendText(whenBox, 'small', relativeDayLabel(event.date, state.todayKey));
      const title = appendText(button, 'span', '', 'upcoming__title');
      appendText(title, 'span', event.summary ?? '未命名事件', 'upcoming__text');
      const badge = anniversaryBadge(event);
      if (badge) title.append(badge);
      appendText(button, 'span', [event.calendarTitle, event.localStart ? eventTiming(event) : ''].filter(Boolean).join(' · '), 'upcoming__calendar').prepend(miniMascot(event));
      if (event.daysAway === 0) button.classList.add('is-today');
      item.append(button);
      return item;
    });
    if (!label) return rows;
    const group = document.createElement('li');
    group.className = 'upcoming__group';
    group.textContent = label;
    return [group,...rows];
  }));
}

// Jump from a list to one event's day. A calendar hidden in the month view is
// shown again, or the day would open without the event just tapped. Side by
// side on desktop, the month and the day fit one screen; on phones the day
// panel sits below the grid, so go straight to it.
function openEvent({date, calendar, summary = ''}) {
  if (calendar && state.hiddenCalendars.delete(calendar)) {
    savePrefs();
    renderMonthCalendar();
    renderTodayParty();
  }
  selectDate(date);
  const wide = matchMedia('(min-width: 1100px)').matches;
  document.querySelector(wide ? '.month-overview' : '#day-detail')?.scrollIntoView({behavior: motionOK() ? 'smooth' : 'auto', block: 'start'});
  document.querySelector(`#month-grid [data-date="${date}"]`)?.focus({preventScroll:true});
  const item = [...document.querySelectorAll('#day-detail .day-detail__event')].find(el => el.dataset.summary === summary);
  replayClass(item, 'is-found', 2400);
}

// ---------- Agenda ----------
// Every announced one-off date still ahead, soonest first: shows, releases,
// exhibitions. A run that has already begun counts from today.
export function agendaEvents(grouped, todayKey) {
  const list = [];
  const ranges = new Set();
  for (const date of [...grouped.keys()].filter(key => key >= todayKey).sort()) {
    for (const event of grouped.get(date)) {
      if (!event.oneOff) continue;
      const range = eventRangeKey(event);
      if (range && ranges.has(range)) continue;
      if (range) ranges.add(range);
      list.push({...event, date});
    }
  }
  return list;
}

const AGENDA_PREVIEW = 8;
function renderAgenda() {
  const section = document.getElementById('agenda');
  const list = document.getElementById('agenda-list');
  const filters = document.getElementById('agenda-filters');
  const more = document.getElementById('agenda-more');
  if (!section || !list || !filters || !more) return;
  const all = agendaEvents(state.monthEvents, state.todayKey);
  section.hidden = !all.length;
  const link = document.getElementById('upcoming-more');
  if (link) {
    link.hidden = !all.length;
    link.textContent = `查看全部 ${all.length} 场演出与活动 ↓`;
  }
  const quick = document.querySelector('.quick-finder__links a[href="#agenda"]');
  if (quick) quick.hidden = !all.length;
  if (!all.length) return;

  const scopes = [{id: 'all', label: '全部', keep: () => true},
    ...(state.favorites.size ? [{id: 'favorites', label: '★ 收藏', keep: event => state.favorites.has(event.calendarId)}] : []),
    ...state.categories.map(({id, emoji, label}) => ({id, label: `${emoji ?? ''} ${label}`.trim(), keep: event => event.category?.id === id}))]
    .map(scope => ({...scope, events: all.filter(scope.keep)}))
    .filter(scope => scope.events.length || scope.id === state.agendaScope);
  const current = scopes.find(scope => scope.id === state.agendaScope) ?? scopes[0];
  state.agendaScope = current.id;
  const refocus = filters.contains(document.activeElement);
  filters.replaceChildren(...scopes.map(({id, label, events}) => {
    const button = createButton(`${label} (${events.length})`);
    button.className = id === current.id ? 'chip is-active' : 'chip';
    button.dataset.scope = id;
    button.setAttribute('aria-pressed', String(id === current.id));
    return button;
  }));
  if (refocus) filters.querySelector('.is-active')?.focus({preventScroll: true});

  const shown = state.agendaOpen ? current.events : current.events.slice(0, AGENDA_PREVIEW);
  const months = new Map();
  for (const event of shown) {
    const month = event.date.slice(0, 7);
    if (!months.has(month)) months.set(month, []);
    months.get(month).push(event);
  }
  list.replaceChildren(...[...months].map(([month, events]) => {
    const group = document.createElement('section');
    const [year, number] = month.split('-').map(Number);
    appendText(group, 'h3', `${year}年${number}月`, 'agenda__month');
    const rows = document.createElement('ol');
    rows.className = 'upcoming__list agenda__rows';
    rows.append(...events.map(agendaRow));
    group.append(rows);
    return group;
  }));
  if (!shown.length) appendText(list, 'p', '收藏的日历暂时没有已官宣的演出或活动。', 'upcoming__empty');
  more.hidden = current.events.length <= AGENDA_PREVIEW;
  more.setAttribute('aria-expanded', String(state.agendaOpen));
  more.textContent = state.agendaOpen ? '收起' : `展开全部 ${current.events.length} 场`;
}

function agendaRow(event) {
  const item = document.createElement('li');
  const button = createButton('');
  button.className = 'upcoming__item';
  button.dataset.date = event.date;
  button.dataset.calendar = event.calendarId;
  button.dataset.summary = event.summary ?? '';
  button.style.setProperty('--event-color', event.visual?.accent ?? '#c7486c');
  const underway = event.rangeStart && event.rangeStart < event.date;
  const [day, weekday] = formatDayLabel(event.date).split(' ');
  const when = appendText(button, 'span', underway ? '进行中' : day, 'upcoming__when');
  appendText(when, 'small', underway ? '' : relativeDayLabel(event.date, state.todayKey) || weekday);
  const title = appendText(button, 'span', '', 'upcoming__title');
  appendText(title, 'span', event.summary ?? '未命名事件', 'upcoming__text');
  const until = event.rangeEnd ? `到 ${formatDayLabel(event.rangeEnd).split(' ')[0]}` : '';
  appendText(button, 'span', [event.calendarTitle, event.localStart ? eventTiming(event) : until, event.tentative ? '时间待定' : ''].filter(Boolean).join(' · '),
    'upcoming__calendar').prepend(miniMascot(event));
  if (event.date === state.todayKey) button.classList.add('is-today');
  item.append(button);
  return item;
}

function bindAgenda() {
  document.getElementById('agenda-filters')?.addEventListener('click', event => {
    const scope = event.target.closest('button[data-scope]')?.dataset.scope;
    if (!scope || scope === state.agendaScope) return;
    state.agendaScope = scope;
    renderAgenda();
  });
  document.getElementById('agenda-list')?.addEventListener('click', event => {
    const button = event.target.closest('button[data-date]');
    if (button) openEvent(button.dataset);
  });
  document.getElementById('agenda-more')?.addEventListener('click', () => {
    state.agendaOpen = !state.agendaOpen;
    renderAgenda();
    if (!state.agendaOpen) document.getElementById('agenda')?.scrollIntoView({block: 'start', behavior: motionOK() ? 'smooth' : 'auto'});
  });
}

function renderUpcomingScope(favoritesOnly) {
  const scope = document.getElementById('upcoming-scope');
  if (!scope) return;
  scope.hidden = !state.favorites.size;
  for (const button of scope.querySelectorAll('button[data-scope]')) {
    button.setAttribute('aria-pressed', String((button.dataset.scope === 'favorites') === favoritesOnly));
  }
}

function bindUpcoming() {
  document.getElementById('upcoming-scope')?.addEventListener('click', event => {
    const scope = event.target.closest('button[data-scope]')?.dataset.scope;
    if (!scope || scope === state.upcomingScope) return;
    state.upcomingScope = scope === 'favorites' ? 'favorites' : 'all';
    savePrefs();
    renderUpcoming();
  });
  document.getElementById('upcoming-list')?.addEventListener('click', event => {
    const button = event.target.closest('button[data-date]');
    if (button) openEvent(button.dataset);
  });
}

// The hero's "today" card: a tear-off date tile, what today holds and one
// big button that paints today's poster. It shows every day, so the poster is
// always one tap away; on a day with anniversaries it also throws confetti
// once per day and offers more on request.
export function todayCardSummary(events = [], anniversary = () => null) {
  if (!events.length) return {title: '今天没有纪念日', text: '也可以生成一张「放空日」海报，顺便看看接下来有什么。'};
  const names = events.slice(0, 2).map(event => {
    const name = String(event.summary ?? '').replace(/^\p{Extended_Pictographic}️?\s*/u, '').trim();
    const years = anniversary(event);
    return years ? `${name}（${years.label}）` : name;
  });
  return {
    title: `今天有 ${events.length} 个纪念日`,
    text: `${names.join('、')}${events.length > 2 ? ` 等 ${events.length} 个` : ''}`,
  };
}

function renderTodayParty() {
  const banner = document.getElementById('today-party');
  if (!banner) return;
  const key = state.todayKey;
  const events = dayPosterEvents(visibleEvents(key));
  const lead = events.find(event => state.favorites.has(event.calendarId)) ?? events[0];
  const [year, month, day] = key.split('-').map(Number);
  const date = new Date(year, month - 1, day, 12);
  if (lead) banner.style.setProperty('--today-accent', lead.visual?.accent ?? lead.visual?.colors?.[0] ?? '#c7486c');
  else banner.style.removeProperty('--today-accent');
  banner.classList.toggle('is-empty', !events.length);

  const tile = document.createElement('span');
  tile.className = 'today-party__tile';
  tile.setAttribute('aria-hidden', 'true');
  appendText(tile, 'span', `${month}月`, 'today-party__tile-month');
  appendText(tile, 'span', String(day), 'today-party__tile-day');
  appendText(tile, 'span', WEEKDAYS[date.getDay()], 'today-party__tile-week');
  if (events.length) appendText(tile, 'span', '🎂', 'today-party__cake');

  const summary = todayCardSummary(events, anniversaryOf);
  const text = document.createElement('div');
  text.className = 'today-party__text';
  const kicker = document.createElement('p');
  kicker.className = 'today-party__kicker';
  appendText(kicker, 'span', `今天 · ${month}月${day}日 ${WEEKDAYS[date.getDay()]}`);
  text.append(kicker);
  appendText(text, 'p', summary.title, 'today-party__title');
  appendText(text, 'p', summary.text, 'today-party__names');

  const share = createButton('');
  share.className = 'today-party__poster';
  share.setAttribute('aria-label', '一键生成今天的纪念日分享海报');
  const art = document.createElement('span');
  art.className = 'today-party__art';
  art.append(mascotSvg(lead ? mascotFor(lead) : 'pagey', 'mascot'));
  share.append(art);
  appendText(share, 'span', '一键生成今日海报', 'today-party__poster-label');
  appendText(share, 'span', '→', 'today-party__poster-arrow');
  share.addEventListener('click', () => openDayShareSheet(key, share));
  const buttons = document.createElement('div');
  buttons.className = 'today-party__buttons';
  buttons.append(share);
  if (events.length) {
    const party = createButton('');
    party.className = 'today-party__button';
    party.setAttribute('aria-label', '撒花');
    appendText(party, 'span', '撒花', 'today-party__button-label');
    party.append(' 🎉');
    party.addEventListener('click', () => {
      burstConfetti(party, 32, events);
      replayClass(art, 'is-hopping');
    });
    buttons.append(party);
  }
  banner.replaceChildren(tile, text, buttons);
  banner.hidden = false;

  // Lunar date and festival come with the poster module, fetched when the
  // browser is idle so the poster also opens faster.
  const idle = globalThis.requestIdleCallback ?? (fn => setTimeout(fn, 1200));
  idle(() => {
    loadDayPoster().then(module => {
      if (!kicker.isConnected) return;
      const lunar = module.lunarLabel(key);
      const festival = module.festivalOf(key, lunar);
      const extra = [lunar, festival].filter(Boolean).join(' · ');
      if (!extra) return;
      kicker.append(' ');
      appendText(kicker, 'span', `· ${extra}`);
    }).catch(() => {});
  });

  if (!events.length) return;
  let seen = '';
  try { seen = globalThis.localStorage?.getItem('ics-shelf:party') ?? ''; } catch {}
  if (seen !== key) {
    setTimeout(() => burstConfetti(art, 30, events), 600);
    try { globalThis.localStorage?.setItem('ics-shelf:party', key); } catch {}
  }
}

function renderLoadError(error) {
  setStatus('暂时无法加载 calendars.json，请稍后刷新页面。');
  const grid = document.getElementById('calendar-grid');
  if (!grid) {
    return;
  }

  const empty = document.createElement('article');
  empty.className = 'empty-card';
  appendText(empty, 'h2', '日历数据加载失败');
  appendText(empty, 'p', '请检查网络连接，或直接下载仓库中的 .ics 文件。');
  if (error) {
    appendText(empty, 'p', `错误信息：${error.message ?? error}`, 'card__warning');
  }
  grid.replaceChildren(empty);
}

// ---------- Sharing ----------
// Inside WeChat (and QQ, Weibo…) a page cannot hand a link card or a file to
// the chat, and without an official-account JS-SDK the "···" menu only shares
// the page title. What always works there is a real image: long-press it to
// send it to a friend or save it, and the QR code on it opens the calendar.
// Elsewhere the Web Share API shares the poster or the link, and copying the
// link is the fallback everywhere.
export function isWeChat(userAgent = '') {
  return /MicroMessenger/i.test(userAgent);
}

const SHARE_POSTER_PATTERN = /^assets\/share\/[a-z0-9]+(?:-[a-z0-9]+)*\.jpg$/;
export function sanitizeSharePoster(value) {
  return typeof value === 'string' && SHARE_POSTER_PATTERN.test(value) ? value : '';
}

export function shareDetails(calendar, siteUrl = '') {
  const url = sanitizeAbsoluteUrl(normalizeCalendarUrl(calendar?.share?.url ?? ''), SAFE_DOWNLOAD_PROTOCOLS) ||
    sanitizeAbsoluteUrl(normalizeCalendarUrl(siteUrl), SAFE_DOWNLOAD_PROTOCOLS);
  const title = `${calendar?.visual?.emoji ?? '🗓️'} ${calendar?.title ?? 'ICS Calendar Shelf'}`.trim();
  const count = calendar?.eventCount ? `${calendar.eventCount} 个事件，` : '';
  const poster = sanitizeSharePoster(calendar?.share?.poster);
  const version = calendar?.share?.posterVersion;
  const suffix = typeof version === 'string' && /^[0-9a-f]{10}$/.test(version) ? `?v=${version}` : '';
  return {
    url,
    title,
    text: `${title}：${count}可订阅或下载到手机日历。`,
    poster: poster ? poster + suffix : '',
    fileName: `${String(calendar?.title ?? '日历').replace(/[\\/:*?"<>|\s]+/g, '')}-日历分享.jpg`,
  };
}

// Which ways of sharing to offer, from what this browser can actually do.
export function shareCapabilities(userAgent = '', nav = {}) {
  const inApp = isInAppBrowser(userAgent);
  const mobile = /Android|iPhone|iPad|iPod|HarmonyOS|Mobile/i.test(userAgent) || (nav.maxTouchPoints ?? 0) > 1;
  return {
    inApp,
    wechat: isWeChat(userAgent),
    mobile,
    nativeShare: !inApp && typeof nav.share === 'function',
    // In-app browsers block downloads; long-press is the way there.
    download: !inApp,
  };
}

async function copyText(text, fallbackParent, label = '分享文字和链接，手动复制') {
  const getText = typeof text === 'function' ? text : () => text;
  try {
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText(getText());
    return true;
  } catch {
    let field = fallbackParent.querySelector('.share-sheet__copy-field');
    if (!field) {
      field = document.createElement('textarea');
      field.readOnly = true;
      field.rows = 2;
      field.className = 'share-sheet__copy-field';
      fallbackParent.append(field);
    }
    field.setAttribute('aria-label', label);
    field.value = getText();
    field.focus();
    field.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    }
  }
}

let activeShare = null;

// While the share sheet is open, screen readers must not wander behind it.
function setPageInert(on) {
  for (const el of document.querySelectorAll('body > header, body > main, body > footer, body > .skip-link, body > .shared-calendar, body > .in-app-notice')) {
    if (on) el.setAttribute('inert', '');
    else el.removeAttribute('inert');
  }
}

function closeShareSheet() {
  if (!activeShare) return;
  const {overlay, opener, onKey} = activeShare;
  activeShare = null;
  document.removeEventListener('keydown', onKey, true);
  document.documentElement.classList.remove('has-share-sheet');
  setPageInert(false);
  overlay.remove();
  opener?.focus?.({preventScroll: true});
}

function setTemporaryLabel(button, label, reset) {
  button.textContent = label;
  clearTimeout(button.resetTimer);
  button.resetTimer = setTimeout(() => { button.textContent = reset; }, 2200);
}

// The sheet's frame: header, close button, focus trap and Esc. Callers fill
// the body and get back where to put the poster, the buttons and notes.
function mountShareSheet(heading, opener) {
  closeShareSheet();
  const overlay = document.createElement('div');
  overlay.className = 'share-overlay';
  const sheet = document.createElement('div');
  sheet.className = 'share-sheet';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-labelledby', 'share-sheet-title');
  overlay.append(sheet);

  const header = document.createElement('div');
  header.className = 'share-sheet__header';
  appendText(header, 'h2', heading).id = 'share-sheet-title';
  const close = createButton('关闭');
  close.className = 'share-sheet__close';
  close.setAttribute('aria-label', '关闭分享');
  close.addEventListener('click', closeShareSheet);
  header.append(close);
  sheet.append(header);

  const onKey = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeShareSheet();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = [...sheet.querySelectorAll('button:not([hidden]), a[href], textarea')].filter(el => !el.hidden);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };
  overlay.addEventListener('click', event => {
    if (event.target === overlay) closeShareSheet();
  });
  const show = () => {
    document.addEventListener('keydown', onKey, true);
    document.documentElement.classList.add('has-share-sheet');
    setPageInert(true);
    document.body.append(overlay);
    activeShare = {overlay, opener, onKey};
    close.focus({preventScroll: true});
  };
  return {overlay, sheet, show};
}

function posterTip(caps, target, ready = true) {
  if (!ready) return '海报马上就好……';
  return caps.inApp
    ? (caps.wechat ? `长按上面的图片，选「发送给朋友」或「保存图片」。朋友长按图里的二维码就能打开${target}。` : `长按上面的图片可以发送给朋友或保存，图里的二维码能直接打开${target}。`)
    : caps.mobile ? `长按图片也能保存或转发，图里的二维码能直接打开${target}。`
      : `用手机扫图里的二维码就能打开${target}；也可以保存图片发到微信。`;
}

// Share buttons under a poster: image (when the system sheet takes files),
// link, copy and save. setPoster(src, file) fills them in once it is drawn.
function appendShareActions(sheet, details, caps) {
  const actions = document.createElement('div');
  actions.className = 'share-sheet__actions';
  sheet.append(actions);
  let file = null;

  const imageShare = createButton('分享图片');
  imageShare.className = 'button button--primary';
  imageShare.hidden = true;
  imageShare.addEventListener('click', async () => {
    if (!file) return;
    try {
      await navigator.share({files: [file], title: details.title, text: `${details.text}\n${details.url}`});
    } catch (error) {
      if (error?.name !== 'AbortError') setTemporaryLabel(imageShare, '这里不支持分享图片', '分享图片');
    }
  });
  actions.append(imageShare);

  let linkShare = null;
  if (caps.nativeShare) {
    linkShare = createButton('分享链接');
    linkShare.className = 'button button--primary';
    linkShare.addEventListener('click', async () => {
      try {
        await navigator.share({title: details.title, text: details.text, url: details.url});
      } catch (error) {
        if (error?.name !== 'AbortError') setTemporaryLabel(linkShare, '分享没成功，试试复制链接', '分享链接');
      }
    });
    actions.append(linkShare);
  }

  const copy = createButton('复制链接');
  copy.className = 'button';
  copy.addEventListener('click', async () => {
    const copied = await copyText(() => `${details.text}\n${details.url}`, sheet);
    setTemporaryLabel(copy, copied ? '已复制，去粘贴给朋友吧' : '请手动复制下面的文字', '复制链接');
  });
  actions.append(copy);

  const save = document.createElement('a');
  save.className = 'button';
  save.textContent = '保存图片';
  save.download = details.fileName;
  save.hidden = true;
  actions.append(save);

  if (caps.wechat) {
    appendText(sheet, 'p', '也可以点右上角「···」→「发送给朋友」，但微信只显示标题和链接，不带图片。', 'share-sheet__note');
  }
  appendText(sheet, 'p', details.url.replace(/^https?:\/\//, ''), 'share-sheet__url');

  return {
    setPoster(src, posterFile = null) {
      file = null;
      save.removeAttribute('href');
      save.hidden = true;
      imageShare.hidden = true;
      if (linkShare) linkShare.className = 'button button--primary';
      if (src && caps.download) {
        save.href = src;
        save.hidden = false;
      }
      if (posterFile && caps.nativeShare && navigator.canShare?.({files: [posterFile]})) {
        file = posterFile;
        imageShare.hidden = false;
        if (linkShare) linkShare.className = 'button';
      }
    },
  };
}

export function openShareSheet(calendar, opener, siteUrl = '') {
  const details = shareDetails(calendar, siteUrl);
  if (!details.url) return;
  const caps = shareCapabilities(navigator.userAgent, navigator);
  const target = calendar.share?.slug ? '这个日历' : '这个网站';
  const {sheet, show} = mountShareSheet(`分享「${calendar?.title ?? 'ICS Calendar Shelf'}」`, opener);

  if (details.poster) {
    const figure = document.createElement('figure');
    figure.className = 'share-sheet__poster';
    const image = document.createElement('img');
    image.src = details.poster;
    image.alt = `${calendar?.title ?? '日历'}分享图，带二维码`;
    image.decoding = 'async';
    image.width = 1080;
    image.height = 1440;
    figure.append(image);
    appendText(figure, 'figcaption', posterTip(caps, target), caps.inApp ? 'share-sheet__tip share-sheet__tip--strong' : 'share-sheet__tip');
    sheet.append(figure);
  }
  const actions = appendShareActions(sheet, details, caps);
  if (details.poster) {
    actions.setPoster(details.poster);
    // Fetch the poster now so the share button can pass it straight to the
    // system sheet while the tap still counts as a user gesture (Safari).
    if (caps.nativeShare && typeof File === 'function') {
      fetch(details.poster).then(response => response.ok ? response.blob() : null).then(blob => {
        if (blob) actions.setPoster(details.poster, new File([blob], details.fileName, {type: 'image/jpeg'}));
      }).catch(() => {});
    }
  }
  show();
}

// ---------- Day poster ----------
// "Today" (or any day) across every calendar, painted in the browser by
// assets/day-poster.js, which loads only when the sheet opens. The build
// adds a content hash to this path so a deploy never meets a stale copy.
const DAY_POSTER_MODULE = './day-poster.js';
let dayPosterModule = null;
function loadDayPoster() {
  dayPosterModule ??= import(DAY_POSTER_MODULE).catch(error => {
    dayPosterModule = null;
    throw error;
  });
  return dayPosterModule;
}

// The events a day poster shows: the day's visible events, one per range.
export function dayPosterEvents(events = []) {
  const seen = new Set();
  return events.filter(event => {
    const key = event.rangeStart ? JSON.stringify([event.calendarId, event.summary, event.rangeStart]) : '';
    if (!key) return true;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function dayShareDetails(key, events, siteUrl = '', todayKey = key, {onlyFavorites = false} = {}) {
  const base = sanitizeAbsoluteUrl(normalizeCalendarUrl(siteUrl), SAFE_DOWNLOAD_PROTOCOLS).replace(/[#?].*$/, '');
  const [, m, d] = key.split('-').map(Number);
  const label = key === todayKey ? '今天' : `${m}月${d}日`;
  const names = events.slice(0, 3).map(event => String(event.summary ?? '').replace(/^\p{Extended_Pictographic}️?\s*/u, ''));
  const scope = onlyFavorites ? '我收藏的日历里，' : '';
  const text = events.length
    ? `${scope}${label}有 ${events.length} 个纪念日：${names.join('、')}${events.length > 3 ? ' 等' : ''}。来 ICS Calendar Shelf 一键订阅吧。`
    : `${scope}${label}没有纪念日，来 ICS Calendar Shelf 看看接下来有什么吧。`;
  return {
    url: base ? `${base}#d=${key}` : '',
    title: `🗓️ ${label}的纪念日 · ICS Calendar Shelf`,
    text,
    fileName: `${m}月${d}日纪念日海报.jpg`,
    label,
  };
}

function svgImage(markup) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  });
}

async function paintDayPoster(module, key, shown) {
  const next = new Date(`${key}T12:00:00`);
  next.setDate(next.getDate() + 1);
  const upcoming = shown.length ? [] : upcomingAcrossCalendars(state.monthEvents, toDateKey(next), 60, 3,
    event => !state.hiddenCalendars.has(event.calendarId)).map(event => ({...event, daysAway: event.daysAway + 1}));
  const lead = shown.find(event => state.favorites.has(event.calendarId)) ?? shown[0];
  const leadLines = lead ? MASCOTS[mascotFor(lead)]?.lines : null;
  const plan = module.planDayPoster({
    dateKey: key, todayKey: state.todayKey, upcoming, favorites: state.favorites,
    events: shown.map(event => ({...event, mascot: mascotFor(event)})),
    siteUrl: state.siteShare?.url ?? location.origin + location.pathname.replace(/[^/]*$/, ''),
    anniversary: event => anniversaryOf({...event, date: key}),
    bubble: leadLines?.length ? leadLines[Number(key.slice(-2)) % leadLines.length] : '',
  });
  const env = {
    createCanvas: (width, height) => Object.assign(document.createElement('canvas'), {width, height}),
    loadSvg: svgImage,
    mascotSvg: id => mascotMarkup(id),
  };
  let canvas = await module.drawDayPoster(plan, env);
  let src;
  try {
    src = canvas.toDataURL('image/jpeg', 0.92);
  } catch {
    // An engine that taints canvases with SVG images: draw with emoji instead.
    canvas = await module.drawDayPoster(plan, {...env, loadSvg: null});
    src = canvas.toDataURL('image/jpeg', 0.92);
  }
  const blob = await new Promise(resolve => {
    try { canvas.toBlob(resolve, 'image/jpeg', 0.92); } catch { resolve(null); }
  });
  return {src, blob, width: canvas.width, height: canvas.height};
}

export function openDayShareSheet(key, opener) {
  const events = dayPosterEvents(visibleEvents(key));
  const siteUrl = state.siteShare?.url ?? location.origin + location.pathname.replace(/[^/]*$/, '');
  const details = dayShareDetails(key, events, siteUrl, state.todayKey);
  if (!details.url) return;
  const caps = shareCapabilities(navigator.userAgent, navigator);
  const {sheet, show} = mountShareSheet(`分享${details.label}的纪念日`, opener);
  const favoriteEvents = events.filter(event => state.favorites.has(event.calendarId));
  const favoriteCount = favoriteEvents.length;
  let onlyFavorites = false;
  let paintId = 0;

  if (favoriteCount && favoriteCount < events.length) {
    const scope = document.createElement('div');
    scope.className = 'segmented share-sheet__scope';
    scope.setAttribute('role', 'group');
    scope.setAttribute('aria-label', '海报里放哪些纪念日');
    for (const [value, label] of [['all', `全部 ${events.length} 件`], ['favorites', `★ 只放收藏 ${favoriteCount} 件`]]) {
      const button = createButton(label);
      button.dataset.scope = value;
      button.setAttribute('aria-pressed', String(value === 'all'));
      scope.append(button);
    }
    scope.addEventListener('click', event => {
      const button = event.target.closest('button[data-scope]');
      if (!button) return;
      const next = button.dataset.scope === 'favorites';
      if (next === onlyFavorites) return;
      onlyFavorites = next;
      for (const item of scope.querySelectorAll('button')) item.setAttribute('aria-pressed', String(item === button));
      paint();
    });
    sheet.append(scope);
  }

  const figure = document.createElement('figure');
  figure.className = 'share-sheet__poster is-loading';
  figure.setAttribute('aria-busy', 'true');
  const image = document.createElement('img');
  image.alt = `${details.label}的纪念日海报，带二维码`;
  image.width = 1080;
  image.height = 1440;
  image.hidden = true;
  const placeholder = document.createElement('div');
  placeholder.className = 'share-sheet__placeholder';
  placeholder.append(mascotSvg(events[0] ? mascotFor(events[0]) : 'pagey', 'mascot'));
  appendText(placeholder, 'span', '正在画海报……');
  const tip = appendText(figure, 'figcaption', '', caps.inApp ? 'share-sheet__tip share-sheet__tip--strong' : 'share-sheet__tip');
  figure.prepend(image, placeholder);
  sheet.append(figure);
  const actions = appendShareActions(sheet, details, caps);

  async function paint() {
    const id = ++paintId;
    const shown = onlyFavorites ? favoriteEvents : events;
    Object.assign(details, dayShareDetails(key, shown, siteUrl, state.todayKey, {onlyFavorites}));
    const copyField = sheet.querySelector('.share-sheet__copy-field');
    if (copyField) copyField.value = `${details.text}\n${details.url}`;
    actions.setPoster();
    image.hidden = true;
    image.removeAttribute('src');
    placeholder.hidden = false;
    placeholder.lastElementChild.textContent = '正在画海报……';
    figure.classList.add('is-loading');
    figure.setAttribute('aria-busy', 'true');
    tip.textContent = posterTip(caps, '', false);
    try {
      const module = await loadDayPoster();
      if (id !== paintId || !figure.isConnected) return;
      const poster = await paintDayPoster(module, key, shown);
      if (id !== paintId || !figure.isConnected) return;
      image.src = poster.src;
      image.width = poster.width;
      image.height = poster.height;
      image.hidden = false;
      placeholder.hidden = true;
      figure.classList.remove('is-loading');
      figure.removeAttribute('aria-busy');
      tip.textContent = posterTip(caps, '这一天的纪念日');
      const file = poster.blob && typeof File === 'function' ? new File([poster.blob], details.fileName, {type: 'image/jpeg'}) : null;
      actions.setPoster(poster.src, file);
    } catch {
      if (id !== paintId || !figure.isConnected) return;
      placeholder.lastElementChild.textContent = '海报没画出来，可以先复制链接分享。';
      figure.classList.remove('is-loading');
      figure.removeAttribute('aria-busy');
      tip.textContent = '';
    }
  }
  show();
  paint();
}

// Share pages (genshin.html …) and #c=<slug> links open on that calendar.
export function sharedSlug(bodySlug = '', hash = '') {
  const fromHash = /^#c=([a-z0-9-]+)$/.exec(hash)?.[1] ?? '';
  return /^[a-z0-9-]+$/.test(bodySlug) ? bodySlug : fromHash;
}

function renderSharedCalendar() {
  const slug = sharedSlug(document.body?.dataset.calendar ?? '', location.hash);
  const calendar = slug && state.calendars.find(item => item.share?.slug === slug);
  if (!calendar) return;
  const section = document.createElement('section');
  section.className = 'shared-calendar';
  section.setAttribute('aria-labelledby', 'shared-calendar-title');
  const heading = document.createElement('div');
  heading.className = 'shared-calendar__header';
  appendText(heading, 'h2', `📮 朋友分享给你：${calendar.title}`).id = 'shared-calendar-title';
  const all = document.createElement('a');
  all.href = '#catalog-controls';
  all.textContent = `看看全部 ${state.calendars.length} 份日历`;
  heading.append(all);
  section.append(heading, createCard(calendar, {shared:true}));
  // Above the hero, so a friend opening the link sees the calendar first.
  const hero = document.querySelector('.hero');
  if (hero) hero.before(section);
  else document.querySelector('main')?.prepend(section);
}

// Day posters link to #d=YYYY-MM-DD: open the month view on that day.
export function sharedDayKey(hash = '') {
  const key = /^#d=([0-9]{4}-[0-9]{2}-[0-9]{2})$/.exec(hash)?.[1] ?? '';
  return key && isValidDateKey(key) ? key : '';
}

function renderSharedDay() {
  const key = sharedDayKey(location.hash);
  if (!key) return;
  state.sharedDay = key;
  selectDate(key);
  updateDayDetail();
  const section = document.querySelector('.month-overview');
  requestAnimationFrame(() => section?.scrollIntoView({block: 'start'}));
}

function bindSiteShare() {
  const button = document.getElementById('share-site');
  button?.addEventListener('click', () => {
    const share = state.siteShare ?? {url: location.origin + location.pathname.replace(/[^/]*$/, '')};
    openShareSheet({title: 'ICS Calendar Shelf', eventCount: state.calendars.reduce((sum, c) => sum + (c.eventCount ?? 0), 0),
      visual: {emoji: '🗓️'}, share}, button, share.url);
  });
}

function renderInAppNotice() {
  if (!isInAppBrowser(navigator.userAgent)) return;
  const notice = document.createElement('aside');
  notice.id = 'in-app-notice';
  notice.className = 'in-app-notice';
  notice.setAttribute('role', 'note');
  notice.setAttribute('aria-label', '在浏览器打开');
  notice.tabIndex = -1;
  appendText(notice,'strong',isWeChat(navigator.userAgent) ? '微信里打开的日历' : '正在使用 App 内置浏览器');
  appendText(notice,'p','先点右上角「···」→「在浏览器打开」，再添加。没有这一项，可以复制网页地址到 Safari 或系统浏览器。');
  const copy = createButton('复制网页地址');
  copy.className = 'button';
  copy.addEventListener('click',async () => {
    // Stars stay behind in the in-app browser, so the link takes them along.
    const link = document.body.dataset.calendar || location.hash ? '' : favoritesLink(favoriteCalendars(), siteAddress());
    const copied = await copyText(link || location.href, notice, '网页链接，手动复制');
    setTemporaryLabel(copy,copied ? '已复制网页地址' : '请手动复制下方地址','复制网页地址');
  });
  notice.append(copy);
  document.querySelector('.hero')?.before(notice);
}

// The production build embeds the index in the page; calendars.json stays
// as the fallback for local previews and older cached pages.
export function readEmbeddedIndex(element) {
  if (!element?.textContent) return null;
  try {
    const index = JSON.parse(element.textContent);
    return index && typeof index === 'object' && Array.isArray(index.calendars) ? index : null;
  } catch {
    return null;
  }
}

async function loadIndex() {
  const embedded = readEmbeddedIndex(document.getElementById('calendar-data'));
  if (embedded) return embedded;
  const response = await fetch('calendars.json', { cache: 'no-cache' });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
}

async function init() {
  installMascotSprite();
  bindControls();
  initializeMonthControls();
  bindUpcoming();
  bindAgenda();
  bindCardMascots();
  bindThemePicker();
  bindSiteShare();
  renderInAppNotice();

  let index;
  try {
    index = await loadIndex();
  } catch (error) {
    renderMonthCalendar();
    renderStats({ totalCalendars: 0, totalEvents: 0 });
    renderCategoryFilters();
    renderThemePicker();
    renderLoadError(error);
    return;
  }

  state.calendars = Array.isArray(index.calendars) ? index.calendars : [];
  state.categories = Array.isArray(index.categories) ? index.categories : [];
  state.siteShare = index.share && typeof index.share === 'object' ? index.share : null;
  state.monthEvents = groupEventsByDate(state.calendars);
  pruneStalePrefs();
  const range = document.getElementById('preview-range');
  if (range && index.previewYears) range.textContent =
    `循环事件预览：${index.previewYears.start}–${index.previewYears.end} 年。下载和订阅不受此范围限制。`;
  syncMonthSelects();
  renderMonthCalendar();
  renderStats(index);
  renderUpcoming();
  renderAgenda();
  renderCategoryFilters();
  renderCalendars();
  renderThemePicker();
  renderTodayParty();
  renderSharedCalendar();
  renderSharedDay();
  renderSharedFavorites();
  addEventListener('hashchange', () => { renderSharedDay(); renderSharedFavorites(); });
  // A tab left open past midnight should move "today" along with the clock.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refreshToday();
  });
  addEventListener('focus', () => refreshToday());
}

// Favourites and hidden calendars are stored by id; drop ids whose calendar
// was renamed or removed so they can't leave an empty 收藏 view behind.
function pruneStalePrefs() {
  const known = new Set(state.calendars.map(calendar => calendar.id));
  const favorites = new Set([...state.favorites].filter(id => known.has(id)));
  const hidden = new Set([...state.hiddenCalendars].filter(id => known.has(id)));
  if (favorites.size === state.favorites.size && hidden.size === state.hiddenCalendars.size) return;
  state.favorites = favorites;
  state.hiddenCalendars = hidden;
  if (!favorites.size) state.upcomingScope = 'all';
  savePrefs();
}

export function refreshToday(now = new Date()) {
  const key = toDateKey(now);
  if (key === state.todayKey) return false;
  const followToday = state.selectedDate === state.todayKey;
  state.todayKey = key;
  if (followToday) {
    state.selectedDate = key;
    state.monthYear = now.getFullYear();
    state.month = now.getMonth() + 1;
    syncMonthSelects();
  }
  previewCache = new WeakMap();
  if (!state.calendars.length) return true;
  renderMonthCalendar();
  renderUpcoming();
  renderAgenda();
  renderCalendars();
  renderTodayParty();
  return true;
}

if (hasDocument) {
  init();
}
