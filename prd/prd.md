# PRD: 해외축구·LoL 경기 일정 및 스코어 통합 서비스

> **문서 버전**: v1.3  
> **최종 수정일**: 2026-12-09  
> **상태**: 스코프 및 공식 무료 API 소스 확정 (Phase 0 API PoC 대기)

---

## 1. 프로젝트 개요

### 1.1 배경 및 목적
해외축구(유럽 3대 리그·UCL)와 e스포츠(LoL 주요 대회) 팬이 여러 사이트를 오가지 않고 **한 곳에서 이번 주 일정, 종목별 상세 일정, 실시간 스코어를 빠르게 확인**할 수 있는 통합 웹 서비스입니다.  
개인 취미 활용과 동시에, **100% 공식 무료 API 기반의 이종 도메인 통합·무료 티어 쿼터 최적화·온디맨드 캐시 정합성·AI 배치 큐레이션** 등 실무형 풀스택 엔지니어링 역량을 어필하는 포트폴리오 구축을 목표로 합니다.

### 1.2 타깃 사용자
- 해외축구(EPL·라리가·분데스리가·UCL)와 LoL(LCK·국제전)을 함께 팔로우하는 **한국어권 사용자 (KST 기준)**
- 로그인이나 복잡한 선수 스탯 없이, "이번 주 내가 챙겨볼 경기"와 "원하는 날짜/월의 리그 일정·스코어"만 빠르게 확인하고 싶은 사용자

### 1.3 핵심 가치 및 기술적 어필 포인트
1. **이종 도메인 추상화 (Adapter 패턴)**: 전통 스포츠(`football-data.org` — 홈/어웨이, 무승부, 전후반)와 e스포츠(`PandaScore` — 중립 대진, Bo1/Bo3/Bo5 세트 스코어)의 서로 다른 스키마·상태값을 단일 `Match` 도메인 모델로 정규화
2. **100% 무료 인프라 & 쿼터 최적화**: `시즌 전체 적재(주 1회)` + `근접 일정 보정(일 2회)` + `조건부 LIVE 갱신(5~10분)` 3단계 파이프라인으로 무료 API 한도 내에서 연간 일정 탐색과 스코어 갱신을 동시에 달성
3. **캐시 정합성 고도화**: 시간 기반 SWR의 콜드 스타트 문제를 제거하기 위해 Cron DB 변경 감지 직후 영향받는 날짜·월별 캐시 태그만 `revalidateTag(..., { expire: 0 })`로 선택적 즉시 무효화
4. **AI 기반 화제성 큐레이션 (Phase 2)**: Google Cloud Vertex AI(Gemini + Google Search Grounding) 배치 파이프라인으로 규칙만으로 잡기 어려운 빅매치·이슈 경기를 자동 선별

---

## 2. 지원 범위 및 마일스톤

### 2.1 대상 종목 및 리그 (2개 대분류, 총 8개 리그)

| 대분류 (`sport`) | 표시명 | URL 경로 | 포함 리그 (`league_code` / 표시명) | 기본 탐색 뷰 | 하위 리그 탭 | 공식 무료 API |
| :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| `football` | 해외축구 | `/football` | `epl` (EPL), `laliga` (라리가), `bundesliga` (분데스리가), `ucl` (UCL) | **일간형** (월 이동 + 일별 스트립) | `전체` + 4개 | **football-data.org** (분당 10회) |
| `lol` | 리그 오브 레전드 | `/lol` | `lck` (LCK), `msi` (MSI), `ewc` (EWC), `worlds` (롤드컵) | **월간형** (`1~12월` 탭) | `전체` + 4개 | **PandaScore** (시간당 1,000회) |

### 2.2 단계별 마일스톤

- **Phase 0 — 사전 검증 (API PoC)**
  - `football-data.org` 무료 API 키로 4개 리그(`PL`, `PD`, `BL1`, `CL`)의 최신 시즌 전체 경기 조회, 응답 스키마, 상태 코드, 스코어 지연 특성 검증
  - `PandaScore` 무료 API 키로 4개 LoL 대회(`LCK`, `MSI`, `EWC`, `Worlds`)의 리그/시리즈 식별자, 연간 일정, 진행 중 상태(`/lol/matches/running`), 세트 스코어 갱신 방식 검증
