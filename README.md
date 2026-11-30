# claude_market

Claude Code에서 쓰는 플러그인 모음입니다.
어느 PC에서든 명령 몇 줄이면 같은 환경을 다시 만들 수 있습니다.

## 들어 있는 것

| 플러그인 | 종류 | 하는 일 | 왜 설치하나 |
|---|---|---|---|
| **anti-slop** | **훅** (파일 수정 후 검사) + 스킬 1 | Claude가 JS/TS 파일을 고칠 때마다 자동으로 검사합니다 | AI가 대충 짠 코드(불필요한 형변환, 읽기 힘든 줄 붙임 등)를 그 자리에서 잡아 바로 다시 고치게 합니다. 사람이 리뷰하며 일일이 지적할 필요가 줄어듭니다 |
| **superpowers** | **스킬** 15 + 훅 (세션 시작 때 사용법 프롬프트 주입) | 일하는 순서를 가르치는 스킬 모음입니다 (기획 → 계획 → 테스트 먼저 → 디버깅 → 리뷰) | Claude가 바로 코드부터 쓰지 않고, 먼저 묻고 계획한 뒤 검증까지 하게 만듭니다 |
| **decision-log** | **훅** (세션 시작 때 규칙 주입) + 스킬 1 | 작업을 시키면 목적(왜)을 먼저 묻고, 정한 값·기준·버린 안을 옵시디언 볼트 `결정/`에 노트로 남겨 커밋·push합니다 | 한 일은 기억나도 왜·얼마로 했는지는 잊습니다. 나중에 볼트에서 그 판단을 다시 찾게 합니다 |
| **astryx** (선택) | **스킬** 1 + CLI (`astryx` 명령, npm 전역 설치) | Meta의 오픈소스 디자인 시스템(컴포넌트 150개 이상 · 테마 · 화면 템플릿)을 `astryx` 명령으로 찾아 쓰게 합니다 | UI를 만들 때 Claude가 맨 `<div>`와 직접 박은 색·간격 대신 이미 만들어진 템플릿·컴포넌트·토큰으로 짓습니다. 문서는 CLI가 답하므로 버전이 바뀌어도 낡지 않습니다 |
| **ui-ux-pro-max** (선택) | **스킬** 7 (+ 내 PC 안 검색 스크립트, Python 3) | 스타일 80 · 색 조합 194 · 글꼴 짝 74 · UX 규칙 141 · 차트 25 · 스택 23개(React · Next.js · Tailwind · shadcn 등) 자료를 찾아 화면의 방향(스타일 · 색 · 글꼴 · 간격)을 정하고, 접근성 · 터치 · 반응형 같은 사용성 규칙으로 검토하게 합니다. 디자인 시스템 · 브랜드 · 배너 · 슬라이드 스킬도 같이 들어 있습니다 | astryx는 「어떤 부품으로 지을지」만 답하고 「어떤 모양 · 색 · 사용성이 맞는지」는 답하지 않아서 그 빈자리를 채웁니다 |
| **diagram-design** (선택) | **스킬** 1 + 명령 6 | 구조도·흐름도·간트 같은 그림을 그려 줍니다 | 문서나 보고에 쓸 그림이 필요할 때 씁니다 |
| **agent-desktop** (선택) | **MCP 서버** (플러그인 아님) | 데스크톱 앱 화면 요소(버튼·입력칸 등)를 읽고 클릭·입력합니다 | 브라우저 밖의 데스크톱 프로그램까지 Claude가 직접 조작하게 할 때 씁니다 |
| **codebase-memory-mcp** (선택) | **MCP 서버** (플러그인 아님) | 코드를 읽어 함수·호출 관계를 그래프로 만들어 두고, Claude가 그래프에 물어보게 합니다 | 큰 코드베이스에서 "누가 이 함수를 부르나", "바꾸면 어디가 깨지나"를 grep 반복 없이 찾아 토큰을 아낍니다. 작은 프로젝트에서는 이득이 거의 없습니다 |
| **cbm-graph-first** (codebase-memory-mcp 와 같이) | **훅** (검색 전 막기 + 색인 최신화) | 색인한 저장소에서 그래프를 한 번도 안 물어보고 Grep · rg 로 코드를 뒤지면 막고, 그래프 도구를 먼저 쓰라고 알립니다. main 을 받거나 파일을 고치면 색인을 뒤에서 다시 맞춥니다 | MCP 서버만 깔아 두면 Claude가 습관대로 grep 만 씁니다(2026-11 지난 대화 311개에서 그래프 호출 0건). 막아야 실제로 씁니다 |

