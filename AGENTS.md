<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Supabase 데이터베이스 규칙 (Database & Table Guidelines)

앞으로 테이블을 생성하거나 마이그레이션/액세스할 때는 항상 아래 규칙을 반드시 준수합니다:

1. **명시적 권한 부여 (GRANT)**:
   - `anon` 및 `authenticated` 역할(Role)이 PostgREST API를 통해 테이블에 접근할 수 있도록 명시적인 `GRANT` SQL 문(`SELECT`, `INSERT`, `UPDATE`, `DELETE` 등 필요 권한)을 반드시 포함합니다.
   ```sql
   GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE <table_name> TO anon, authenticated;
   -- 시퀀스가 필요한 경우 (SERIAL/BIGSERIAL/IDENTITY)
   -- GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
   ```

2. **RLS(Row Level Security) 활성화 및 정책(Policy) 작성**:
   - 테이블 생성 시 반드시 RLS를 활성화합니다.
     ```sql
     ALTER TABLE <table_name> ENABLE ROW LEVEL SECURITY;
     ```
   - 기본적으로 인증된 사용자(`authenticated`)만 읽고 쓸 수 있도록 RLS Policy를 함께 작성합니다.
     ```sql
     -- 예: 인증된 사용자 전체 또는 본인 데이터만 접근 정책
     CREATE POLICY "Allow authenticated read and write"
       ON <table_name>
       FOR ALL
       TO authenticated
       USING (true)
       WITH CHECK (true);
     ```
     *(필요에 따라 `auth.uid() = user_id` 등 세부 정책 적용)*