- **Phase 1 — MVP (핵심 일정·스코어 서비스)**
  - Supabase PostgreSQL + Drizzle ORM 스키마 구축 및 2종 Adapter(`football-data-adapter`, `pandascore-adapter`) 구현
  - 3단계 Cron 배치 파이프라인(`sync-season`, `sync-schedule`, `sync-live`) + Supabase `pg_cron`/`pg_net` 연동
  - 반응형 레이아웃(데스크톱 좌측 LNB / 모바일 상단 가로 스크롤 대분류 탭)
  - 인덱스(`/`): 이번 주 일정 2개 대분류 섹션 + LIVE 상단 강조 + `localStorage` 팀·리그 즐겨찾기 연동
  - 대분류 페이지(`/[sport]`): 밀도별 하이브리드 탐색 — **해외축구(일간형)** / **LoL(월간형)** + 4개 리그 탭 필터링
  - Next.js 온디맨드 캐시 무효화 + 클라이언트 LIVE 조건부 폴링
  - Vercel 프로덕션 배포 (앱 및 `/api/cron/*` Route Handler 호스팅, Vercel Cron 미사용)
  - Supabase `pg_cron` 내부 운영 잡 등록 (`cron.job_run_details` 7일 로그 청소, 비시즌 Pause 방지 DB 핑)
- **Phase 2 — AI 주요 경기 큐레이션 확장**
  - Google Cloud Vertex AI(Gemini + Google Search Grounding) 연동 배치(`/api/cron/curate-featured`)
  - 하이브리드 선정 규칙(코드 가중치 + 프롬프트 루브릭) + Structured Output 검증 + Fallback 로직
  - 인덱스 최상단 "AI 추천 주요 경기" 섹션 및 카드 내 짧은 선정 태그·뉴스 출처 링크 노출

### 2.3 명시적 제외 범위 (Non-Goals)
- 야구(KBO·MLB), 국내축구(K리그1) 등 타 종목
- 회원가입, 로그인, 소셜 인증 및 서버 동기화 개인화
- 선수별 세부 스탯, 라인업, 문자 중계, 경기 상세 페이지(`/matches/[id]`)
- 푸시 알림 및 커뮤니티/댓글 기능
- 글로벌 다중 타임존 전환 UI (한국어/KST 단일 기준)

---

## 3. 핵심 사용자 시나리오

1. **인덱스에서 이번 주 일정 한눈에 보기**: 사용자가 홈(`/`)에 접속하면 현재 진행 중인 **LIVE 경기**가 최상단에 보이고, 아래로 **해외축구**와 **리그 오브 레전드** 섹션별 **이번 주 일정**이 요약 표시된다.
2. **즐겨찾기 기반 맞춤 대시보드**: 사용자가 `EPL` 리그와 `LCK` 특정 팀을 즐겨찾기하면, 인덱스(`/`) 진입 시 자동으로 **즐겨찾기 모드**가 적용되어 해당 팀·리그의 이번 주 일정만 섹션별로 모아서 보여준다. 필요 시 상단 토글로 전체 이번 주 일정으로 즉시 전환할 수 있다.
3. **종목별 맞춤 일정 탐색**:
   - LNB(모바일: 상단 가로 스크롤 탭)에서 **`리그 오브 레전드`** 선택 → `1월~12월` 월별 탭과 `전체 | LCK | MSI | EWC | 롤드컵` 탭으로 한 달 일정을 한눈에 탐색
   - **`해외축구`** 선택 → 월 이동 + 일별 날짜 스트립과 `전체 | EPL | 라리가 | 분데스리가 | UCL` 탭으로 원하는 날짜의 경기(5~15경기)만 쾌적하게 탐색
4. **진행 중 경기 스코어 추적**: LIVE 경기를 열어두면 페이지 전체 새로고침 없이 1~2분 간격으로 스코어와 세부 진행 상태(`진행 중`, `HT`, `2세트` 등)가 자동 갱신된다.

---

## 4. 기능 요구사항 (Functional Requirements)

### FR-01. 글로벌 네비게이션 (반응형 LNB)
- **데스크톱 (`>= 1024px`)**: 좌측 고정 사이드바(LNB)
  - 항목: `홈 (이번 주)`, `해외축구`, `리그 오브 레전드`
  - 하단(또는 헤더 우측): `내 즐겨찾기 관리` 버튼 + `KST 기준` 표기
- **모바일·태블릿 (`< 1024px`)**: 상단 고정 **가로 스크롤 대분류 탭 바** (`홈` | `해외축구` | `LoL`)로 원탭 이동