종류 읽는 법:

- **훅**: 정해진 순간(세션 시작, 파일 수정 직후, 답변 끝 등)에 Claude Code가 자동으로 실행합니다. 부르지 않아도 돕니다. "프롬프트 주입"은 훅이 규칙 글을 대화 앞에 자동으로 붙여 Claude가 처음부터 그 규칙을 따르게 한다는 뜻입니다.
- **스킬**: Claude가 상황을 보고 스스로 꺼내 읽는 지침입니다. `/이름`으로 직접 부를 수도 있습니다.
- **명령**: `/이름`으로 직접 불러야만 실행됩니다.
- **에이전트**: 스킬이 일을 나눠 맡기는 보조 Claude입니다. 직접 부를 일은 거의 없습니다.
- **MCP 서버**: Claude가 쓸 수 있는 도구를 늘려 주는 별도 프로그램입니다. `/plugin`이 아니라 터미널에서 `claude mcp add`로 등록합니다.

## 설치 방법

### 준비물

- Claude Code
- Node.js (anti-slop이 검사 도구를 돌릴 때, agent-desktop · astryx CLI를 설치할 때 씁니다. astryx CLI는 22.13 이상)

### Claude Code 채팅창에 한 줄씩 입력

anti-slop만 이 저장소에서 받고, 나머지는 각 플러그인을 만든 사람의 마켓플레이스에서 바로 받습니다. 그래야 업데이트가 이 저장소를 거치지 않고 원작자에게서 바로 옵니다.

```
# anti-slop (이 저장소)
/plugin marketplace add Sty1ish/claude_market
/plugin install anti-slop@claude-market

# decision-log (이 저장소) — 아래 「옵시디언 볼트」 세팅을 먼저
/plugin install decision-log@claude-market

# cbm-graph-first (이 저장소) — 아래 「codebase-memory-mcp」를 먼저 설치하고 저장소를 색인한 뒤
/plugin install cbm-graph-first@claude-market

# superpowers (Anthropic 공식 마켓플레이스)
/plugin install superpowers@claude-plugins-official

# astryx (선택) — 저장소가 커서 아래 「astryx」 설명대로 터미널에서 받는 편이 안전합니다
/plugin marketplace add meta/astryx
/plugin install astryx@astryx

# ui-ux-pro-max (선택)
/plugin marketplace add nextlevelbuilder/ui-ux-pro-max-skill
/plugin install ui-ux-pro-max@ui-ux-pro-max-skill

# diagram-design (선택)
/plugin marketplace add cathrynlavery/diagram-design
/plugin install diagram-design@diagram-design
```

설치가 끝나면 Claude Code를 껐다 켭니다.

`superpowers@claude-plugins-official`이 없다고 나오면 공식 마켓플레이스를 먼저 추가합니다: `/plugin marketplace add anthropics/claude-plugins-official`

### 터미널에서 하고 싶다면

```
claude plugin marketplace add Sty1ish/claude_market
claude plugin install anti-slop@claude-market
claude plugin install superpowers@claude-plugins-official
claude plugin marketplace add cathrynlavery/diagram-design
claude plugin install diagram-design@diagram-design
claude plugin marketplace add nextlevelbuilder/ui-ux-pro-max-skill
claude plugin install ui-ux-pro-max@ui-ux-pro-max-skill
```

