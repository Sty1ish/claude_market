// PreToolUse(Grep · Bash · PowerShell): codebase-memory 로 색인된 저장소에서 코드 내용 검색을 하려는데
// 이번 질문(마지막 사람 메시지) 뒤에 그래프 조회가 한 번도 없으면 막고, 그래프 도구를 먼저 쓰라고 알린다.
// 그래프를 한 번 조회했거나 그래프 도구가 오류였으면 통과. 훅 자체 오류 · CBM_GATE_OFF=1 도 통과.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { log, norm, projects, projectsOf } from './common.mjs';

const PREFIX = 'mcp__codebase-memory__';
const GRAPH_TOOLS = new Set([
  'search_graph', 'trace_path', 'query_graph', 'get_code_snippet', 'get_architecture',
  'get_file_outline', 'search_code', 'detect_changes',
]);
const SEARCH_TOOL = String.raw`(?:rg|grep|egrep|git\s+grep|Select-String|sls|findstr)\b`;
const SEARCH_CMD = new RegExp(String.raw`(?:^|[;&(\n]|&&|\|\|)\s*${SEARCH_TOOL}`, 'i');
const PIPE_FILTER = new RegExp(String.raw`\|\s*${SEARCH_TOOL}[^|;&\n]*`, 'gi');

// 명령이 색인 저장소를 검색하나: 파이프 뒤 걸러내기(… | grep x)는 빼고 본다.
function shellTarget(command, cwd, list) {
  if (!SEARCH_CMD.test(command.replace(PIPE_FILTER, ''))) return null;
  const text = command.replace(/\\+/g, '/').toLowerCase();
  const named = [...list].sort((a, b) => b.root.length - a.root.length).find((p) => {
    const k = norm(p.root);
    return text.includes(k) || text.includes(k.replace(/^([a-z]):/, '/$1'));
  });
  return named ? named.root : cwd;
}

function transcriptFor(input) {
  const main = input.transcript_path;
  if (input.agent_id && main) {
    const sub = join(dirname(main), input.session_id, 'subagents', `agent-${input.agent_id}.jsonl`);
    if (existsSync(sub)) return { file: sub, isSub: true };
  }
  return { file: main, isSub: false };
}

function isHumanTurnStart(rec) {
  if (rec.type !== 'user') return false;
  if (rec.origin?.kind === 'human') return true;
  return typeof rec.message?.content === 'string' && !rec.isMeta && rec.origin?.kind !== 'task-notification';
}

// 이번 질문 뒤 그래프 조회가 있었나. 'used' · 'failed'(조회했는데 오류) · 'none'
function graphStatus({ file, isSub }) {
  if (!file || !existsSync(file)) return 'used';
  const lines = readFileSync(file, 'utf8').split('\n');
  const errored = new Set();
  let status = 'none';
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    if (!lines[i]) continue;
    let rec;
    try { rec = JSON.parse(lines[i]); } catch { continue; }
    const content = rec.message?.content;
    if (Array.isArray(content)) {
      for (const b of content) {
        if (b.type === 'tool_result' && b.is_error) errored.add(b.tool_use_id);
        if (b.type === 'tool_use' && b.name?.startsWith(PREFIX) && GRAPH_TOOLS.has(b.name.slice(PREFIX.length))) {
          if (!errored.has(b.id)) return 'used';
          status = 'failed';
        }
      }
    }
    if (!isSub && isHumanTurnStart(rec)) break;
  }
  return status;
}

function deny(found, inWorktree) {
  const [inner, ...outer] = found;
  const reason = [
    `[그래프 먼저] ${inner.root} 는 codebase-memory 로 색인돼 있습니다. 이번 질문에서 아직 그래프를 조회하지 않아 내용 검색을 막았습니다.`,
    `먼저 ${PREFIX}search_graph(심볼 · 이름 찾기), trace_path(누가 부르나 · 어디로 가나), get_code_snippet(원문), query_graph(여러 단계), get_architecture(전체 구조) 중 맞는 것을 project="${inner.name}" 로 부르세요.`,
    ...(outer.length ? [`다른 패키지에서 들어오는 호출까지 보려면 바깥 프로젝트 ${outer.map((p) => `project="${p.name}"`).join(' · ')} 를 쓰세요.`] : []),
    '그래프를 한 번 조회한 뒤에는 문자열 · 정규식 같은 글자 그대로의 검색에 Grep 을 써도 됩니다.',
    '도구가 안 보이면 ToolSearch 로 "codebase-memory" 를 먼저 불러오세요.',
    ...(inWorktree ? ['지금은 작업 공간입니다. 그래프는 원래 사본(main) 기준이라, 이 가지에서 바꾼 파일(git diff --name-only main...HEAD)은 그래프 대신 직접 읽으세요.'] : []),
  ].join('\n');
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason },
  }));
}

function main(raw) {
  if (process.env.CBM_GATE_OFF === '1') return;
  const input = JSON.parse(raw);
  const ti = input.tool_input ?? {};
  const list = projects();
  let path = null;
  if (input.tool_name === 'Grep') path = ti.path ? resolve(input.cwd ?? '.', ti.path) : input.cwd;
  else if (input.tool_name === 'Bash' || input.tool_name === 'PowerShell') path = shellTarget(String(ti.command ?? ''), input.cwd, list);
  const found = projectsOf(list, path);
  if (!found.length) return;
  if (graphStatus(transcriptFor(input)) !== 'none') return;
  deny(found, /\/\.claude\/worktrees\//.test(norm(path)));
}

let buf = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => { buf += c; });
process.stdin.on('end', () => {
  try { main(buf); } catch (e) { log(`graph-first: ${e.message}`); }
  process.exit(0);
});