### FR-02. 인덱스 페이지 (`/`) — 이번 주 일정 대시보드
- **기본 조회 기간**: KST 기준 **이번 주(오늘 포함 향후 7일: 오늘 ~ +6일)**
- **구성 순서**:
  1. **[Phase 2] AI 추천 주요 경기** 섹션 (빅매치 4~5개)
  2. **LIVE 진행 중 경기** 강조 섹션 (`status = LIVE` 경기가 1건 이상일 때 최상단 노출)
  3. **종목별 이번 주 일정 섹션** (`해외축구`, `리그 오브 레전드`)
     - 각 섹션 헤더: 종목명 + 이번 주 경기 수 배지 + `전체 일정 보기 →` 링크(`/football`, `/lol`)
     - 해외축구 등 이번 주 경기가 많은 섹션은 기본 최대 **8경기**를 우선 노출하고 하단 `이번 주 경기 더보기`로 확장
- **즐겨찾기 필터 연동**:
  - 등록된 즐겨찾기(팀 또는 리그)가 **0개**일 때: 2개 종목 섹션의 이번 주 전체 일정 표시
  - 등록된 즐겨찾기가 **1개 이상**일 때: 기본으로 **`[내 즐겨찾기만]`** 모드가 활성화되어 각 섹션별로 즐겨찾기한 팀 또는 리그의 일정만 표시하며, 매칭 일정이 없는 섹션은 숨김
  - 페이지 상단에 **`[내 즐겨찾기만 | 전체 일정]`** 전환 토글 제공

### FR-03. 종목 대분류 페이지 (`/[sport]`) — 밀도별 하이브리드 탐색

#### A. 해외축구 (`/football`) — 일간형 (월 이동 + 일별 스트립)
- **URL SearchParams**: `/football?date=2026-12-09&league=all` (기본값: 오늘 KST 날짜, `league=all`)
- **상단 필터 UI**:
  1. **월 이동 + 일별 날짜 스트립**: 상단에 `< 2026년 12월 >` 월 전환 및 `오늘` 이동 버튼을 두고, 아래에 해당 월의 `1일 ~ 31일` 가로 스크롤 날짜 스트립 배치. 경기가 존재하는 날짜는 점(dot) 인디케이터로 표시하고, 없는 날짜는 비활성 스타일로 구분.
  2. **리그 필터 탭**: `전체` | `EPL` | `라리가` | `분데스리가` | `UCL`
- **리스트 표시**: 선택한 **하루(5~15경기)**의 경기만 시작 시각 오름차순으로 가볍게 렌더링. (선택 확장: 특정 팀 필터 선택 시 해당 팀의 월간 일정 4~8경기를 한 번에 표시)

#### B. 리그 오브 레전드 (`/lol`) — 월간형 (`1월~12월` 탭)
- **URL SearchParams**: `/lol?year=2026&month=11&league=all` (기본값: 현재 KST 연·월, `league=all`)
- **상단 필터 UI** (2단 Pill 컨트롤):
  1. **월별 탭 바**: `1월 ~ 12월` 12개 탭을 둥근 세그먼트 바 형태로 배치(선택 월 다크 필 강조, 모바일 가로 스크롤 + 선택 월 자동 중앙 정렬) 및 연도 전환(`< 2026 >`) 지원
  2. **리그 필터 탭**: `전체` | `LCK` | `MSI` | `EWC` | `롤드컵`
- **리스트 표시**: 해당 월 전체 경기를 **날짜별(`MM월 DD일 (요일)`)**로 그룹핑해 시작 시각 오름차순으로 한 번에 표시. 현재 월 진입 시 오늘(또는 가장 가까운 예정 경기일)로 자동 스크롤 지원.

### FR-04. 자족형 경기 카드 (클릭 이동 없음)
- 별도 상세 페이지나 모달 없이 **카드 내부에 핵심 정보를 완결적으로 표현**한다.
- 카드 표시 요소:
  - 상단 메타: 리그 로고 + 리그명 + 라운드/스테이지(`15R`, `16강 1차전`, `Bo3`, `결승`) + 상태 배지(`예정`, `LIVE`, `종료`, `연기`, `취소`) 및 세부 상태(`status_detail`: `전반`, `HT`, `Bo5` 등)
  - 본문: 시작 시각(`HH:mm KST`), 양 팀 로고·팀명, 스코어(`SCHEDULED`/`POSTPONED`/`CANCELED` 시 `-` 또는 `vs`)
  - 인터랙션: 각 팀 옆 **팀 즐겨찾기 별표 토글**, 리그명 옆(또는 리그 탭) **리그 즐겨찾기 토글**
