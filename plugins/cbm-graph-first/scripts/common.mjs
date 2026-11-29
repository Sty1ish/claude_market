// 두 훅이 같이 쓰는 것: 상태 폴더, codebase-memory 프로젝트 목록 저장본, 경로 비교.
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

export const STATE = process.env.CLAUDE_PLUGIN_DATA || join(homedir(), '.cache', 'cbm-graph-first');
mkdirSync(STATE, { recursive: true });

const PROJECTS = join(STATE, 'projects.json');
const WIN = process.platform === 'win32';

export const norm = (p) => resolve(p).replace(/\\/g, '/').toLowerCase();

export function log(msg) {
  try { appendFileSync(join(STATE, 'hook.log'), `${new Date().toISOString()} ${msg}\n`); } catch {}
}

// npm 전역 설치는 Windows 에서 .cmd 껍데기라 cmd 를 거쳐 부른다.
export function cbm(args, timeout = 30_000) {
  const argv = ['cli', '--quiet', ...args];
  const [cmd, full] = WIN ? ['cmd.exe', ['/d', '/c', 'codebase-memory-mcp', ...argv]] : ['codebase-memory-mcp', argv];
  try {
    return execFileSync(cmd, full, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, timeout, maxBuffer: 64 * 1024 * 1024 });
  } catch (e) {
    const tail = `${e.stderr ?? ''}`.trim().split('\n').filter((l) => !/allocator/.test(l)).slice(-2).join(' | ');
    throw new Error(`${args[0]} exit ${e.status ?? e.signal}${tail ? `: ${tail}` : ''}`);
  }
}

// `list_projects` 출력(  <name> <root_path> <branch>)을 읽어 저장본에 쓴다. 약 2초.
export function refreshProjects() {
  const projects = [];
  for (const line of cbm(['list_projects']).split('\n')) {
    const m = line.match(/^\s{2}(\S+)\s+(\S.*?)(?:\s+(\S+))?\s*$/);
    if (!m || !/[\\/]/.test(m[2])) continue;
    projects.push({ name: m[1], root: m[2] });
  }
  writeFileSync(PROJECTS, JSON.stringify({ at: Date.now(), projects }, null, 1));
  return projects;
}

export function projects() {
  if (existsSync(PROJECTS)) return JSON.parse(readFileSync(PROJECTS, 'utf8')).projects;
  return refreshProjects();
}

// 경로를 품은 색인 프로젝트들, 가장 안쪽(깊은 것)부터.
export function projectsOf(list, path) {
  if (!path) return [];
  const p = norm(path);
  return list
    .filter((r) => { const k = norm(r.root); return p === k || p.startsWith(`${k}/`); })
    .sort((a, b) => norm(b.root).length - norm(a.root).length);
}

export const projectOf = (list, path) => projectsOf(list, path)[0] ?? null;