#### astryx (선택, 플러그인 + CLI)

플러그인은 "UI를 만들 땐 `astryx` 명령을 써라"라는 스킬 하나뿐이고, 실제 컴포넌트 문서·템플릿은 `astryx` 명령이 답합니다. 그래서 둘 다 설치합니다.

astryx 저장소는 파일이 1만 개가 넘어 기본 제한 시간(2분) 안에 받지 못하고 `Git clone timed out`으로 실패할 수 있습니다. 제한 시간을 5분으로 늘려 터미널에서 받습니다.

```
# Windows PowerShell
$env:CLAUDE_CODE_PLUGIN_GIT_TIMEOUT_MS = '300000'
# macOS / Linux
export CLAUDE_CODE_PLUGIN_GIT_TIMEOUT_MS=300000

claude plugin marketplace add meta/astryx
claude plugin install astryx@astryx
```

그다음 CLI를 설치하고, CLI가 따로 만드는 스킬을 끕니다. 끄지 않으면 CLI가 첫 실행 때 `~/.claude/skills/astryx`에 같은 스킬을 하나 더 링크해 두 벌이 됩니다.

```
npm install -g @astryxdesign/cli
astryx init --user --remove-agents
```

`astryx search button`에서 결과가 나오면 끝입니다. 그다음 Claude Code를 껐다 켭니다.

#### agent-desktop (선택, MCP 서버)

플러그인이 아니라서 `/plugin`으로는 설치할 수 없고, 터미널에서만 설치합니다. 먼저 프로그램을 설치합니다.

```
npm install -g agent-desktop
agent-desktop status
```

그다음 Claude Code에 MCP 서버로 등록합니다. `-s user`를 붙이면 모든 프로젝트에서 쓸 수 있습니다.

```
# Windows (PowerShell 또는 cmd에서 실행. Git Bash에서는 /c가 경로로 바뀌어 연결에 실패합니다)
claude mcp add -s user agent-desktop -- cmd /c agent-desktop mcp

# macOS / Linux
claude mcp add -s user agent-desktop -- agent-desktop mcp
```

`claude mcp get agent-desktop`을 실행해 `Connected`가 나오면 끝입니다. 그다음 Claude Code를 껐다 켭니다.

#### codebase-memory-mcp (선택, MCP 서버)

이것도 플러그인이 아니라 터미널에서 설치합니다. **저장소 폴더 밖에서** 실행하세요. 공식 설치 스크립트(`install`)는 에이전트마다 훅·스킬·지침 파일까지 써 넣고, 일부는 실행한 폴더에 생겨 저장소에 커밋될 수 있습니다. 아래 방법은 MCP 서버만 내 계정에 등록하므로 같은 저장소를 쓰는 다른 사람에게 영향이 없습니다.

```
npm install -g codebase-memory-mcp
```

```
# Windows (PowerShell 또는 cmd에서 실행)
claude mcp add -s user codebase-memory -- cmd /c codebase-memory-mcp

# macOS / Linux
claude mcp add -s user codebase-memory -- codebase-memory-mcp
```

`claude mcp get codebase-memory`에서 `Connected`가 나오면 Claude Code를 껐다 켭니다. 그다음 Claude에게 "`C:\경로\저장소` 인덱싱해 줘"라고 하거나 터미널에서 `codebase-memory-mcp cli index_repository --repo-path C:/경로/저장소` 를 실행합니다. 모노레포도 **루트 전체**를 색인하세요. 하위 패키지만 색인하면 다른 패키지에서 들어오는 호출이 안 보입니다(예: 앱 40개 · 파일 2만 7천 개 모노레포 = 첫 색인 2분 · 1.2GB, 다시 색인은 바뀐 부분만 약 10초). **작업 공간(`.claude/worktrees/`)은 따로 색인하지 마세요.** 작업 공간마다 같은 크기의 색인이 하나씩 생깁니다.