- **종목별 표기 규칙**:
  - `football`: 홈팀 vs 어웨이팀 순서 고정
  - `lol`: 세트마다 진영이 바뀌므로 홈/어웨이 라벨 없이 중립 대진(`Team A vs Team B`) + 매치 세트 스코어(예: `2 : 1`) 표기

### FR-05. 로컬스토리지 기반 팀 + 리그 즐겨찾기
- 로그인 없이 브라우저 `localStorage`(키: `sports-schedule:favorites:v1`)에 저장한다.
  ```ts
  type FavoritesStorage = {
    version: 1;
    leagueCodes: string[]; // 예: ["epl", "ucl", "lck"]
    teamKeys: string[];    // 예: ["football:57", "lol:126061"] (sport:externalTeamId)
  };
  ```
- **관리 UX**: LNB/헤더의 `즐겨찾기 관리` 시트(드로어)에서 등록된 리그·팀 목록 확인, 개별 삭제, 전체 초기화 지원
- **SSR 하이드레이션 안전성**: 서버 렌더링 시점에는 `localStorage`에 접근할 수 없으므로, 초기 하이드레이션 완료 전까지 레이아웃 시프트(CLS) 없이 안정적으로 마운트

### FR-06. LIVE 경기 실시간 스코어 갱신
- 현재 화면에 `LIVE` 또는 시작 임박(`-10분 ~ +10분`) `SCHEDULED` 경기가 존재할 때만 클라이언트에서 **60~120초 간격**으로 경량 조회 API(`GET /api/matches/live`)를 폴링한다.
- 브라우저 탭 비활성화(`document.visibilityState !== "visible"`) 시 폴링을 일시 정지하고, 탭 복귀 시 즉시 1회 갱신한다.
- 화면 내 모든 경기가 종료(`FINISHED`/`CANCELED`/`POSTPONED`)되면 폴링을 자동 중단한다.

### FR-07. 빈 상태(Empty State) 및 비시즌 대응
- 선택한 날짜·월·리그 또는 이번 주 섹션에 경기가 0건일 때:
  - 안내 메시지("선택한 기간에 예정된 경기가 없습니다.")와 함께
  - 해당 종목/리그에서 DB에 존재하는 **가장 가까운 다음 경기 날짜/월 바로가기 버튼**(예: `"12월 13일 경기 보기 →"`, `"3월 일정 보기 →"`)을 제공한다.

### FR-08. [Phase 2] AI 기반 주요 경기 큐레이션
- 인덱스(`/`) 최상단에 향후 2~3일 기준 **빅매치/화제성 경기 4~5개**를 별도 섹션("AI 추천 주요 경기")으로 노출한다.
- 카드에 짧은 선정 이유 태그(`featured_reason`, 15자 이내)와 선택적 출처 뉴스 링크 아이콘(`featured_source_url`, 새 탭 열기)을 함께 표시한다.

---

## 5. 정보 구조(IA) 및 라우팅 명세

```text
/                                    # 인덱스: 이번 주 일정 대시보드 (LIVE 강조 + 해외축구/LoL 섹션 + 즐겨찾기 연동)
/football?date=YYYY-MM-DD&league=..  # 해외축구 (전체/EPL/라리가/분데스리가/UCL) — 일간형 (월 이동 + 일별 스트립)
/lol?year=YYYY&month=M&league=..     # LoL (전체/LCK/MSI/EWC/롤드컵) — 월간형 (`1~12월` 탭)
```

- **레이아웃 셸 (`src/app/layout.tsx`)**:
  - Desktop (`>= lg`): 좌측 고정 LNB (`w-60`) + 우측 메인 콘텐츠 영역 (`max-w-5xl`)
  - Mobile (`< lg`): 상단 헤더 + 상단 고정 가로 스크롤 대분류 탭 바 + 1열 메인 콘텐츠

---

## 6. 데이터 모델 및 정규화 설계 (Drizzle ORM + Supabase PostgreSQL)

### 6.1 기술 스택 확정
- **Frontend / Fullstack**: Next.js (App Router), TypeScript, Tailwind CSS
- **Database & Scheduler**: Supabase (PostgreSQL, `pg_cron`, `pg_net`)
- **ORM**: **Drizzle ORM** (`drizzle-orm`, `drizzle-kit`)
- **Hosting**: Vercel (앱 호스팅 전용, Vercel Cron 미사용)
- **AI (Phase 2)**: Google Cloud Vertex AI (Gemini API + Google Search Grounding)

