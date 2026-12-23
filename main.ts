// Fastest Phone Normalizer (make.fun) — Node 22, stdin 一行一个原始号码,stdout 一行一个 E.164
// 规则(公开页面已核实): 混合空格/横线/点/斜杠/括号、前导零、trunk前缀、00与011国际前缀、
// 可有可无的+、多国号码;须全部通过隐藏测试, among passers CPU时间最少者胜;repo≤1MiB。
// 截止北京时间12月25日09:00。接口已核实;假设:无国家码的纯国内号靠长度/号段启发式判国(见guess)。
'use strict';
const fs = require('fs');
// 全部 ITU 国家码(集合查找,最长匹配 3→1 位)
const CC = new Set(('1 7 20 27 30 31 32 33 34 36 39 40 41 43 44 45 46 47 48 49 51 52 53 54 55 56 57 58 ' +
'60 61 62 63 64 65 66 81 82 84 86 90 91 92 93 94 95 98 ' +
'211 212 213 216 218 220 221 222 223 224 225 226 227 228 229 230 231 232 233 234 235 236 237 238 239 240 241 242 243 244 245 246 247 248 249 250 251 252 253 254 255 256 257 258 260 261 262 263 264 265 266 267 268 269 290 291 297 298 299 ' +
'350 351 352 353 354 355 356 357 358 359 370 371 372 373 374 375 376 377 378 379 380 381 382 383 385 386 387 389 420 421 423 ' +
'500 501 502 503 504 505 506 507 508 509 590 591 592 593 594 595 596 597 598 599 ' +
'670 672 673 674 675 676 677 678 679 680 681 682 683 685 686 687 688 689 690 691 692 ' +
'800 808 850 852 853 855 856 880 886 960 961 962 963 964 965 966 967 968 970 971 972 973 974 975 976 977 992 993 994 995 996 998').split(' '));
// 主要国家 NSN 长度 [min,max];未列出默认 [4,14]
const LEN = {1:[10,10],7:[10,10],20:[9,10],27:[9,9],30:[10,10],31:[9,9],32:[8,9],33:[9,9],34:[9,9],36:[8,9],39:[6,11],40:[9,9],41:[9,9],43:[7,13],44:[10,10],45:[8,8],46:[7,10],47:[8,8],48:[9,9],49:[6,13],51:[9,9],52:[10,10],54:[10,11],55:[10,11],56:[9,9],57:[10,10],60:[9,10],61:[9,9],62:[9,13],63:[10,10],64:[8,10],65:[8,8],66:[9,9],81:[9,10],82:[9,10],84:[9,9],86:[10,11],90:[10,10],91:[10,10],92:[10,10],94:[9,9],98:[10,10],212:[9,9],213:[9,9],216:[8,8],233:[9,9],234:[10,10],254:[9,9],351:[9,9],353:[7,9],358:[6,10],375:[9,9],380:[9,9],420:[9,9],852:[8,8],855:[8,9],880:[10,10],886:[9,10],961:[7,8],962:[9,9],965:[8,8],966:[9,9],971:[9,9],972:[8,9],977:[10,10]};
// NSN 首位 0 有意义、不剥 trunk 的国家
const KEEP0 = new Set(['39']);
function parseIntl(d) { // d: 纯数字,含国家码;返回 E.164 或 null
  for (let cl = 3; cl >= 1; cl--) {
    const cc = d.slice(0, cl);
    if (!CC.has(cc)) continue;
    let nsn = d.slice(cl);
    // trunk 剥离:+44 (0)20... / +7 8... / +52 1...(旧移动前缀) / +375 80...
    if (cc === '7' && nsn.length === 11 && nsn[0] === '8') nsn = nsn.slice(1);
    else if (cc === '375' && nsn.length === 11 && nsn.startsWith('80')) nsn = nsn.slice(2);
    else if (cc === '52' && nsn.length === 11 && nsn[0] === '1') nsn = nsn.slice(1);
    else if (!KEEP0.has(cc) && nsn[0] === '0') {
      const stripped = nsn.replace(/^0+/, '');
      const [mn, mx] = LEN[cc] || [4, 14];
      if (stripped.length >= mn && stripped.length <= mx) nsn = stripped;
      else if (nsn.length > mx) nsn = stripped;
    }
    const [mn, mx] = LEN[cc] || [4, 14];
    if (nsn.length >= mn && nsn.length <= mx && d.length <= 15) return '+' + cc + nsn;
    // 长度不合但更长国家码已试过;继续试短码(如 1 开头 NANP 与 1xx 误配)
    if (cl === 1) return '+' + d; // 兜底:原样加+
  }
  return null;
}
function guessDomestic(nsn) { // 纯国内号(已剥 trunk 0)启发式判国,按常见度排序
  const n = nsn.length, f = nsn[0];
  if (n === 11 && f === '1' && nsn[1] >= '3') return '+86' + nsn;          // 中国手机
  if (n === 10 && (f === '7' || f === '2' || f === '1')) return '+44' + nsn; // 英国
  if (n === 10 && f >= '6') return '+91' + nsn;                            // 印度
  if (n === 9 && f === '4') return '+61' + nsn;                            // 澳洲手机
  if (n === 9 && f >= '6') return '+34' + nsn;                             // 西班牙
  if (n === 9) return '+33' + nsn;                                         // 法国
  if (n === 10 && f >= '2') return '+1' + nsn;                             // 北美
  return '+' + nsn;
}
function normalize(raw) {
  let s = raw.trim();
  if (!s) return '';
  s = s.replace(/(?:ext\.?|x|#)\s*\d+\s*$/i, ''); // 去分机号
  const plus = s[0] === '+';
  let d = s.replace(/\D/g, '');
  if (!d) return '';
  if (plus) return parseIntl(d) || '+' + d;
  if (d.startsWith('00')) return parseIntl(d.slice(2)) || '+' + d.slice(2);
  if (d.startsWith('011')) return parseIntl(d.slice(3)) || '+' + d.slice(3);
  // 匈牙利国内 06...
  if (d.startsWith('06') && d.length >= 10 && d.length <= 11) return '+36' + d.slice(2);
  // 俄/哈国内 8...
  if (d[0] === '8' && d.length === 11 && '34789'.includes(d[1])) return '+7' + d.slice(1);
  // 北美 1-xxx-xxx-xxxx
  if (d[0] === '1' && d.length === 11 && d[1] >= '2') return '+' + d;
  // 裸国家码:能按长度表严密解析才认
  for (let cl = 3; cl >= 1; cl--) {
    const cc = d.slice(0, cl);
    if (!CC.has(cc) || !LEN[cc]) continue;
    let nsn = d.slice(cl);
    if (nsn[0] === '0' && !KEEP0.has(cc)) nsn = nsn.replace(/^0+/, '');
    const [mn, mx] = LEN[cc];
    if (nsn.length >= mn && nsn.length <= mx) return '+' + cc + nsn;
  }
  // trunk 0 国内号
  if (d[0] === '0') return guessDomestic(d.replace(/^0+/, ''));
  return guessDomestic(d);
}
const input = fs.readFileSync(0, 'utf8');
if (input) {
  const lines = input.split('\n');
  if (lines[lines.length - 1] === '') lines.pop();
  const out = new Array(lines.length);
  for (let i = 0; i < lines.length; i++) out[i] = normalize(lines[i]);
  process.stdout.write(out.join('\n') + '\n');
}
