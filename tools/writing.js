#!/usr/bin/env node
'use strict';
// ---------------------------------------------------------------------------
// Stormwake writing tool.
//
// The game's words live all through its code: radio lines in each mission's
// file, briefings in js/scenes.js, gear text in js/weapons.js and so on. This
// tool finds every piece of player-facing text, so the writing editor
// (tools/writing.html) can show it in one place, mission by mission, and it
// writes the edits made there back into the code.
//
//   node tools/writing.js extract
//       Reads the game and writes tools/writing-data.js for the editor.
//   node tools/writing.js apply [edits.json]
//       Writes the edits exported from the editor into the game's files, then
//       extracts again. With no file it takes the newest
//       stormwake-writing-edits*.json in your Downloads folder or in tools/.
//   node tools/writing.js check [edits.json]
//       Says what apply would do, and changes nothing.
//
// No dependencies: Node alone. The game itself never loads any of this.
// ---------------------------------------------------------------------------

const fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.resolve(__dirname, '..');
const JS = path.join(ROOT, 'js');
const OUT = path.join(__dirname, 'writing-data.js');

// ---------------------------------------------------------------------------
// A small JavaScript lexer: just enough to find string literals, template
// literals and the brackets, names and keys around them. It skips comments
// and regular expressions so a quote inside one isn't taken for a string.
// ---------------------------------------------------------------------------
const REGEX_AFTER = new Set(['return', 'typeof', 'case', 'do', 'else', 'in', 'of', 'new', 'delete', 'void', 'throw', 'instanceof', 'yield', 'await']);
const isIdStart = c => /[A-Za-z_$\u0080-\uffff]/.test(c);
const isId = c => /[\w$\u0080-\uffff]/.test(c);

function lex(src, file) {
  const toks = [], n = src.length, braces = [], tpls = [];
  let i = 0, prev = null;
  const push = t => { toks.push(t); prev = t; };
  const fail = msg => { throw new Error(`${file}: ${msg} at line ${lineOf(src, i)}`); };
  const regexOk = () => !prev || (prev.t === 'p' ? !(prev.v === ')' || prev.v === ']' || prev.v === '}') : prev.t === 'id' ? REGEX_AFTER.has(prev.v) : false);
  // reads a template literal from i (just past ` or past the } closing a hole)
  const tplChunk = () => {
    const tpl = tpls[tpls.length - 1];
    while (i < n) {
      const c = src[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '`') { i++; tpl.e = i; tpls.pop(); prev = tpl; return; }
      if (c === '$' && src[i + 1] === '{') { tpl.holes.push({ s: i, e: -1 }); i += 2; braces.push('t'); prev = { t: 'p', v: '(' }; return; }
      i++;
    }
    fail('unterminated template literal');
  };
  while (i < n) {
    const c = src[i];
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === '\ufeff') { i++; continue; }
    if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); if (e < 0) fail('unterminated comment'); i = e + 2; continue; }
    if (c === '"' || c === "'") {
      const s = i; i++;
      while (i < n && src[i] !== c) { if (src[i] === '\\') i++; else if (src[i] === '\n') fail('newline in string'); i++; }
      if (i >= n) fail('unterminated string');
      i++; push({ t: 'str', s, e: i, q: c }); continue;
    }
    if (c === '`') { const tpl = { t: 'tpl', s: i, e: -1, q: '`', holes: [] }; push(tpl); tpls.push(tpl); i++; tplChunk(); continue; }
    if (c === '/' && regexOk()) {
      const s = i; let cls = false; i++;
      while (i < n) {
        const d = src[i];
        if (d === '\\') { i += 2; continue; }
        if (d === '\n') fail('newline in regex');
        if (d === '[') cls = true; else if (d === ']') cls = false; else if (d === '/' && !cls) break;
        i++;
      }
      i++; while (i < n && /[a-z]/.test(src[i])) i++;
      push({ t: 're', s, e: i }); continue;
    }
    if (isIdStart(c)) { const s = i; while (i < n && isId(src[i])) i++; push({ t: 'id', v: src.slice(s, i), s, e: i }); continue; }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1]))) {
      const s = i;
      while (i < n && (/[0-9A-Za-z_.]/.test(src[i]) || ((src[i] === '+' || src[i] === '-') && /[eE]/.test(src[i - 1]) && !/^0[xX]/.test(src.slice(s, i))))) i++;
      push({ t: 'num', v: src.slice(s, i), s, e: i }); continue;
    }
    if (c === '{') { braces.push('b'); push({ t: 'p', v: '{', s: i, e: i + 1 }); i++; continue; }
    if (c === '}') {
      const top = braces.pop();
      if (top === 't') { const tpl = tpls[tpls.length - 1]; tpl.holes[tpl.holes.length - 1].e = i + 1; i++; tplChunk(); continue; }
      push({ t: 'p', v: '}', s: i, e: i + 1 }); i++; continue;
    }
    if (c === '=' && src[i + 1] === '>') { push({ t: 'p', v: '=>', s: i, e: i + 2 }); i += 2; continue; }
    if (c === '.' && src[i + 1] === '.' && src[i + 2] === '.') { push({ t: 'p', v: '...', s: i, e: i + 3 }); i += 3; continue; }
    push({ t: 'p', v: c, s: i, e: i + 1 }); i++;
  }
  if (braces.length || tpls.length) fail('unbalanced braces at end of file');
  return toks;
}