### 6.2 테이블 설계

> `sport` (`football` | `lol`)가 곧 대분류이자 라우트 슬러그와 1:1로 일치하므로, 별도 `category` 역정규화 없이 스키마를 단순하게 유지합니다.

#### 1) `leagues` (리그 메타데이터)

| 컬럼명 | 타입 | 제약조건 | 설명 |
| :--- | :--- | :--- | :--- |
| `code` | `text` | PK | `epl`, `laliga`, `bundesliga`, `ucl`, `lck`, `msi`, `ewc`, `worlds` |
| `sport` | `text` (enum) | NOT NULL | `football` \| `lol` |
| `name` | `text` | NOT NULL | 한국어 표시명 (`EPL`, `라리가`, `분데스리가`, `UCL`, `LCK`, `MSI`, `EWC`, `롤드컵`) |
| `provider` | `text` (enum) | NOT NULL | `football-data` \| `pandascore` |
| `external_league_id` | `text` | NOT NULL | 외부 API 리그/대회 코드 (예: football-data `PL`/`PD`/`BL1`/`CL`, PandaScore league ID/slug) |
| `logo_url` | `text` | NULL | 리그 로고 URL |
| `priority` | `integer` | NOT NULL, DEFAULT 100 | UI 정렬 및 Phase 2 Fallback 우선순위 |
| `is_active` | `boolean` | NOT NULL, DEFAULT true | 수집 활성화 여부 |

#### 2) `matches` (정규화 경기 테이블)

| 컬럼명 | 타입 | 제약조건 | 설명 |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | PK, DEFAULT `gen_random_uuid()` | 내부 고유 식별자 |
| `provider` | `text` (enum) | NOT NULL | `football-data` \| `pandascore` |
| `sport` | `text` (enum) | NOT NULL | `football` \| `lol` |
| `external_id` | `text` | NOT NULL | 외부 API 원본 경기 ID |
| `league_code` | `text` | NOT NULL, FK → `leagues.code` | 소속 리그 코드 |
| `season` | `text` | NOT NULL | 시즌 식별자 (예: `2026-2027`, `2026`) |
| `round` | `text` | NULL | 라운드/스테이지/시리즈 정보 (`15R`, `16강`, `Bo3`, `결승`) |
| `home_team_id` | `text` | NOT NULL | 외부 기준 팀 식별자 |
| `home_team_name` | `text` | NOT NULL | 홈팀명 (LoL: Team A) |
| `home_team_logo` | `text` | NULL | 홈팀 로고 URL |
| `away_team_id` | `text` | NOT NULL | 외부 기준 원정팀 식별자 |
| `away_team_name` | `text` | NOT NULL | 어웨이팀명 (LoL: Team B) |
| `away_team_logo` | `text` | NULL | 어웨이팀 로고 URL |
| `home_score` | `integer` | NULL | 현재/최종 스코어 (시작 전 `null`) |
| `away_score` | `integer` | NULL | 현재/최종 스코어 (시작 전 `null`) |
| `status` | `text` (enum) | NOT NULL | `SCHEDULED` \| `LIVE` \| `FINISHED` \| `POSTPONED` \| `CANCELED` |
| `status_detail` | `text` | NULL | 세부 상태 (`HT`, `연장`, `Bo3`, `Bo5` 등) |
| `start_time` | `timestamptz` | NOT NULL | 경기 시작 시각 (UTC 저장) |
| `match_date_kst` | `date` | NOT NULL | KST(`Asia/Seoul`) 기준 경기 날짜 (`YYYY-MM-DD`) |
| `match_month_kst` | `text` | NOT NULL | KST 기준 연월 (`YYYY-MM`) |
| `is_featured` | `boolean` | NOT NULL, DEFAULT false | [Phase 2] 주요 경기 여부 |
| `featured_rank` | `integer` | NULL | [Phase 2] 주요 경기 순위 (1~5) |
| `featured_reason` | `text` | NULL | [Phase 2] 선정 이유 태그 (15자 이내) |
| `featured_source_url` | `text` | NULL | [Phase 2] Grounding 참고 뉴스 링크 |
| `featured_updated_at` | `timestamptz` | NULL | [Phase 2] AI 큐레이션 갱신 시각 |
| `updated_at` | `timestamptz` | NOT NULL, DEFAULT `now()` | 최종 동기화 시각 |

