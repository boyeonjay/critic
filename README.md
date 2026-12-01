# 시 비평

시를 올리면 AI와 다른 독자가 비평해 주는 서비스입니다.

- 시는 기본 비공개이며, 작성자가 공개한 시에만 다른 독자가 비평을 남길 수 있습니다.
- AI 비평은 시마다 하나씩 씁니다. 실패한 요청을 포함해 1인당 하루 3회, 서비스 전체 하루 50회까지 요청할 수 있습니다.
- 이메일 링크로 로그인합니다.

## 구성

Next.js, Supabase(로그인·DB), Vercel, Vercel AI Gateway

## 로컬 실행

Vercel 프로젝트와 Supabase를 연결한 뒤 실행합니다.

```bash
npm install
vercel env pull .env.local
npm run dev
```

| 환경 변수 | 용도 |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 주소 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` 또는 `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 공개 키 |
| `SUPABASE_SECRET_KEY` 또는 `SUPABASE_SERVICE_ROLE_KEY` | 서버 전용 비밀 키 |
| `AI_GATEWAY_MODEL` | 선택. AI 모델 변경 |

AI Gateway는 Vercel의 OIDC 토큰으로 인증합니다. 로컬에서 토큰이 만료되면 환경 변수를 다시 받으세요.

DB 구조와 접근 권한(RLS)은 `supabase/migrations/`에 있습니다.
Supabase Auth의 Redirect URLs에는 `<사이트 주소>/auth/callback`을 등록해야 합니다.