function lineOf(src, pos) { let l = 1; for (let i = 0; i < pos && i < src.length; i++) if (src[i] === '\n') l++; return l; }

// ---------------------------------------------------------------------------
// String values: what a literal says, and how to write a new value back in
// its place. Template literals show their ${...} holes as they are written.
// ---------------------------------------------------------------------------
function unescapeJs(raw) {
  return raw.replace(/\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|\r\n|[\s\S])/g, (m, e) => {
    if (e[0] === 'u') return String.fromCodePoint(parseInt(e[1] === '{' ? e.slice(2, -1) : e.slice(1), 16));
    if (e[0] === 'x') return String.fromCharCode(parseInt(e.slice(1), 16));
    return ({ n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', 0: '\0', '\n': '', '\r\n': '' })[e] ?? e;
  });
}
// the text a literal shows; for a template literal, its holes kept verbatim
function valueOf(src, tok) {
  if (tok.t === 'str') return unescapeJs(src.slice(tok.s + 1, tok.e - 1));
  let out = '', at = tok.s + 1;
  for (const h of tok.holes) { out += unescapeJs(src.slice(at, h.s)) + src.slice(h.s, h.e); at = h.e; }
  return out + unescapeJs(src.slice(at, tok.e - 1));
}
const holesOf = (src, tok) => (tok.t === 'tpl' ? tok.holes.map(h => src.slice(h.s, h.e)) : []);

function quoteJs(text, q) {
  const esc = s => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t');
  if (q !== '`') {
    // keep the quote the line had, unless the new text needs the other one
    if (q === "'" && text.includes("'") && !text.includes('"')) q = '"';
    else if (q === '"' && text.includes('"') && !text.includes("'")) q = "'";
    return q + esc(text).split(q).join('\\' + q) + q;
  }
  return '`' + esc(text).replace(/`/g, '\\`') + '`';
}
// writes a new value for a template literal: its ${...} holes must all still
// be there, in the same order; everything between them is plain text
function quoteTpl(text, holes) {
  const esc = s => s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
  let out = '`', at = 0;
  for (const h of holes) {
    const j = text.indexOf(h, at);
    if (j < 0) return null;
    out += esc(text.slice(at, j)) + h; at = j + h.length;
  }
  return out + esc(text.slice(at)) + '`';
}

// ---------------------------------------------------------------------------
// Context: for each literal, the brackets it sits in, who says it, the key it
// is the value of, the function or table it belongs to.
// ---------------------------------------------------------------------------
const KINDS = new Set(['brief', 'talk', 'tip', 'chatter', 'stock']);
const SAY_CALLS = new Set(['say', 'brief', 'chat', 'radio', 'tip', 'talk', 'line']);
// keys whose string values are words a player reads
const TEXT_KEYS = new Set(['name', 'title', 'sub', 'kicker', 'caption', 'text', 'desc', 'tag', 'role', 'short', 'label', 'banner', 'hint', 'note', 'msg',
  'blurb', 'flavor', 'summary', 'lost', 'all', 'some', 'des', 'win', 'lose', 'fail', 'done', 'good', 'bad', 'line', 'lines', 'say', 'help', 'info',
  'head', 'body', 'detail', 'details', 'attack', 'attacks', 'what', 'how', 'why', 'effect', 'up', 'down', 'heading', 'subtitle', 'act', 'actName', 'credit', 'credits',
  'stat', 'stats', 'warn', 'warning', 'objective', 'goal', 'callsign', 'rank', 'place', 'where', 'when', 'quote', 'prompt', 'ok', 'cancel']);
// keys whose string values are code: ids, colours, sprite names and so on
const CODE_KEYS = new Set(['id', 'kind', 'type', 'who', 'set', 'front', 'view', 'side', 'mark', 'color', 'col', 'bg', 'icon', 'sfx', 'sound', 'track',
  'mission', 'scene', 'font', 'cls', 'class', 'className', 'key', 'slot', 'also', 'group', 'sprite', 'spr', 'art', 'mode', 'state', 'shape', 'pal', 'palette',
  'edge', 'unit', 'units', 'gun', 'main', 'special', 'system', 'weapon', 'wave', 'path', 'move', 'ai', 'fx', 'boss', 'next', 'prev', 'ref', 'tile', 'style', 'align', 'base',
  'stop', 'ease', 'dir', 'face', 'voice', 'tone', 'wav', 'inst', 'scale', 'chord', 'root', 'bass', 'lead', 'pad', 'drum', 'drums', 'perc', 'notes', 'pattern', 'seq', 'arp']);
// calls whose string arguments are never shown
const CODE_CALLS = /(^|\.)(log|warn|error|info|debug|assert|querySelector|querySelectorAll|getElementById|getElementsByClassName|closest|matches|add|remove|toggle|contains|addEventListener|removeEventListener|setAttribute|getAttribute|removeAttribute|hasAttribute|createElement|getItem|setItem|removeItem|fetch|require|play|sfx|tone|noise|beep|startTrack|playTrack|track|includes|indexOf|startsWith|endsWith|split|join|replace|replaceAll|padStart|padEnd|toFixed|toLocaleString|has|get|set|delete|find|filter|some|every|getContext|createLinearGradient|createRadialGradient|addColorStop|sprite|spr|getSprite|tint|pal|makeSprite|parseInt|parseFloat|Number|Error|TypeError|dispatchEvent|CustomEvent|Event|matchMedia|requestFullscreen|scrollIntoView|focus|blur|setProperty|getPropertyValue|atob|btoa|stringify|parse|emit|on|off|flag|hasFlag|kind|isKind|byKind|spawn|makeGround|makeEnemy|enemy|ground|spawnAir|spawnGround|placeGround|unit|mark|music|setTrack|preload|load|font)$/;
// calls whose string arguments are always shown
const SHOW_CALLS = /(^|\.)(say|brief|chat|showBanner|banner|toast|notify|popup|scorePop|flash|message|msg|announce|setText|alert|confirm|caption|subtitle|objective|addObjective|warn2|headline|ticker|stamp)$/;

function contexts(src, toks, file) {
  // matching brackets
  const match = new Array(toks.length).fill(-1), st = [];
  toks.forEach((t, k) => {
    if (t.t !== 'p') return;
    if (t.v === '(' || t.v === '[' || t.v === '{') st.push(k);
    else if (t.v === ')' || t.v === ']' || t.v === '}') { const o = st.pop(); if (o === undefined) throw new Error(`${file}: stray ${t.v} at line ${lineOf(src, t.s)}`); match[o] = k; match[k] = o; }
  });
  const P = (k, v) => toks[k] && toks[k].t === 'p' && toks[k].v === v;
  const ID = k => toks[k] && toks[k].t === 'id';
  const chainBefore = k => { // the dotted name ending at token k: G.say, UI.toast
    const parts = [];
    while (ID(k)) { parts.unshift(toks[k].v); if (P(k - 1, '.') || P(k - 1, '?.')) k -= 2; else break; }
    return parts.join('.');
  };
  const CONTROL = new Set(['if', 'for', 'while', 'switch', 'catch', 'with', 'return', 'function', 'typeof', 'new']);
  // the name of the thing a '{' at k opens, if it has one
  const nameFor = k => {
    if (P(k - 1, ':') && (ID(k - 2) || (toks[k - 2] && toks[k - 2].t === 'str')) && (P(k - 3, '{') || P(k - 3, ','))) return keyName(k - 2);
    if (P(k - 1, '=') && ID(k - 2) && !P(k - 3, '.')) return toks[k - 2].v;
    let p = -1;
    if (P(k - 1, ')')) p = match[k - 1];
    else if (P(k - 1, '=>')) {
      if (P(k - 2, ')')) p = match[k - 2]; else if (ID(k - 2)) p = k - 2;
      if (p >= 0) {
        if (P(p - 1, '=') && ID(p - 2)) return toks[p - 2].v;
        if (P(p - 1, ':') && ID(p - 2)) return toks[p - 2].v;
        return null;
      }
    }
    if (p >= 0 && ID(p - 1)) {
      const f = toks[p - 1].v;
      if (CONTROL.has(f)) return null;
      if (ID(p - 2) && toks[p - 2].v === 'function') return f;
      if (P(p - 2, '{') || P(p - 2, ',') || P(p - 2, '}') || P(p - 2, ';')) return f; // method shorthand
    }
    return null;
  };
  const keyName = k => (toks[k].t === 'id' ? toks[k].v : valueOf(src, toks[k]));
  // the key an array at k is the value of: lines: [ ... ]
  const keyFor = k => (P(k - 1, ':') && (ID(k - 2) || (toks[k - 2] && toks[k - 2].t === 'str')) && (P(k - 3, '{') || P(k - 3, ',')) ? keyName(k - 2) : null);
  // the comma-separated items directly inside the bracket opened at o
  const itemsOf = o => {
    const out = []; let cur = [];
    for (let k = o + 1; k < match[o]; k++) {
      const t = toks[k];
      if (t.t === 'p' && (t.v === '(' || t.v === '[' || t.v === '{')) { cur.push(k); k = match[k]; continue; }
      if (P(k, ',')) { out.push(cur); cur = []; continue; }
      cur.push(k);
    }
    if (cur.length) out.push(cur);
    return out;
  };
  return { match, nameFor, keyFor, chainBefore, itemsOf, keyName, P, ID };
}

// ---------------------------------------------------------------------------
// Extraction
// ---------------------------------------------------------------------------
function readCast() {
  const src = fs.readFileSync(path.join(JS, 'cast.js'), 'utf8');
  const out = {};
  const block = src.slice(src.indexOf('const CAST = {'));
  const re = /^ {2}([A-Za-z0-9_]+):\s*\{\s*name:\s*(['"])((?:\\.|(?!\2).)*)\2[^\n]*?color:\s*'([^']+)'/gm;
  let m;
  const end = block.indexOf('\n};');
  const body = block.slice(0, end);
  while ((m = re.exec(body))) out[m[1]] = { name: unescapeJs(m[3]), color: m[4] };
  return out;
}

function readCampaign() {
  const src = fs.readFileSync(path.join(JS, 'campaign.js'), 'utf8');
  const out = [];
  const re = /\{ mission: '([a-z0-9]+)', act: '([^']+)', actN: (\d), actName: '([^']+)', scene: '([a-z0-9]+)' \}/g;
  let m;
  while ((m = re.exec(src))) out.push({ mission: m[1], act: m[2], actN: +m[3], actName: m[4], scene: m[5] });
  return out;
}

// which file holds each mission's own code: the file that defines its script
function missionFiles(files) {
  // a Windows checkout can have CRLF line ends, which the pattern below won't match
  const src = fs.readFileSync(path.join(JS, 'missions.js'), 'utf8').replace(/\r\n/g, '\n');
  const map = {}, names = {}, scripts = {};
  const body = src.slice(src.indexOf('const MISSIONS = {'));
  const re = /^ {2}([a-z0-9]+): \{\n {4}id: '([a-z0-9]+)', name: '([^']+)'[\s\S]*?script: ([A-Za-z0-9_]+)/gm;
  let m;
  while ((m = re.exec(body))) {
    names[m[1]] = m[3]; scripts[m[1]] = m[4];
    for (const f of files) {
      if (!f.endsWith('.js')) continue;
      const s = fs.readFileSync(path.join(JS, f), 'utf8');
      if (new RegExp(`^(function ${m[4]}\\b|const ${m[4]} = )`, 'm').test(s)) { map[f] = m[1]; break; }
    }
  }
  return { byFile: map, names, scripts };
}

// music and sound: note patterns, nothing anyone reads
const SKIP_FILES = new Set(['tracks.js', 'audio.js']);
const SECTION_OF_FILE = {
  'cast.js': 'cast', 'weapons.js': 'gear', 'upgrades.js': 'gear', 'weaponart.js': 'gear', 'campaign.js': 'gear',
  'codex.js': 'codex', 'warmap.js': 'warmap', 'tracks.js': 'interface',
  'ui.js': 'interface', 'main.js': 'interface', 'hud.js': 'interface', 'virtual.js': 'interface', 'input.js': 'interface', 'index.html': 'interface',
};

function extract() {
  const files = fs.readdirSync(JS).filter(f => f.endsWith('.js')).sort();
  const cast = readCast(), campaign = readCampaign(), { byFile, names, scripts } = missionFiles(files);
  const sceneToMission = {};
  for (const e of campaign) sceneToMission[e.scene] = e.mission;
  const lines = [];
  const counts = {};

  for (const file of files) {
    if (SKIP_FILES.has(file)) continue;
    const src = fs.readFileSync(path.join(JS, file), 'utf8');
    const toks = lex(src, file);
    const C = contexts(src, toks, file);
    // walk the tokens keeping a stack of open brackets and their names
    const stack = [];
    const seen = {};
    for (let k = 0; k < toks.length; k++) {
      const t = toks[k];
      if (t.t === 'p' && (t.v === '(' || t.v === '[' || t.v === '{')) {
        stack.push({ k, v: t.v, name: t.v === '{' ? C.nameFor(k) : t.v === '[' ? C.keyFor(k) : null, callee: t.v === '(' ? C.chainBefore(k - 1) : null });
        continue;
      }
      if (t.t === 'p' && (t.v === ')' || t.v === ']' || t.v === '}')) { stack.pop(); continue; }
      if (t.t !== 'str' && t.t !== 'tpl') continue;
      const text = valueOf(src, t);
      seen[text] = (seen[text] || 0) + 1;
      const n = seen[text] - 1;
      const info = classify(src, toks, k, t, text, stack, C, cast);
      if (!info) continue;
      const pathNames = stack.map(f => f.name).filter(Boolean);
      // in a scene: which shot, and what kind of picture it is
      let shot, shotType;
      const si = stack.findIndex(f => f.name === 'shots' && f.v === '[');
      if (si >= 0 && stack[si + 1]) {
        const f = stack[si];
        f.items = f.items || C.itemsOf(f.k);
        shot = f.items.findIndex(it => it.includes(stack[si + 1].k)) + 1;
        const o = stack[si + 1].k;
        for (let j = o + 1; j < C.match[o]; j++) {
          if (toks[j].t === 'p' && (toks[j].v === '{' || toks[j].v === '[' || toks[j].v === '(')) { j = C.match[j]; continue; }
          if (toks[j].t === 'id' && toks[j].v === 'type' && toks[j + 2] && toks[j + 2].t === 'str') { shotType = valueOf(src, toks[j + 2]); break; }
        }
      }
      // where it goes in the editor
      let sec = SECTION_OF_FILE[file] || (byFile[file] ? 'm:' + byFile[file] : 'shared');
      let group = byFile[file] ? 'flight' : null;
      if (file === 'scenes.js') {
        const sc = pathNames[1];
        if (sc && sceneToMission[sc]) { sec = 'm:' + sceneToMission[sc]; group = 'briefing'; } else if (sc === 'epilogue') { sec = 'epilogue'; } else sec = 'interface';
      } else if (file === 'missions.js') {
        if (pathNames[0] === 'MISSIONS' && names[pathNames[1]]) { sec = 'm:' + pathNames[1]; group = 'card'; } else sec = 'interface';
      } else if (file === 'cast.js') {
        sec = pathNames[0] === 'CAST' ? 'cast' : 'callouts';
      }
      // the mission's script: its lines play in order of distance flown
      const timeline = byFile[file] && pathNames[0] === scripts[byFile[file]] ? 1 : undefined;
      lines.push({
        file, n, text, line: lineOf(src, t.s), sec, group, timeline,
        who: info.who, kind: info.kind, d: info.d, key: info.key,
        where: pathNames.join(' › '), shot, shotType, holes: t.t === 'tpl' && t.holes.length ? holesOf(src, t) : undefined,
      });
      counts[file] = (counts[file] || 0) + 1;
    }
  }
  // index.html: the words between the tags
  {
    const file = 'index.html', src = fs.readFileSync(path.join(ROOT, file), 'utf8');
    const seen = {};
    for (const seg of htmlTexts(src)) {
      seen[seg.text] = (seen[seg.text] || 0) + 1;
      lines.push({ file, n: seen[seg.text] - 1, text: seg.text, line: lineOf(src, seg.s), sec: 'interface', group: null, where: 'index.html' });
    }
  }
  return { cast, campaign, names, lines, counts };
}

// the text runs between tags in an HTML file, outside script and style
function htmlTexts(src) {
  const out = [];
  const re = /<(script|style)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->|<[^>]*>|([^<]+)/gi;
  let m;
  while ((m = re.exec(src))) {
    if (!m[2]) continue;
    const raw = m[2], text = raw.trim();
    if (!/[A-Za-z]/.test(text)) continue;
    const s = m.index + raw.indexOf(text);
    out.push({ text, s, e: s + text.length });
  }
  return out;
}

// is this literal words a player reads? if so, who says it and how
function classify(src, toks, k, t, text, stack, C, cast) {
  if (!/[A-Za-z]/.test(text.replace(/\$\{[^}]*\}/g, ''))) return null;
  // ids, keys and colours: 'viaduct', 'swWave2Done', 'stormwake.slot', '#f7d88a'
  if (/^[A-Z]{1,2}$/.test(text) || /^[a-z][\w.$-]*$/.test(text) || /^#[0-9a-fA-F]{3,8}$/.test(text)) return null;
  const top = stack[stack.length - 1];
  const prev = toks[k - 1], next = toks[k + 1];
  const pv = x => x && x.t === 'p' ? x.v : null;
  // an object key, not a value
  if (top && top.v === '{' && pv(next) === ':' && (pv(prev) === '{' || pv(prev) === ',')) return null;
  // compared against, or a switch case
  if (pv(prev) === '=' && (pv(toks[k - 2]) === '=' || pv(toks[k - 2]) === '!')) return null;
  if (pv(next) === '=' && pv(toks[k + 2]) === '=') return null;
  if (prev && prev.t === 'id' && (prev.v === 'case' || prev.v === 'in' || prev.v === 'typeof')) return null;
  if (pv(next) === 'in') return null;
  // the key it is the value of
  let key = null;
  if (top && top.v === '{' && pv(prev) === ':' && (toks[k - 2] && (toks[k - 2].t === 'id' || toks[k - 2].t === 'str')) && (pv(toks[k - 3]) === '{' || pv(toks[k - 3]) === ',')) key = C.keyName(k - 2);
  // assigned: el.textContent = '...', ctx.font = '...'
  let assigned = null;
  if (pv(prev) === '=' && toks[k - 2] && toks[k - 2].t === 'id' && pv(toks[k - 3]) === '.') assigned = toks[k - 2].v;
  if (assigned && /^(font|fillStyle|strokeStyle|className|cssText|display|background|color|cursor|globalCompositeOperation|textAlign|textBaseline|lineCap|lineJoin|id|src|href|type|value|width|height|filter|transform|opacity|imageSmoothingQuality)$/.test(assigned)) return null;
  if (assigned && /^(textContent|innerHTML|innerText|title|placeholder|alt)$/.test(assigned)) return { key: assigned };

  // dialogue: a say-like call or a [who, text] pair
  let who = null, kind = null, d = null;
  if (top && (top.v === '(' || top.v === '[')) {
    const items = C.itemsOf(top.k);
    const idx = items.findIndex(it => it.includes(k));
    const single = it => (it.length === 1 ? toks[it[0]] : null);
    for (let j = idx - 1; j >= 0; j--) {
      const s = single(items[j]);
      if (s && s.t === 'str' && cast[valueOf(src, s)]) { who = valueOf(src, s); break; }
      if (s && s.t === 'id' && s.v === 'null' && top.v === '[' && stack.some(f => f.name === 'lines')) { who = 'narrator'; break; }
    }
    // the speaker id itself, or a kind
    if (items[idx] && items[idx].length === 1 && (cast[text] || (KINDS.has(text) && idx > 1))) return null;
    if (who) {
      const callee = top.callee || '';
      const last = callee.split('.').pop();
      if (last === 'brief') kind = 'brief';
      else if (last === 'chat') kind = 'talk';
      for (let j = idx + 1; j < items.length; j++) { const s = single(items[j]); if (s && s.t === 'str' && KINDS.has(valueOf(src, s))) kind = valueOf(src, s); }
      if (!kind && /(^|\.)say$/.test(callee)) kind = 'chatter';
      const s0 = single(items[0]);
      if (s0 && s0.t === 'num' && idx >= 2) d = +s0.v;
      return { who, kind, d, key };
    }
  }
  // a { who: 'x', text: '...' } line, or { who: 'x', lines: [ ... ] }
  const whoOf = f => {
    for (let j = f.k + 1; j < C.match[f.k]; j++) {
      if (toks[j].t === 'p' && (toks[j].v === '{' || toks[j].v === '[' || toks[j].v === '(')) { j = C.match[j]; continue; }
      if (toks[j].t === 'id' && toks[j].v === 'who' && pv(toks[j + 1]) === ':' && toks[j + 2] && toks[j + 2].t === 'str') return valueOf(src, toks[j + 2]);
    }
    return null;
  };
  if (top && top.v === '{' && key && /^(text|line|say)$/.test(key)) {
    who = whoOf(top);
    if (who && cast[who]) return { who, kind: null, d: null, key };
  }
  if (top && top.v === '[' && top.name === 'lines' && stack.length > 1 && stack[stack.length - 2].v === '{') {
    who = whoOf(stack[stack.length - 2]);
    if (who && cast[who]) return { who, kind: null, d: null, key: 'lines' };
  }
  const callee = top && top.v === '(' ? top.callee || '' : '';
  if (/^(rgba?|hsla?)\([\d\s.,%]+\)$|^#[0-9a-fA-F]{3,8}$/.test(text)) return null;   // a colour
  if (top && top.v === '[' && top.name === 'art') return null;   // pixel art, row by row
  if (key && CODE_KEYS.has(key)) return null;
  if (callee && CODE_CALLS.test(callee) && !SHOW_CALLS.test(callee)) return null;
  if (key && TEXT_KEYS.has(key)) return { key };
  if (callee && SHOW_CALLS.test(callee)) return { key: callee.split('.').pop() };
  // anything else: keep it if it reads like words
  return readsLikeWords(text) ? { key } : null;
}

function readsLikeWords(text) {
  const plain = text.replace(/\$\{[^}]*\}/g, ' ').replace(/<[^>]*>/g, ' ').replace(/&[a-z]+;/g, ' ');
  if (/\d+(px|em|rem|%|ms|s)\b|rgba?\(|hsla?\(|#[0-9a-fA-F]{3,8}\b|var\(--|^\s*[.#][\w-]+|=>|function\b|\bconst\b|;\s*$/.test(text) && !/[.!?]\s*$/.test(plain.trim())) return false;
  const words = plain.match(/[A-Za-z][A-Za-z'’-]*/g) || [];
  if (!words.length) return false;
  // a single capitalised word or a sentence; not a lower-case id
  if (words.length === 1) return /^[A-Z]/.test(words[0]) && plain.trim().length > 1 && !/^[A-Z][a-z]+[A-Z]/.test(plain.trim()) && !/[_]/.test(plain);
  if (/^[a-z0-9_-]+( [a-z0-9_-]+)*$/.test(plain.trim()) && words.length <= 3) return false; // 'bold monospace', 'source-over'
  return true;
}

// ---------------------------------------------------------------------------
// Write tools/writing-data.js
// ---------------------------------------------------------------------------
function buildSections(x) {
  const secs = [];
  let act = null;
  x.campaign.forEach((e, i) => {
    if (e.act !== act) { act = e.act; secs.push({ id: 'act:' + e.actN, head: `${e.act} · ${e.actName}` }); }
    secs.push({ id: 'm:' + e.mission, title: `${i + 1}. ${x.names[e.mission] || e.mission}`, act: e.actN });
  });
  secs.push({ id: 'epilogue', title: 'Epilogue' });
  secs.push({ id: 'head:other', head: 'Everywhere else' });
  secs.push({ id: 'callouts', title: 'Radio callouts' });
  secs.push({ id: 'shared', title: 'Shared in-flight text' });
  secs.push({ id: 'cast', title: 'Characters' });
  secs.push({ id: 'gear', title: 'Gear and the Quartermaster' });
  secs.push({ id: 'codex', title: 'Enemy catalog' });
  secs.push({ id: 'warmap', title: 'War map' });
  secs.push({ id: 'interface', title: 'Menus and interface' });
  return secs;
}

// one piece of text a line, so a change to the game's words is a small diff;
// the file is only rewritten when something in it has changed
function writeData() {
  const x = extract();
  const body = stamp => '// Generated by tools/writing.js extract: every piece of player-facing text in\n' +
    '// the game, for tools/writing.html. Edit the text in the editor, not here.\n' +
    'window.WRITING = {\n' +
    `"generated": ${JSON.stringify(stamp)},\n` +
    `"cast": ${JSON.stringify(x.cast)},\n` +
    `"sections": ${JSON.stringify(buildSections(x))},\n` +
    '"lines": [\n' + x.lines.map(l => JSON.stringify(l)).join(',\n') + '\n]};\n';
  const old = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  const strip = s => s.replace(/^"generated": .*$/m, '');
  x.changed = strip(old) !== strip(body(''));
  if (x.changed) fs.writeFileSync(OUT, body(new Date().toISOString()));
  return x;
}

// ---------------------------------------------------------------------------
// Apply: write edits from the editor back into the code
// ---------------------------------------------------------------------------
function findEditsFile(arg) {
  if (arg) return path.resolve(arg);
  const dirs = [path.join(os.homedir(), 'Downloads'), __dirname];
  let best = null;
  for (const d of dirs) {
    if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d)) {
      if (!/^stormwake-writing-edits.*\.json$/.test(f)) continue;
      const p = path.join(d, f), t = fs.statSync(p).mtimeMs;
      if (!best || t > best.t) best = { p, t };
    }
  }
  if (!best) throw new Error('No edits file given, and no stormwake-writing-edits*.json in Downloads or tools/.');
  return best.p;
}

// every literal in a file, in order, with its text
function literals(file) {
  const full = file === 'index.html' ? path.join(ROOT, file) : path.join(JS, file);
  const src = fs.readFileSync(full, 'utf8');
  if (file === 'index.html') return { full, src, list: htmlTexts(src).map(s => ({ ...s, html: true })) };
  const toks = lex(src, file);
  return { full, src, list: toks.filter(t => t.t === 'str' || t.t === 'tpl').map(t => ({ tok: t, s: t.s, e: t.e, text: valueOf(src, t) })) };
}

function apply(editsPath, dry) {
  const raw = JSON.parse(fs.readFileSync(editsPath, 'utf8'));
  const edits = (raw.edits || raw).filter(e => e && e.file && typeof e.from === 'string' && typeof e.to === 'string' && e.from !== e.to);
  const report = { applied: [], already: [], failed: [] };
  // per file, later occurrences of the same text first, so earlier ones keep their number
  const byFile = {};
  for (const e of edits) (byFile[e.file] = byFile[e.file] || []).push(e);
  for (const [file, list] of Object.entries(byFile)) {
    if (!/^[\w.-]+\.(js|html)$/.test(file)) { list.forEach(e => report.failed.push({ e, why: 'unknown file' })); continue; }
    list.sort((a, b) => (a.from === b.from ? (b.n | 0) - (a.n | 0) : 0));
    let changed = false;
    const done = {}; // edits of each original text applied so far in this run
    for (const e of list) {
      let L;
      try { L = literals(file); } catch (err) { report.failed.push({ e, why: err.message }); continue; }
      const hits = L.list.filter(s => s.text === e.from);
      // the text was there cnt times when edited: fewer now means this edit
      // (or a change to the code) already took one of them
      const expect = (e.cnt || hits.length) - (dry ? 0 : done[e.from] || 0);
      const hit = hits.length === expect ? hits[e.n | 0] : null;
      if (!hit) {
        if (hits.length && hits.length !== expect && !L.list.some(s => s.text === e.to)) {
          report.failed.push({ e, why: `the text appears ${hits.length} times now, not ${expect}, so the one you edited can't be told apart` });
          continue;
        }
        if (L.list.some(s => s.text === e.to)) report.already.push({ e });
        else report.failed.push({ e, why: hits.length ? `the text appears ${hits.length} times and the one you edited can't be told apart` : 'the original text is no longer in the code (it was changed since you exported)' });
        continue;
      }
      let rep;
      if (hit.html) {
        if (/[<>]/.test(e.to)) { report.failed.push({ e, why: 'HTML text cannot contain < or >' }); continue; }
        rep = e.to;
      } else if (hit.tok.t === 'tpl') {
        rep = quoteTpl(e.to, holesOf(L.src, hit.tok));
        if (rep === null) { report.failed.push({ e, why: 'a ${...} part was changed or removed; those must stay exactly as they were' }); continue; }
      } else rep = quoteJs(e.to, hit.tok.q);
      const out = L.src.slice(0, hit.s) + rep + L.src.slice(hit.e);
      if (!dry) {
        if (file.endsWith('.js')) {
          try { lex(out, file); } catch (err) { report.failed.push({ e, why: 'the result would not parse: ' + err.message }); continue; }
        }
        fs.writeFileSync(L.full, out);
        changed = true;
      }
      done[e.from] = (done[e.from] || 0) + 1;
      report.applied.push({ e, line: lineOf(L.src, hit.s) });
    }
    if (changed && file.endsWith('.js')) {
      // the whole file must still parse as JavaScript
      try { new Function(fs.readFileSync(path.join(JS, file), 'utf8')); } catch (err) {
        report.failed.push({ e: { file, from: '(whole file)', to: '' }, why: 'the file no longer parses: ' + err.message });
      }
    }
  }
  return report;
}

// ---------------------------------------------------------------------------
function main() {
const [cmd, arg] = process.argv.slice(2);
try {
  if (cmd === 'extract' || !cmd) {
    const x = writeData();
    const bySec = {};
    for (const l of x.lines) bySec[l.sec] = (bySec[l.sec] || 0) + 1;
    console.log(x.changed ? `${x.lines.length} pieces of text written to ${path.relative(ROOT, OUT)}` : `${x.lines.length} pieces of text; ${path.relative(ROOT, OUT)} is already up to date`);
  } else if (cmd === 'apply' || cmd === 'check') {
    const file = findEditsFile(arg);
    const dry = cmd === 'check';
    console.log(`${dry ? 'Checking' : 'Applying'} ${file}`);
    const r = apply(file, dry);
    const show = s => (s.length > 70 ? s.slice(0, 67) + '...' : s);
    for (const a of r.applied) console.log(`  ${dry ? 'would change' : 'changed'}  ${a.e.file}:${a.line}  "${show(a.e.to)}"`);
    for (const a of r.already) console.log(`  already in    ${a.e.file}  "${show(a.e.to)}"`);
    for (const a of r.failed) console.log(`  NOT APPLIED   ${a.e.file}  "${show(a.e.from)}"\n                ${a.why}`);
    console.log(`${r.applied.length} ${dry ? 'would be applied' : 'applied'}, ${r.already.length} already in, ${r.failed.length} not applied.`);
    if (!dry && r.applied.length) { writeData(); console.log('Editor data refreshed.'); }
    process.exitCode = r.failed.length ? 1 : 0;
  } else {
    console.log('Usage: node tools/writing.js extract | apply [edits.json] | check [edits.json]');
  }
} catch (err) {
  console.error(err.message);
  process.exitCode = 2;
}
}

if (require.main === module) main();
else module.exports = { lex, valueOf, quoteJs, quoteTpl, extract, apply, htmlTexts };