- **유니크 제약조건**: `UNIQUE (provider, sport, external_id)`
- **인덱스 설계**:
  - `idx_matches_sport_month_league_start`: `(sport, match_month_kst, league_code, start_time)` — LoL 월간 조회 및 해외축구 일별 스트립 캘린더 쿼리 최적화
  - `idx_matches_sport_date_league_start`: `(sport, match_date_kst, league_code, start_time)` — 해외축구 일간 조회 및 인덱스 이번 주(7일 범위) 조회 최적화
  - `idx_matches_status_start`: `(status, start_time)` — 조건부 라이브 Cron 탐지용
  - `idx_matches_featured`: `(is_featured, featured_rank)` WHERE `is_featured = true` — [Phase 2] 빅매치 조회용 부분 인덱스

### 6.3 Adapter 상태 매핑 규칙

| 내부 `status` | football-data.org (`football`) | PandaScore (`lol`) |
| :--- | :--- | :--- |
| `SCHEDULED` | `SCHEDULED`, `TIMED` | `not_started` |
| `LIVE` | `IN_PLAY`, `PAUSED` (`HT`로 `status_detail` 표기) | `running` |
| `FINISHED` | `FINISHED`, `AWARDED` | `finished` |
| `POSTPONED` | `POSTPONED`, `SUSPENDED` | `postponed` |
| `CANCELED` | `CANCELLED` | `canceled` |

---

## 7. 데이터 파이프라인 및 Cron 운영 전략

### 7.1 3단계 동기화 + AI 배치 엔드포인트 설계

| 엔드포인트 | 실행 주기 | 목적 및 동작 방식 | 예상 API 호출량 | `pg_net` 타임아웃 |
| :--- | :--- | :--- | :--- | :---: |
| `POST /api/cron/sync-season` | 주 1회 (월요일 KST 04:00) + 초기 수동 실행 | 리그별 시즌 전체 일정을 일괄 적재 (`football-data.org` 4개 대회 + `PandaScore` 4개 LoL 대회) | football-data 4회 (분당 10회 한도 내 여유) + PandaScore 소수 페이지네이션 | 30,000ms |
| `POST /api/cron/sync-schedule` | 하루 2회 (KST 06:00, 18:00) | 오늘 기준 `-1일 ~ +7일` 근접 일정 보정 (시간 변경, 연기/취소, UCL·LoL 토너먼트 대진 확정 반영) | 종목당 1~2회 호출 | 15,000ms |
| `POST /api/cron/sync-live` | 5~10분 간격 | **조건부 실행**: DB에 `LIVE` 또는 시작 임박(`start_time <= now() + 5min`) 경기가 있는 **종목만** 선택 호출 | 경기 진행 시간대에만 소모 | 15,000ms |
| `POST /api/cron/curate-featured` | [Phase 2] 하루 1~2회 | 향후 2~3일 경기를 Vertex AI로 분석해 주요 경기 선정·검증·저장 | Vertex AI 1회/배치 | 30,000ms |

### 7.2 데이터 변경 감지 및 캐시 무효화 흐름
1. Cron Route Handler에서 `Authorization: Bearer <CRON_SECRET>` 검증
2. 종목별 Adapter 호출 (`Promise.allSettled`로 한 소스 장애가 타 종목을 막지 않도록 격리)
3. Drizzle `onConflictDoUpdate`로 Upsert 수행 시, 실제 신규 추가 또는 `status`/`score`/`start_time`/`round`가 변경된 행의 `(sport, match_date_kst, match_month_kst)` 집합을 수집
4. 변경이 발생한 대상의 캐시 태그만 선택적으로 즉시 무효화(`revalidateTag(..., { expire: 0 })`)

### 7.3 Supabase 무료 티어 운영 체크리스트 (Vercel Cron 미사용)
- **스케줄러 일원화**: Vercel 무료(Hobby) 플랜의 Cron 횟수·주기 제한을 피하기 위해 Vercel Cron은 사용하지 않으며, 모든 배치 트리거 및 DB 운영 잡은 **Supabase `pg_cron`**에서 관리
- **Pause 방지**: 주간/일일 동기화 잡 외 비시즌 대비 경량 SQL 핑 잡(`SELECT 1`)을 `pg_cron`에 유지해 7일 미사용 Pause 차단
- **로그 정리**: `cron.job_run_details`에서 7일 경과 로그를 매일 삭제하는 내부 SQL 청소 잡을 `pg_cron`에 등록
- **보안**: `CRON_SECRET`은 Supabase Vault(또는 보안 설정)에서 읽어 `pg_net` 헤더로 전달

