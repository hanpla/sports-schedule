# ⚽ 스포츠 일정 (Sports Schedule)

해외축구와 리그 오브 레전드(LoL) 경기 일정 및 스코어를 **한국 시간(KST)** 기준으로 한눈에 확인하는 웹 서비스입니다.

## 지원 종목 및 대회

| 종목 | 지원 리그 / 대회 |
| :--- | :--- |
| **해외축구** | UCL, EPL, 라리가, 분데스리가 |
| **LoL** | 롤드컵(Worlds), MSI, LCK, EWC |

## 주요 기능

- **홈 (주간 모아보기)**: 이번 주 해외축구·LoL 경기 일정을 종목별로 빠르게 확인
- **종목별 맞춤 일정 뷰**: 해외축구는 **일별 일정 + 날짜 스트립**, LoL은 **월별 일정**으로 리그별 필터링 지원
- **라이브 스코어 반영**: 진행 중인 경기의 상태와 스코어를 주기적으로 자동 갱신
- **간편 즐겨찾기**: 로그인 없이 관심 리그와 팀을 브라우저에 저장해 관리

## 기술 스택

- **Frontend / Framework**: Next.js (App Router), React, TypeScript, Tailwind CSS
- **Database**: PostgreSQL (Supabase), Drizzle ORM
- **Data & Sync**: football-data.org, PandaScore, Supabase `pg_cron`
