# 스포츠·e스포츠 경기 일정 사이트 아키텍처 설계 초안

이 문서는 스포츠(축구, 야구) 및 e스포츠(LoL) 경기 일정과 스코어를 효율적으로 제공하기 위한 서비스 아키텍처 및 데이터 파이프라인 설계안을 정의합니다.

## 1. 프로젝트 개요

- **목적**: 개인 취미 활용 및 기술적 차별화를 강조한 이력서·포트폴리오 구축
- **대상 종목**:
  - 국내축구(K리그), 해외축구(EPL 등 주요 유럽 리그)
  - 국내야구(KBO), 해외야구(MLB)
  - e스포츠: 리그 오브 레전드(LCK 등 주요 대회)
- **제공 범위**: 경기 일정 및 스코어 중심 인터페이스 (세부 선수/팀 스탯은 제외하여 복잡도 최소화)
- **외부 데이터 소스**: API-Sports (축구, 야구), PandaScore (리그 오브 레전드)
- **권장 기술 스택**: Next.js (App Router), TypeScript, Tailwind CSS, Supabase (PostgreSQL, pg_cron, pg_net), Drizzle ORM 또는 Prisma, Vercel, Google Cloud Vertex AI (Gemini API, Google Search Grounding - 선택 확장)

## 2. 전체 데이터 흐름

클라이언트에서 외부 API를 직접 호출하지 않고, 내부 데이터베이스와 스케줄러 계층을 두어 무료 API 호출 한도 초과 및 응답 지연 문제를 원천적으로 차단합니다.

- **1단계 (데이터 수집 - Cron Job)**: Supabase의 pg_cron 및 pg_net 확장을 통해 정해진 주기에 맞춰 Next.js 내부 배치 API(`/api/cron/sync` 등)를 호출합니다.
- **2단계 (정규화 - Adapter)**: API-Sports와 PandaScore의 서로 다른 JSON 스키마를 내부 공통 `Match` 규격으로 변환합니다.
- **3단계 (저장 - DB Upsert)**: 정규화된 데이터를 Supabase PostgreSQL에 upsert하여 데이터 중복을 방지하고 최신 상태로 갱신합니다.
- **4단계 (캐시 무효화)**: 실제 데이터 변경이 발생한 특정 날짜의 캐시 태그만 선택적으로 즉시 만료합니다.
- **5단계 (조회 - Next.js)**: 사용자 브라우저 요청 시 외부 API와 통신하지 않으며, 오직 내부 DB 및 Next.js Data Cache에서만 데이터를 서빙합니다.

## 3. 데이터 정규화 설계 (Adapter 패턴)

종목별 API 구조 및 상이한 경기 상태값(FT, NS, finished, running 등)을 서버 계층에서 단일 스키마로 추상화하여, 프론트엔드 단일 공통 카드 컴포넌트로 일관되게 렌더링하도록 구성합니다.

| 필드명 | 타입 | 설명 |
| --- | --- | --- |
| id | String / UUID | 내부 시스템 고유 식별자 |
| external_id | String | 원본 API 고유 경기 ID (Upsert 키로 활용) |
| sport | Enum | 종목 구분 (football, baseball, lol) |
| league | String | 소속 리그 정보 (K리그, EPL, KBO, MLB, LCK 등) |
| home_team | Object | 팀 식별자, 팀명, 로고 URL (LoL: Blue 진영 또는 Team A 매핑) |
| away_team | Object | 팀 식별자, 팀명, 로고 URL (LoL: Red 진영 또는 Team B 매핑) |
| home_score | Number \| null | 현재 또는 최종 스코어 (진행 전 일정은 null) |
| away_score | Number \| null | 현재 또는 최종 스코어 (진행 전 일정은 null) |
| status | Enum | SCHEDULED, LIVE, FINISHED, CANCELED 4종으로 통일 매핑 |
| start_time | Timestamp (UTC) | UTC 표준시 저장 (클라이언트단 KST 변환 기준) |
| is_featured | Boolean | 인덱스 상단 주요 경기 노출 여부 (기본값 false) |
| featured_reason | String \| null | 주요 경기 선정 이유 짧은 태그 (예: 북런던 더비, 신임 감독 첫 경기) |
| featured_source_url | String \| null | (선택) 그라운딩 검색으로 참고한 관련 뉴스 출처 링크 |