---

## 8. 타임존 및 캐싱/재검증 전략

### 8.1 타임존 정합성 원칙
- **저장**: PostgreSQL `timestamptz` (UTC)
- **버킷 키**: KST(`Asia/Seoul`, UTC+9) 기준 `match_date_kst` (`YYYY-MM-DD`) 및 `match_month_kst` (`YYYY-MM`)
- **표시**: 서버·클라이언트 모두 `Asia/Seoul` 고정 포맷터 사용 (새벽 유럽 축구 날짜 오차 및 Hydration Mismatch 원천 방지)

### 8.2 Next.js 캐싱 및 태그 무효화 정책

| 대상 화면 / 범위 | 캐싱 정책 | 캐시 태그 (`cacheTag`) | 무효화 트리거 |
| :--- | :--- | :--- | :--- |
| 인덱스 이번 주 일정 (`/`) | `'use cache'` | `matches-week` + 포함된 7개 날짜 `matches-YYYY-MM-DD` | Cron에서 이번 주 범위 경기 변경 시 `{ expire: 0 }` 즉시 무효화 |
| 해외축구 일간 (`/football`) | `'use cache'` (과거 날짜는 긴 `cacheLife`) | 경기 목록: `matches-football-YYYY-MM-DD`<br>일별 스트립 경기 유무: `matches-football-calendar-YYYY-MM` | Cron에서 변경된 날짜 태그(+ 신규/취소로 날짜 변동 시 월 캘린더 태그) `{ expire: 0 }` 무효화 |
| LoL 월간 (`/lol`) | `'use cache'` (과거 월은 긴 `cacheLife`) | `matches-lol-YYYY-MM` | Cron에서 해당 월 LoL 경기 변경 시 `{ expire: 0 }` 즉시 무효화 |
| LIVE 경기 클라이언트 갱신 | 서버 캐시 + 클라이언트 조건부 폴링 (`GET /api/matches/live`) | — | LIVE/시작 임박 경기 존재 시 60~120초 간격 폴링 (비활성 탭 정지) |

---

## 9. [Phase 2] AI 기반 주요 경기 큐레이션 (Vertex AI)

- **배치 아키텍처**: 사용자 요청 시 실시간 호출 없이 `/api/cron/curate-featured` 배치로 향후 2~3일 DB 경기 목록을 Google Cloud Vertex AI(Gemini + Google Search Grounding)에 전달해 결과를 DB에 저장
- **하이브리드 선정 기준**:
  - **코드 규칙**: 결승·토너먼트·UCL 녹아웃·국제전 라운드 가산점, 편중 방지를 위한 종목당 노출 상한(예: 최대 3경기) 적용
  - **프롬프트 루브릭**: ① 결승·토너먼트, ② 전통 라이벌/더비(북런던 더비, 엘 클라시코, 데어 클라시커, 통신사 더비, 젠티전 등), ③ 상위권 맞대결 및 국내 팬 관심 팀/해외파 출전 경기(`config` 관리)
  - **Google Search Grounding**: 순위표만으로 파악하기 어려운 화제성 경기(신임 감독 데뷔전, 연패 탈출전, 핵심 선수 복귀전, 친정팀 맞대결 등) 포착
- **안전장치 및 Fallback**:
  - Structured Output(JSON Schema)으로 `{ match_id, score(1~10), reason(<=15자), source_url }` 강제
  - 반환된 `match_id`가 실제 DB 후보 목록에 존재하는지 화이트리스트 검증 (할루시네이션 차단)
  - 루머·사생활 가십 배제 가이드라인 명시
  - 호출 실패·타임아웃·크레딧 만료 시 `leagues.priority` + 라운드 규칙 기반 코드 Fallback 자동 적용

---

## 10. 비기능 요구사항 및 리스크 관리

### 10.1 비기능 요구사항
- **성능**: 캐시 히트 시 초기 HTML TTFB 300ms 이하, 즐겨찾기 하이드레이션 시 CLS 0.05 이하
- **보안**: 모든 `/api/cron/*` 엔드포인트 `CRON_SECRET` 검증, 외부 API 키 및 GCP 서비스 계정 키는 서버 전용(`import "server-only"`)
- **장애 격리**: `football-data.org`와 `PandaScore` 중 한쪽 API 장애·지연 시에도 나머지 종목 동기화 및 기존 DB 서빙은 중단 없이 동작

