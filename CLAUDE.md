# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요
개인용 배당 캘린더 PWA 웹앱. 모바일 최적화(max-width 430px), 다크 테마 전용.

## 명령어
```bash
npm run dev       # 개발 서버 (localhost:5173)
npm run build     # tsc -b && vite build
npm run lint      # eslint
npm test          # 배당·세금·저장 계산 테스트 (vitest)
npm run preview   # 빌드 결과 프리뷰
```

## 기술 스택
- **Frontend**: React 19 + TypeScript + Vite 8 + Tailwind CSS 4 + Zustand
- **Backend/DB**: Google Sheets + Google Apps Script (웹앱)
- **캡처 분석**: OpenAI GPT-5.4-mini (GAS에서 호출, `max_completion_tokens` 사용)
- **배당/현재가/환율**: Yahoo Finance (GAS에서 호출)
- **배포**: Vercel (GitHub main 브랜치 자동 배포)

## 아키텍처

### 데이터 흐름
```
Google Sheets (DB) ←→ GAS (API 서버) ←→ React 앱 (Frontend)
                          ↑
                   Yahoo Finance (배당/현재가/환율)
                   OpenAI GPT-5.4-mini (캡처 OCR)
```

### Frontend 구조
- **pages/**: 4개 페이지 (Dashboard, Calendar, Capture, Settings)
- **hooks/**: 스토어 데이터를 읽어 계좌 필터링·배당 계산만 담당 (직접 fetch 안 함). `useTaxRates`는 계좌별 세후 비율, `useUpcomingDividends`는 홈의 다음 배당(연말에도 비지 않게 내년 예상 포함)
- **stores/**: Zustand. `dataStore`(보유종목·배당·설정을 앱 실행 시 `getAll` 1회로 받아 전 페이지 공유 + localStorage에 저장해 다음 실행 때 즉시 표시), `accountStore`(계좌 선택), `currencyStore`(KRW/USD 토글 + 환율)
- **components/holdings/**: 홈의 보유 종목을 누르면 열리는 수정 창과 직접 추가 창 (수량·단가·삭제·예수금 입출금). 저장은 `dataStore`의 `editHolding`/`addHolding`/`removeHolding` 사용
- **services/sheetsApi.ts**: GAS 통신 레이어. `gasGet`/`gasPost` 헬퍼 + `normalizeHoldings`/`normalizeDividends`로 데이터 정규화

### 배당 계산 핵심 로직 (dividendEstimator.ts)
- **날짜 기준**: 시트의 `exDate`는 Yahoo 월 묶음 날짜라 부정확 → `normalizeDividends`가 실제 배당락일(`payDate` 칸)로 바꾸고 중복 제거. 월 구분은 입금일이 아니라 배당락일 기준
- **calcAnnualYield**: 올해 확정 + 예상 배당 기준 세후 배당수익률. `allDividends`(전체 2년 이력) 기반
- **generateEstimatedDividends**: 작년 배당을 회차별로 올해와 짝지어(배당락일 ±10일) 짝이 없는 회차만 추정. 배당락일이 60일 넘게 지나도 데이터가 없으면 건너뛴 배당으로 보고 제외. 전년 회차가 미확정이면 재작년 값이 이어짐
- **연간 배당금**: 확정(actual) + 예상(estimated) 합계, 현재 보유수량·현재 환율 기준(실수령 합계 아님). 모두 세후 적용
- **계좌별 세율 (utils/tax.ts)**: 연금·ISA 계좌는 세후 비율 1(입금 시 원천징수 없음), 나머지는 0.846. 계좌 이름(연금/퇴직/IRP/ISA)으로 추정하고 설정 탭 토글로 변경 → settings 시트 `taxDeferred_<accountId>`에 Y/N 저장

### GAS 파일 (gas/ - 로컬 기록용)
- **Code.gs**: 웹앱 엔드포인트 (doGet/doPost), 환율/현재가 조회
- **SheetsService.gs**: Sheets CRUD + deleteAccount/deleteHolding
- **DividendFetcher.gs**: Yahoo Finance 배당 수집 (US/KR 통합, KR은 .KS 접미사)
- **GeminiOcr.gs**: OpenAI GPT-5.4-mini OCR (증권사 캡처 → JSON 파싱)
- **Scheduler.gs**: 트리거 관리 (매일 09:00 배당 수집)

## 환경변수
`.env` 파일에 설정 (Git에서 제외됨):
```
VITE_GAS_WEB_APP_URL=https://script.google.com/macros/s/.../exec
```

## GAS 관련 주의사항
- 시트가 국내 종목코드를 숫자로 저장할 수 있고 GAS는 `===`로 비교 → 기존 종목 수정·삭제 시 화면용 `ticker` 대신 시트 원본값 `sheetTicker`를 보내야 함 (아니면 행이 중복됨)
- `gas/` 폴더는 로컬 기록용. 실제 GAS는 Google Apps Script 에디터에서 관리
- GAS 코드 수정 후 반드시 **새 배포** 필요 (배포 → 배포 관리 → 새 버전)
- GAS 코드를 사용자에게 전달할 때 **마크다운에서 복사하면 따옴표 깨짐** → 로컬 파일에서 직접 복사 안내
- OpenAI 최신 모델은 `max_tokens` 대신 `max_completion_tokens` 파라미터 사용

## 스타일 컨벤션
- Tailwind CSS 4 (`@theme` 블록으로 커스텀 색상 정의, `src/index.css`)
- 다크 테마 전용: `dark-bg`, `dark-surface`, `dark-border`, `dark-text`, `dark-text-secondary`, `dark-text-muted`
- **색 규칙**: 골드(`dividend`)는 배당금·배당률에만 사용. 버튼·선택 표시는 흰색(`bg-accent text-on-accent`), 총 자산 등 나머지 금액은 흰색 글자
- **배당 상태는 색이 아니라 모양으로 구분** (홈·캘린더 공통, `utils/statusStyles.ts`): 확정=채움, 금액 확인 중=옅은 채움+실선, 예상=점선. 글자로도 함께 표시
- 글씨는 12px 이상(월별 차트 막대 위 숫자만 11px), 누르는 영역은 높이 44px(`min-h-11`) 이상
- 월별 차트는 라이브러리 없이 직접 그림 (`MonthlyChart.tsx`)
- 금액 표시: `tabular-nums` 클래스 필수, `formatCurrency`/`useCurrency` 사용
- 카드: `Card` 컴포넌트 (bg-dark-surface, rounded-2xl, border)

## 알려진 한계
- Yahoo Finance interval=1mo → exDate가 항상 월 1일, payDate는 실제에 근접
- 같은 달 복수 배당(USHY 등) → 1건만 수집
- 일반 계좌 세율 일괄 15.4% (실제 자본이득 분배는 비과세일 수 있음, 국내 상장 해외주식 ETF는 공시 분배금에 외국 세금이 이미 빠져 있어 과다 차감될 수 있음)
- 연간 배당 오차 약 3~5%
