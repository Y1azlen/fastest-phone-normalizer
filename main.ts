const fs = require('fs');
// calling code -> [has trunk 0, allowed national lengths] (kit table)
const T: any = {
  1:[0,[10]],20:[1,[8,9,10]],27:[1,[9]],30:[0,[10]],31:[1,[9]],32:[1,[8,9]],
  33:[1,[9]],34:[0,[9]],39:[0,[6,7,8,9,10,11]],40:[1,[9]],41:[1,[9]],
  44:[1,[9,10]],45:[0,[8]],46:[1,[7,8,9]],47:[0,[8]],48:[0,[9]],
  49:[1,[6,7,8,9,10,11]],51:[1,[8,9]],52:[0,[10]],55:[1,[10,11]],56:[0,[9]],
  60:[1,[8,9,10]],61:[1,[9]],64:[1,[8,9,10]],65:[0,[8]],66:[1,[8,9]],
  81:[1,[9,10]],82:[1,[8,9,10]],84:[1,[9,10]],86:[1,[10,11]],90:[1,[10]],
  91:[1,[10]],92:[1,[9,10]],94:[1,[9]],212:[1,[9]],234:[1,[8,10]],
  254:[1,[9]],351:[0,[9]],353:[1,[7,8,9]],380:[1,[9]],420:[0,[9]],
  852:[0,[8]],886:[1,[8,9]],966:[1,[9]],971:[1,[8,9]],972:[1,[8,9]],
};
function norm(line: string): string {
  const m = line.search(/[A-Za-z#]/);
  let part = line;
  if (m >= 0) {
    if (!/^(extension|ext\.?|x|#)[ \t]*\d{1,6}[ \t]*$/i.test(line.slice(m))) return 'INVALID';
    part = line.slice(0, m);
  }
  if (/[^0-9+ \t\-.\/()]/.test(part)) return 'INVALID';
  const plus = part.indexOf('+');
  if (plus >= 0 && (part.indexOf('+', plus + 1) >= 0 || /\d/.test(part.slice(0, plus)))) return 'INVALID';
  let d = part.replace(/\D/g, '');
  if (!d) return 'INVALID';
  if (plus < 0) {
    if (d.startsWith('00')) d = d.slice(2);
    else if (d.startsWith('011')) d = d.slice(3);
    else if (d[0] === '0') return 'INVALID';
    else if (d.length === 10 && d[0] >= '2') return '+1' + d;
  }
  for (let n = 3; n >= 1; n--) {
    const code = d.slice(0, n), e = T[code];
    if (!e) continue;
    let nat = d.slice(n);
    if (e[0] && nat[0] === '0') nat = nat.slice(1);
    if (!e[1].includes(nat.length)) return 'INVALID';
    if (nat[0] === '0' && code !== '39') return 'INVALID';
    if (code === '1' && nat[0] < '2') return 'INVALID';
    return '+' + code + nat;
  }
  return 'INVALID';
}
const f = fs.readdirSync('/input').find((x: string) => x.endsWith('.in'));
const text = fs.readFileSync('/input/' + f, 'utf8');
const lines = text === '' ? [] : text.replace(/\n$/, '').split('\n').map((s: string) => s.replace(/\r$/, ''));
fs.mkdirSync('/output', { recursive: true });
fs.writeFileSync('/output/' + f.replace(/\.in$/, '.out'), lines.map(norm).join('\n') + (lines.length ? '\n' : ''));