### 10.2 주요 리스크 및 완화 방안 (Phase 0 PoC 검증 대상)

| 리스크 | 영향도 | 대응 및 완화 방안 |
| :--- | :---: | :--- |
| **`football-data.org` 무료 티어 스코어 소폭 지연** | 낮음 | 무료 티어는 초 단위 실시간 대신 소폭 지연 제공. 5~10분 Cron 주기에 부합하며, UI에 "최종 갱신 시각"을 표시해 기대치 관리 |
| **`PandaScore` 무료 티어 진행 중 세트 스코어 갱신 지연 및 EWC 커버리지** | 중간 | Phase 0에서 `LCK`/`MSI`/`EWC`/`Worlds` 슬러그 매핑과 진행 중(`running`) 매치의 세트 스코어 반영 시점 검증 |
| **`football-data.org` 분당 10회 Rate Limit** | 낮음 | `sync-season` 시 4개 리그 순차/소량 호출(4회)로 한도 내 충분. `429` 응답 시 백오프 재시도 적용 |
| **Vertex AI Grounding + Structured Output 동시 제약** | 낮음(Phase 2) | Phase 2 착수 시 타깃 Gemini 모델 지원 여부 확인, 미지원 시 2-step 호출(검색 요약 → JSON 구조화)로 대응 |

---

## 11. 권장 디렉터리 구조 (`docs/architecture.md` 준수)

```text
src/
├── app/
│   ├── layout.tsx                        # Root 셸: 데스크톱 좌측 LNB + 모바일 상단 가로 스크롤 탭 + 즐겨찾기 관리 슬롯
│   ├── page.tsx                          # 인덱스: 이번 주 일정 대시보드 (해외축구 + LoL)
│   ├── football/
│   │   └── page.tsx                      # 해외축구 일간형(월 이동 + 일별 스트립 + 4개 리그 탭)
│   ├── lol/
│   │   └── page.tsx                      # LoL 월간형(`1~12월` 탭 + 4개 리그 탭)
│   └── api/
│       ├── matches/live/route.ts         # 클라이언트 LIVE 폴링용 경량 API
│       └── cron/
│           ├── sync-season/route.ts      # 주간/초기 시즌 전체 일정 적재
│           ├── sync-schedule/route.ts    # 일일 근접 일정(-1~+7일) 보정
│           ├── sync-live/route.ts        # 조건부 라이브 스코어 갱신
│           └── curate-featured/route.ts  # [Phase 2] Vertex AI 주요 경기 큐레이션
├── features/
│   ├── matches/                          # 경기 조회, 이번 주 대시보드, 해외축구 일간/LoL 월간 뷰, 자족형 카드, LIVE 폴링 훅
│   │   ├── components/                   # home-week-view.tsx, football-day-view.tsx, lol-month-view.tsx, month-tabs.tsx, day-strip.tsx, league-tabs.tsx, match-card.tsx 등
│   │   ├── hooks/                        # use-live-polling.ts, use-scroll-to-today.ts
│   │   ├── queries.ts                    # 'use cache' + cacheTag 서버 읽기 쿼리 (import "server-only")
│   │   ├── constants.ts                  # 2개 종목, 8개 리그 메타 상수 및 매핑
│   │   ├── types.ts / utils.ts
│   ├── favorites/                        # localStorage 기반 팀+리그 즐겨찾기 관리
│   │   ├── components/                   # favorite-toggle-button.tsx, favorites-manager-sheet.tsx
│   │   ├── hooks/                        # use-favorites.ts
│   │   ├── schema.ts / types.ts / utils.ts
│   └── sync/                             # 외부 API Adapter, 정규화, Upsert, 캐시 무효화 (server-only)
│       ├── server/
│       │   ├── adapters/                 # football-data-adapter.ts, pandascore-adapter.ts
│       │   ├── sync-season.ts
│       │   ├── sync-schedule.ts
│       │   ├── sync-live.ts
│       │   └── revalidate.ts
│       └── types.ts
├── components/
│   ├── layout/                           # app-shell.tsx, desktop-lnb.tsx, mobile-category-tabs.tsx
│   ├── common/                           # empty-state.tsx 등
│   └── ui/                               # shadcn/ui 등 저수준 UI 프리미티브
└── lib/
    ├── db/                               # Drizzle 클라이언트 및 schema.ts
    ├── env.ts                            # 환경변수 검증
    └── date.ts                           # KST(Asia/Seoul) 날짜/월/이번 주 순수 유틸리티
```