내가 맡은 앱은 **따로 한 번 더** 색인해 두면 좋습니다(예: `--repo-path C:/경로/저장소/apps/내앱`). 프로그램은 하나고 색인(프로젝트)만 여러 개가 됩니다. Lens 의 은하 그림은 한 프로젝트에서 노드를 5,000개까지만 그려서, 26만 노드짜리 전체 색인에서는 내 앱이 일부만 보입니다. 앱만 색인하면 그 앱을 다 볼 수 있습니다. Claude 는 두 색인을 다 쓸 수 있습니다. 앱 안에서는 앱 색인을, 다른 패키지에서 들어오는 호출은 전체 색인을 씁니다.

**그래프를 눈으로 보려면** 브라우저에서 `http://127.0.0.1:9749` 를 엽니다(CBM Lens, 베타). Claude 세션이 열려 있으면 이미 떠 있고, 아니면 PowerShell 에서 `codebase-memory-mcp daemon start --open --port=9749` 를 실행합니다. 상단 프로젝트 메뉴(`Alt+P`)에서 저장소를 고르면 함수 · 호출 관계 · 구조가 보입니다. 내 PC(127.0.0.1)에서만 열립니다.

- 0.12.1 에서는 그래프에 UTF-8 이 아닌 글이 하나라도 들어가면 은하(Galaxy) · 구조(Architecture) 그림이 `layout unavailable: /api/layout ... HTTP 500: {"error":"JSON parse failed"}` 로 안 그려집니다. EUC-KR 파일뿐 아니라 올바른 UTF-8 파일을 CBM 이 읽다 깨뜨리는 경우도 있습니다(예: 한글 이름표가 든 `.drawio`). 원작자가 고쳤지만([#2907](https://github.com/DeusData/codebase-memory-mcp/issues/2907), [#2913](https://github.com/DeusData/codebase-memory-mcp/pull/2913)) 아직 릴리스 전입니다. 아래 cbm-graph-first 를 설치하면 그런 파일을 색인 때마다 자동으로 빼므로 그림이 그려집니다. 새 버전이 나오면 `npm install -g codebase-memory-mcp@latest` 로 올리세요(버전이 바뀌면 빼 둔 목록을 다시 검사합니다).

#### cbm-graph-first (codebase-memory-mcp 를 실제로 쓰게 하는 훅)

MCP 서버만 등록해 두면 Claude는 습관대로 Grep 만 씁니다. 2026-11 에 이 PC의 지난 대화 311개를 세어 보니 그래프 호출 0건, Grep 2,580번이었습니다. 이 플러그인은 그래서 막습니다.

```
/plugin install cbm-graph-first@claude-market
```

하는 일:

- **검색 전 막기** (`PreToolUse` Grep · Bash · PowerShell): 색인된 저장소 안에서 Grep, `rg` · `grep` · `git grep` · `Select-String` · `findstr` 로 코드 내용을 찾으려는데, 이번 질문(마지막 사람 메시지) 뒤에 그래프 조회(`search_graph` · `trace_path` · `query_graph` · `get_code_snippet` 등)가 한 번도 없으면 막고 그래프 도구를 먼저 쓰라고 알립니다. 서브에이전트도 각자 한 번은 그래프를 먼저 씁니다.
  - 그래프를 한 번 조회한 뒤에는 문자열 · 정규식 검색에 Grep 을 써도 됩니다. 글자 그대로 찾는 건 Grep 이 맞습니다.
  - 막지 않는 것: 색인 안 된 폴더, 파일 이름 찾기(Glob), 파이프 뒤 걸러내기(`git log | grep fix`), 그래프 도구가 오류를 낸 경우, 훅 자체 오류.
  - 작업 공간에서는 「그래프는 main 기준이니 이 가지에서 바꾼 파일은 `git diff` 로 보고 직접 읽으라」는 줄이 더 붙습니다.
- **색인 최신화** (`SessionStart` · `PostToolUse`): 저장소의 HEAD 와 고친 파일 목록이 지난 색인 때와 다르면 뒤에서 바뀐 부분만 다시 색인합니다. Claude는 기다리지 않습니다.
  - 확인하는 때: 세션 시작, Claude가 `git pull` · `merge` · `checkout` · `reset` 등을 한 뒤, 원래 사본(`.claude/` 밖) 파일을 고친 뒤.
  - Claude 밖(터미널)에서 main 을 받으면 다음 세션 시작 때 맞춰집니다.
  - 작업 공간에서 고친 것은 그래프에 넣지 않습니다. 머지된 뒤 원래 사본에서 main 을 받으면 들어갑니다.
- **UTF-8 아닌 글 빼기** (색인 최신화 때마다): 색인 전에 git 이 추적하는 글 파일 중 UTF-8 이 아닌 것을, 색인 뒤에 그래프 DB 에서 깨진 글이 나온 파일을 빼고 다시 색인합니다. 뺄 목록은 저장소 루트 `.cbmignore` 의 자동 구역(`# >>> cbm-graph-first` ~ `# <<<`)에 적고, `.cbmignore` 는 `.git/info/exclude` 에 넣어 **커밋되지 않게** 합니다. 저장소가 `.cbmignore` 를 이미 커밋해 두었으면 건드리지 않습니다. 빠진 파일은 그래프에 없으니 Claude 가 직접 읽습니다. 색인 뒤 검사는 Node 22.5 이상(내장 `node:sqlite`)에서만 돕니다.
- 막을 저장소 목록은 따로 적지 않습니다. `codebase-memory-mcp` 에 색인된 프로젝트 목록을 세션 시작 때 받아 씁니다. 색인을 추가 · 삭제하면 다음 검색부터 반영됩니다.
- 끄기: 잠깐이면 환경 변수 `CBM_GATE_OFF=1`(막기만 꺼짐), 아예 끄려면 `/plugin disable cbm-graph-first@claude-market`. 색인 기록 · 오류는 플러그인 데이터 폴더(`CLAUDE_PLUGIN_DATA`, 없으면 `~/.cache/cbm-graph-first`)의 `hook.log` 에 남습니다.

## 옵시디언 볼트 (작업 기록 · 결정 기록)

Claude Code 플러그인은 아니지만 PC를 바꿀 때 같이 다시 세팅하는 것입니다. 볼트는 비공개 저장소 `Sty1ish/obsidian-vault`에 있고, 볼트 안에 Obsidian Git 플러그인과 설정(10분마다 자동 커밋 · push, 열 때 pull), 결정 기록 템플릿이 같이 들어 있어 clone만 하면 그대로 따라옵니다.

준비물: git, gh(GitHub CLI). gh에 `Sty1ish` 계정이 로그인돼 있어야 합니다. 회사 계정이 활성 계정이어도 괜찮습니다.

```
gh auth login            # Sty1ish 가 아직 없을 때만
git clone https://github.com/Sty1ish/claude_market.git
powershell -ExecutionPolicy Bypass -File claude_market\obsidian\setup.ps1
```

스크립트가 하는 일:

- 옵시디언이 없으면 winget으로 설치합니다.
- `문서\ObsidianVault`에 볼트를 clone합니다. 볼트를 처음 만든 PC에서 실행하면 반대로 비공개 저장소를 만들고 push합니다.
- 이 볼트에서만 Git Credential Manager를 끄고 `gh`의 Sty1ish 토큰으로 push하게 고정합니다. 회사 계정이 저장돼 있어도 섞이지 않습니다. gh의 활성 계정은 바꾸지 않습니다.

그다음 옵시디언에서 「폴더를 보관소로 열기」 → `문서\ObsidianVault` → 「작성자를 신뢰」를 누르면 끝입니다. 경로를 바꾸려면 `-VaultPath D:\Notes`처럼 넘깁니다.

## 알아 둘 것

- **anti-slop을 처음 쓸 때 몇 초 걸립니다.** 첫 검사 때 검사 도구(oxlint)를 알아서 설치합니다. 그다음부터는 바로 돌아갑니다.
- **예전에 anti-slop을 직접 설치했다면** `~/.claude/settings.json`의 `hooks` 안에 있는 `anti-slop/hook.mjs` 줄을 지우세요. 그대로 두면 검사가 두 번 돌아갑니다.
- **예전에 `@claude-market`으로 설치한 플러그인이 있다면** (anti-slop 제외) 먼저 지우고 위 명령으로 다시 설치하세요. 예: `/plugin uninstall superpowers@claude-market`. 둘 다 두면 같은 스킬이 두 벌 생깁니다.
- **astryx는 UI 작업 때만 꺼내 씁니다.** 프로젝트에서 처음 쓸 때 Claude가 `@astryxdesign/core`·`@astryxdesign/cli`를 프로젝트에 넣고 `astryx init`을 돌립니다. 이때 프로젝트의 `AGENTS.md` 또는 `CLAUDE.md`에 Astryx 안내 블록이 들어가니, 공용 저장소라면 커밋 전에 확인하세요. 홈 폴더의 `~/.claude/CLAUDE.md`에는 쓰지 않습니다.
  - React 19 이상 프로젝트에서만 쓸 수 있습니다.
  - 새 버전 받기: 플러그인은 `/plugin marketplace update`(이것도 위의 제한 시간 설정이 필요할 수 있습니다), CLI는 `npm install -g @astryxdesign/cli`. 지우기: `/plugin uninstall astryx@astryx` 후 `npm uninstall -g @astryxdesign/cli`.
- **ui-ux-pro-max는 astryx와 같이 씁니다.** 화면 방향 · 색 · 글꼴 · 사용성 검토는 ui-ux-pro-max, 실제 부품 · 토큰은 astryx가 답합니다. 검색은 `python scripts/search.py`로 내 PC 안 CSV만 뒤지며 바깥으로 나가지 않습니다(Python 3 필요, 추가 패키지 없음).
  - 예외: `design` 스킬의 로고 · 아이콘 · CIP 이미지 생성은 Gemini API를 부르고, `GEMINI_API_KEY`(또는 `GOOGLE_API_KEY`)가 있을 때만 돕니다. 키를 스킬 폴더나 `~/.claude/.env`, `~/.claude/skills/.env`에서 읽으니, 사내 브랜드 자료를 외부로 보내도 되는 경우에만 키를 넣으세요.
  - `ui-styling`의 shadcn 추가 스크립트는 프로젝트에서 `npx shadcn` 을 실행합니다.
  - 새 버전 받기: `/plugin marketplace update ui-ux-pro-max-skill`. 지우기: `/plugin uninstall ui-ux-pro-max@ui-ux-pro-max-skill`.
- **agent-desktop은 화면 내용을 그대로 읽습니다.** 화면 정보, 클립보드, 스크린샷에 고객 정보 같은 민감한 내용이 담길 수 있으니 결과를 공개 저장소나 채널에 올리지 마세요. macOS는 처음에 `agent-desktop permissions --guide`로 손쉬운 사용 권한을 줘야 합니다.
  - `status` 실행 때 "Node launcher" 경고가 나와도 그대로 쓸 수 있습니다. 명령마다 0.1초쯤 느려질 뿐입니다.
  - 새 버전 받기: `npm install -g agent-desktop` (플러그인이 아니라서 `/plugin marketplace update`로는 갱신되지 않습니다)
- **비슷한 도구 graphify 대신 이것을 씁니다 (2026-11 비교).** TypeScript 타입 해석과 pnpm 워크스페이스 패키지 찾기는 이쪽에만 있고, graphify 는 모노레포 · 여러 저장소 연결을 유료 서비스로 넘깁니다. graphify 는 문서를 읽을 때 기본으로 LLM 을 불러 사내 문서가 밖으로 나갈 수 있고, Windows 에서 Python · uv 가 필요합니다.
- **codebase-memory-mcp는 모두 내 PC 안에서 돕니다.** 그래프는 `~/.cache/codebase-memory-mcp/`에 저장되고, LLM·API 키·텔레메트리가 없습니다. 쓰지 않는 팀원에게는 아무 영향이 없습니다.
  - **저장소에 아무것도 커밋하지 마세요.** `persistence: true`로 인덱싱하면 `.codebase-memory/graph.db.zst`가 저장소에 생기고, 커밋할 때마다 파일이 통째로 쌓여 저장소가 커집니다. 공용 저장소라면 `.gitignore`에 `.codebase-memory/`를 넣어 두세요. `.mcp.json`, `.cursor/mcp.json` 같은 프로젝트 MCP 설정이 생겼다면 커밋하지 마세요. 설치하지 않은 팀원의 Claude가 없는 서버를 띄우려다 오류를 냅니다.
  - 첫 인덱싱이 끝나면 `.env` 같은 비밀 파일이 들어가지 않았는지 확인하세요. 환경 변수 `CBM_ALLOWED_ROOT`에 폴더를 지정하면 그 밖은 인덱싱하지 않습니다.
  - 하위 프로젝트만 인덱싱하면 다른 패키지에서 들어오는 호출은 그래프에 보이지 않습니다.
  - Windows Defender가 `Trojan:Script/Wacatac.B!ml`로 잡을 수 있습니다. 원작자가 밝힌 오탐이지만, 회사 PC라면 보안 담당자에게 먼저 확인하세요.
  - 파일이 바뀌면 자동으로 다시 인덱싱합니다. 끄려면 `codebase-memory-mcp config set watcher_enabled false` 후 `codebase-memory-mcp daemon stop`.
  - 새 버전 받기: `npm install -g codebase-memory-mcp@latest` (자동 업데이트 없음). 지우기: `claude mcp remove -s user codebase-memory` 후 `npm uninstall -g codebase-memory-mcp`. 그래프는 `~/.cache/codebase-memory-mcp/`를 지우면 없어집니다.
- 새 버전 받기: `/plugin marketplace update` (추가한 마켓플레이스를 모두 새로 받습니다)

## anti-slop이 막는 것 (예시)

- `.filter().map()`처럼 배열을 두 번 도는 코드
- `as unknown as X`처럼 형변환을 겹쳐서 타입 검사를 피하는 코드
- `unknown`을 그냥 받거나 돌려주는 함수
- 문장 사이에 빈 줄이 없어 읽기 힘든 코드

규칙 목록은 [plugins/anti-slop/.oxlintrc.json](plugins/anti-slop/.oxlintrc.json)에서 켜고 끌 수 있습니다.
anti-slop 플러그인에는 `install-anti-slop` 스킬도 들어 있습니다. 특정 저장소에 규칙을 아예 심고 싶을 때 씁니다.

## 출처

- anti-slop 규칙: Dillon Mulroy (MIT). [LICENSE](plugins/anti-slop/LICENSE)
- superpowers: [obra/superpowers](https://github.com/obra/superpowers)
- diagram-design: [cathrynlavery/diagram-design](https://github.com/cathrynlavery/diagram-design)
- astryx: Meta (MIT). [meta/astryx](https://github.com/meta/astryx)
- ui-ux-pro-max: nextlevelbuilder (MIT). [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)
- agent-desktop: Vercel Labs. [vercel-labs/agent-desktop](https://github.com/vercel-labs/agent-desktop)
- codebase-memory-mcp: DeusData (MIT). [DeusData/codebase-memory-mcp](https://github.com/DeusData/codebase-memory-mcp)
