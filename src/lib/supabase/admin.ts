import 'server-only'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'

/**
 * Supabase 관리자 클라이언트 (SUPABASE_SERVICE_ROLE_KEY 사용)
 * 
 * - RLS(Row Level Security)를 우회하여 서버 내부(Route Handler, Server Actions)에서만 안전하게 실행됩니다.
 * - 클라이언트(브라우저)에서 import를 시도할 경우 'server-only' 패키지에 의해 빌드 타임에 차단됩니다.
 */
export function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL 환경 변수가 설정되지 않았습니다.')
  }

  if (!serviceRoleKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY 환경 변수가 설정되지 않았습니다.')
  }

  return createSupabaseClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  })
}