## 4. API 호출량 최적화 및 Supabase Cron 운영 전략

무료 플랜 쿼터 내에서 실시간성을 확보하기 위해 경기 상태에 따라 데이터 수집 주기를 논리적으로 분리합니다.

- **일정 동기화 (하루 1~2회)**: 금일 포함 향후 7일 치 경기 일정을 일괄 조회하여 DB에 적재합니다.
- **라이브 스코어 갱신 (조건부 실행)**: 5~10분 간격으로 Cron을 트리거하되, DB 내 상태가 `LIVE`이거나 시작 시간이 도래한 `SCHEDULED` 경기가 존재할 때만 외부 API 호출을 수행합니다.
- **종료 경기 (FINISHED)**: 경기 종료 판정 후에는 외부 API 재조회를 중단하고 내부 DB 데이터만 서빙합니다.

### Supabase 무료 티어 Cron 운영 체크리스트

- **비활성화(Pause) 방지**: 프로젝트가 7일간 미사용되어 일시 정지되는 현상을 방지하기 위해, 일일 동기화 외 비시즌 대비 주기적 경량 DB 핑 쿼리를 유지합니다.
- **로그 스토리지 관리**: `cron.job_run_details` 테이블의 용량 누적을 방지하기 위해 생성 후 7일이 지난 로그를 자동 삭제하는 전용 청소 잡을 등록합니다.
- **보안 토큰 검증**: pg_net HTTP 요청 헤더에 `Authorization: Bearer <CRON_SECRET>`을 포함하고, Next.js Route Handler에서 해당 시크릿 값을 검증합니다.

## 5. Next.js 캐싱 및 재검증 전략

기존의 시간 기반 재검증(Stale-While-Revalidate)은 장기간 트래픽이 없었던 경우 첫 방문자에게 만료된 구버전 데이터가 서빙되는 구조적 결함이 있습니다. 이를 방지하기 위해 Cron 동기화와 온디맨드 태그 무효화를 결합합니다.

| 대상 범위 | 캐싱 및 만료 정책 | 무효화 트리거 | 적용 목적 |
| --- | --- | --- | --- |
| 과거 날짜 일정 | 'use cache' + 긴 cacheLife (1일 이상) | 거의 갱신 안 함 | 종료된 경기에 대한 DB 부하 원천 차단 |
| 오늘 / 예정 일정 | 'use cache' + cacheTag('matches-YYYY-MM-DD') | Cron DB 갱신 직후 revalidateTag 호출 | 변경 발생 시에만 선택적 무효화로 DB Egress 최소화 |
| 진행 중(LIVE) 경기 | 서버 캐시 + 클라이언트 선택적 폴링 | LIVE 경기 렌더링 시 1~2분 간격 폴링 | 페이지 전체 새로고침 없는 스코어 반영 |

### 캐시 정합성 핵심 사항

- Route Handler 레벨에서 `revalidateTag('matches-YYYY-MM-DD', { expire: 0 })`를 활용합니다.
- 'max' 프로필 대신 `{ expire: 0 }`을 명시하여 SWR 기반의 stale 응답을 원천 차단하고, 오랜만에 방문한 사용자에게도 최신 DB 데이터가 즉시 전달되도록 보장합니다.

## 6. 프론트엔드 구현 방향

- **초기 렌더링 및 SEO**: 날짜 및 종목별 경기 목록 조회를 Server Component로 처리하여 빠른 초기 콘텐츠 전송과 검색 엔진 최적화를 달성합니다.
- **필터링 상태 관리**: 상태(종목, 날짜)를 React의 `useState`가 아닌 URL SearchParams(`?sport=football&date=YYYY-MM-DD`)로 관리하여 페이지 새로고침 상태 보존 및 링크 공유성을 확보합니다.
- **타임존 정합성 보장**: 데이터베이스 및 서버 환경에서는 시간을 항상 UTC로 다루며, 브라우저 렌더링 시점에만 Client Component를 통해 KST로 변환하여 자정 전후 해외 축구 경기의 날짜 오차가 발생하지 않도록 제어합니다.

## 7. AI 기반 주요 경기 큐레이션 (선택 확장)

