# 업무일지 웹앱

Next.js 14 + SQLite + Claude API 기반의 개인 업무일지 애플리케이션.

## 시작하기

```bash
npm install
cp .env.example .env
npm run dev
```

브라우저에서 http://localhost:3000 을 열어주세요.

## 환경변수
- `ANTHROPIC_API_KEY` - 발표자료 AI 생성에 필요 (없어도 나머지 기능 동작)

## 데이터
- `data/worklog.db` 에 SQLite DB 자동 생성됩니다.
