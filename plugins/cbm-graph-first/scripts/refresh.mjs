// 색인 최신화. 색인된 저장소의 HEAD + 고친 파일 목록이 지난 색인 때와 다르면 뒤에서 바뀐 부분만 다시 색인한다.
//   SessionStart                         → 프로젝트 목록을 새로 받고 모든 저장소 확인
//   PostToolUse Bash · PowerShell        → git pull · merge · checkout … 뒤 확인
//   PostToolUse Edit · Write …           → 원래 사본(.claude/ 밖) 파일을 고친 뒤 그 저장소 확인
//   PostToolUse index_repository 등      → 프로젝트 목록만 새로 받음
// 훅은 바로 끝나고, 실제 일은 떼어 낸 프로세스(--worker)가 한다. 작업 공간(.claude/worktrees)은 따로 색인하지 않는다.
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STATE, cbm, log, norm, projectOf, projects, refreshProjects } from './common.mjs';
import { afterIndex, beforeIndex } from './utf8-guard.mjs';

const LOCK_STALE_MS = 20 * 60 * 1000;
const GIT_CHANGE = /\bgit\s+(?:pull|merge|checkout|switch|reset|rebase|cherry-pick|revert|stash\s+(?:pop|apply))\b/i;
const slug = (root) => norm(root).replace(/[^a-z0-9]+/g, '-');
const stampFile = (root) => join(STATE, `${slug(root)}.stamp`);
const lockFile = (root) => join(STATE, `${slug(root)}.lock`);

// 거르는 규칙이 바뀌면 GUARD 를 올려 한 번은 다시 색인하게 한다.
const GUARD = 'utf8-1';

function signature(root) {
  const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true });
  const head = git('rev-parse', 'HEAD').trim();
  const dirty = git('status', '--porcelain', '--untracked-files=no');
  return `${head}:${createHash('sha1').update(dirty).digest('hex').slice(0, 12)}:${GUARD}`;
}

function takeLock(root) {
  const f = lockFile(root);
  if (existsSync(f) && Date.now() - statSync(f).mtimeMs < LOCK_STALE_MS) return false;
  writeFileSync(f, String(process.pid));
  return true;
}

// 같은 저장소를 CBM 감시(watcher)나 다른 세션이 동시에 색인하면 실패한다. 잠시 기다렸다 다시.
async function indexWithRetry(root) {
  for (let attempt = 1; ; attempt += 1) {
    try { return cbm(['index_repository', '--repo-path', root], 15 * 60 * 1000); } catch (e) {
      if (attempt >= 3) throw e;
      log(`index retry ${attempt} ${root}: ${e.message}`);
      await new Promise((r) => { setTimeout(r, 60_000 * attempt); });
    }
  }
}

async function reindex(root, name) {
  let sig;
  try { sig = signature(root); } catch { return; } // git 저장소가 아니거나 폴더가 없음
  const stamp = existsSync(stampFile(root)) ? readFileSync(stampFile(root), 'utf8').trim() : '';
  if (sig === stamp || !takeLock(root)) return;
  try {
    guarded(() => beforeIndex(root, slug(root)));
    for (let i = 0; i < 3; i += 1) {
      const t0 = Date.now();
      await indexWithRetry(root);
      log(`indexed ${root} ${sig} ${Date.now() - t0}ms`);
      if (await guarded(() => afterIndex(root, slug(root), name))) continue; // 깨진 글이 든 파일을 빼고 한 번 더
      writeFileSync(stampFile(root), sig);
      const now = signature(root);
      if (now === sig) break;
      sig = now; // 도는 동안 또 바뀜
    }
  } catch (e) {
    log(`index failed ${root}: ${e.message}`);
  } finally {
    try { unlinkSync(lockFile(root)); } catch {}
  }
}

// UTF-8 거르기에서 오류가 나도 색인은 그대로 한다.
async function guarded(fn) {
  try { return await fn(); } catch (e) { log(`utf8-guard: ${e.message}`); return false; }
}

async function worker(mode, roots) {
  const list = mode === 'list' || mode === 'all' ? refreshProjects() : projects();
  if (mode === 'list') return;
  for (const p of list) if (mode === 'all' || roots.includes(norm(p.root))) await reindex(p.root, p.name);
}

function spawnWorker(mode, roots = []) {
  if (process.env.CBM_REFRESH_DRY === '1') return process.stdout.write(`WORKER ${mode} ${roots.join(' ')}`);
  return spawn(process.execPath, [fileURLToPath(import.meta.url), '--worker', mode, ...roots], {
    detached: true, stdio: 'ignore', windowsHide: true,
  }).unref();
}

function onHook(input) {
  if (input.hook_event_name === 'SessionStart') return spawnWorker('all');
  const ti = input.tool_input ?? {};
  const tool = input.tool_name ?? '';
  if (tool.startsWith('mcp__codebase-memory__')) return spawnWorker('list');
  if (tool === 'Bash' || tool === 'PowerShell') {
    if (GIT_CHANGE.test(String(ti.command ?? ''))) spawnWorker('all');
    return undefined;
  }
  const file = ti.file_path ?? ti.notebook_path;
  const hit = file && projectOf(projects(), file);
  if (hit && !norm(file).startsWith(`${norm(hit.root)}/.claude/`)) spawnWorker('some', [norm(hit.root)]);
  return undefined;
}

if (process.argv[2] === '--worker') {
  await worker(process.argv[3], process.argv.slice(4)).catch((e) => log(`worker: ${e.message}`));
} else {
  let buf = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (c) => { buf += c; });
  process.stdin.on('end', () => {
    try { onHook(buf ? JSON.parse(buf) : { hook_event_name: 'SessionStart' }); } catch (e) { log(`refresh: ${e.message}`); }
    process.exit(0);
  });
}
