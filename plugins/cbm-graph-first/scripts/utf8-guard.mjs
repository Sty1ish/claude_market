// UTF-8 이 아닌 글이 그래프에 들어가지 않게 거른다. codebase-memory-mcp 0.12.1 은 깨진 바이트가 하나라도 있으면
// Lens 의 은하 · 구조 그림(/api/layout)이 HTTP 500 {"error":"JSON parse failed"} 가 된다(upstream #2907 · #2913).
//   색인 전: git 이 추적하는 글 파일 중 UTF-8 이 아닌 것
//   색인 후: 그래프 DB 에 깨진 바이트가 든 노드의 파일(올바른 UTF-8 파일을 CBM 해석기가 깨뜨리는 경우, 예: 한글 drawio)
// 둘 다 저장소 루트 .cbmignore 의 자동 구역에 적고, .cbmignore 는 .git/info/exclude 로 커밋에서 뺀다.
// 저장소가 .cbmignore 를 이미 추적하면 건드리지 않는다. CBM 버전이 바뀌면 「색인 후」 목록은 비우고 다시 검사한다.
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { extname, isAbsolute, join } from 'node:path';
import { STATE, log } from './common.mjs';

const BEGIN = '# >>> cbm-graph-first: UTF-8 아님 · 자동 관리(손대지 마세요) >>>';
const END = '# <<< cbm-graph-first <<<';
const BINARY = new Set(('.png .jpg .jpeg .gif .ico .webp .avif .bmp .tif .tiff .psd .ai .svg .woff .woff2 .ttf .otf .eot '
  + '.pdf .zip .gz .tgz .7z .rar .xlsx .xls .docx .doc .pptx .ppt .hwp .mp4 .mov .webm .mp3 .wav .m4a .exe .dll .so .dylib '
  + '.jar .class .bin .db .sqlite .lockb .p8 .p12 .der .pem .keystore .wasm').split(' '));
const strict = new TextDecoder('utf-8', { fatal: true });
const isUtf8 = (buf) => { try { strict.decode(buf); return true; } catch { return false; } };
const git = (root, ...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true, maxBuffer: 256 * 1024 * 1024 });

function nonUtf8Tracked(root) {
  const out = [];
  for (const rel of git(root, '-c', 'core.quotepath=off', 'ls-files', '-z').split('\0')) {
    if (!rel || BINARY.has(extname(rel).toLowerCase())) continue;
    let buf;
    try { buf = readFileSync(join(root, rel)); } catch { continue; }
    if (buf.subarray(0, 8000).includes(0)) continue; // NUL 이 있으면 이진 파일
    if (!isUtf8(buf)) out.push(rel);
  }
  return out;
}

async function brokenInGraph(projectName) {
  const db = join(homedir(), '.cache', 'codebase-memory-mcp', `${projectName}.db`);
  if (!existsSync(db)) return [];
  let DatabaseSync;
  try { ({ DatabaseSync } = await import('node:sqlite')); } catch { return []; } // Node 22.5 미만이면 이 검사만 건너뜀
  const conn = new DatabaseSync(db, { readOnly: true });
  const files = new Set();
  try {
    const rows = conn.prepare(`select cast(name as blob) n, cast(qualified_name as blob) q, cast(properties as blob) p, file_path f
      from nodes where project = ?`).iterate(projectName);
    for (const r of rows) {
      if (r.f && !(isUtf8(r.n ?? new Uint8Array()) && isUtf8(r.q ?? new Uint8Array()) && isUtf8(r.p ?? new Uint8Array()))) files.add(r.f);
    }
  } finally { conn.close(); }
  return [...files];
}

const cbmVersion = () => {
  try {
    return execFileSync(process.platform === 'win32' ? 'cmd.exe' : 'codebase-memory-mcp',
      process.platform === 'win32' ? ['/d', '/c', 'codebase-memory-mcp', '--version'] : ['--version'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true }).trim();
  } catch { return ''; }
};

function writeIgnore(root, files) {
  const ignore = join(root, '.cbmignore');
  if (git(root, 'ls-files', '--', '.cbmignore').trim()) { log(`skip: ${root}/.cbmignore 가 저장소에 커밋돼 있어 건드리지 않음`); return false; }
  const old = existsSync(ignore) ? readFileSync(ignore, 'utf8') : '';
  const kept = [];
  let inside = false;
  for (const line of old.split(/\r?\n/)) {
    if (line === BEGIN) inside = true;
    else if (line === END) inside = false;
    else if (!inside) kept.push(line);
  }
  const escape = (f) => f.replace(/[[\]*?\\]/g, '\\$&').replace(/^([#!])/, '\\$1');
  const block = files.size ? [BEGIN, ...[...files].sort().map(escape), END] : [];
  const next = [kept.join('\n').trim(), block.join('\n')].filter(Boolean).join('\n\n');
  if (next.trim() === old.trim()) return false;
  writeFileSync(ignore, next ? `${next}\n` : '');
  let exclude = git(root, 'rev-parse', '--git-path', 'info/exclude').trim();
  if (!isAbsolute(exclude)) exclude = join(root, exclude);
  const ex = existsSync(exclude) ? readFileSync(exclude, 'utf8') : '';
  if (!/^\/?\.cbmignore$/m.test(ex)) appendFileSync(exclude, `${ex && !ex.endsWith('\n') ? '\n' : ''}.cbmignore\n`);
  return true;
}

const stateFile = (slug) => join(STATE, `${slug}.utf8.json`);
function readState(slug, version) {
  try {
    const s = JSON.parse(readFileSync(stateFile(slug), 'utf8'));
    return s.version === version ? s : { version, graph: [] };
  } catch { return { version, graph: [] }; }
}

// 색인 전에 부른다. .cbmignore 를 바꿨으면 true.
export function beforeIndex(root, slug) {
  const version = cbmVersion();
  const st = readState(slug, version);
  const files = new Set([...nonUtf8Tracked(root), ...st.graph.filter((f) => existsSync(join(root, f)))]);
  writeFileSync(stateFile(slug), JSON.stringify({ ...st, version }, null, 1));
  return writeIgnore(root, files);
}

// 색인 뒤에 부른다. 새로 뺄 파일이 생겼으면 true(→ 한 번 더 색인).
export async function afterIndex(root, slug, projectName) {
  const version = cbmVersion();
  const st = readState(slug, version);
  const broken = (await brokenInGraph(projectName)).filter((f) => !st.graph.includes(f));
  if (!broken.length) return false;
  st.graph.push(...broken);
  writeFileSync(stateFile(slug), JSON.stringify(st, null, 1));
  log(`그래프에 깨진 글: ${broken.join(', ')} → .cbmignore 에 넣고 다시 색인`);
  beforeIndex(root, slug);
  return true;
}