인덱스(첫 화면) 상단에 다가오는 빅매치 및 화제성 경기 4~5개를 자동으로 모아 보여주기 위해, GCP Vertex AI(Gemini API)를 Cron 배치 파이프라인에 결합합니다.

- **배치 기반 처리 및 비용 최적화**: 사용자 접속 시 실시간 호출하는 대신, 하루 1~2회 일정 동기화 Cron에서 향후 2~3일 치 경기 목록을 AI에 전달해 DB에 결과를 저장합니다. 월 5,000건의 무료 Google Search Grounding 한도 내에서 동작하므로 GCP 무료 크레딧 소진 후에도 유지비 부담이 거의 없습니다.
- **하이브리드 선정 기준 (코드 + 프롬프트 루브릭)**:
  - 코드 규칙: 결승·포스트시즌 등 명확한 중요 라운드 우선 처리, 특정 종목 편중 방지를 위한 종목별 노출 상한(예: 최대 2개) 제어
  - 프롬프트 기준: 1순위 토너먼트·결승, 2순위 전통의 라이벌전·더비 매치(LCK 통신사 더비, EPL 북런던 더비, KBO 잠실 더비 등), 3순위 상위권 맞대결 및 국내 팬 관심 팀(별도 설정 config로 최신 관심 팀/해외파 목록 전달)
- **최신 이슈 반영 (Grounding with Google Search)**: 구글 검색 그라운딩을 활성화해 순위표만으로 잡히지 않는 하위권 팀의 화제성 경기(신임 감독 데뷔전, 연패 탈출전, 핵심 선수 부상 복귀전, 친정팀 맞대결 등)까지 포착합니다.
- **안전장치 및 예외 처리**:
  - Structured Output(JSON)으로 match_id, score(1~10), tag(15자 이내)만 반환하도록 강제해 UI 파손 방지
  - 확인되지 않은 루머나 과도한 사생활 가십은 제외하고 스포츠 팬 관심사 중심으로 선정하도록 프롬프트 가이드라인 명시
  - 반환된 match_id가 실제 DB에 존재하는지 코드로 검증하며, AI 호출 실패 또는 크레딧 만료 시 기본 리그 우선순위 기준으로 자동 대체(Fallback)

## 8. 이력서 어필 포인트

- **이종 도메인 데이터 추상화**: 3가지 상이한 스포츠/e스포츠 API 응답 규격을 Adapter 패턴을 통해 단일 모델로 통합 설계한 경험을 강조합니다.
- **비용 및 쿼터 제약 해결**: 무료 외부 API 호출 한도 내에서 실시간성을 보장하기 위해 조건부 배치 파이프라인과 캐시 계층을 설계하여 인프라 비용을 최적화했습니다.
- **캐시 정합성 고도화**: SWR 방식의 한계(콜드 스타트 시 오래된 데이터 노출)를 식별하고, Cron 트리거 기반 온디맨드 무효화(`{ expire: 0 }`)를 통해 데이터 일관성과 처리 성능을 양립했습니다.
- **실시간 검색 기반 AI 큐레이션**: 규칙 기반으로 정의하기 어려운 다종목 빅매치 및 최신 화제성 경기를 Vertex AI(Google Search Grounding)와 배치 파이프라인으로 자동 분류하고, 코드 검증 및 Fallback 설계로 운영 안정성을 확보했습니다.

## 9. 추후 구체화 항목

- API-Sports 및 PandaScore 무료 플랜의 엔드포인트별 세부 호출 제한(Rate Limit) 및 국내 리그(K리그, KBO, LCK) 지원 범위 사전 검증
- Supabase PostgreSQL 테이블 DDL(인덱스, 복합 제약조건 포함) 및 Drizzle/Prisma 스키마 모델링
- 종목별 Adapter 파싱 로직 및 TypeScript Type/Interface 정의
- Next.js App Router 디렉터리 구성 및 `/api/cron/sync` 엔드포인트 구현
- Supabase `pg_cron` 및 `pg_net` 확장 기능 활성화 SQL 작성 및 로그 정리 스케줄러 등록
- Vertex AI(Gemini + Google Search Grounding) 주요 경기 선정 프롬프트 루브릭, Structured Output JSON 스키마 및 Fallback 로직 설계
