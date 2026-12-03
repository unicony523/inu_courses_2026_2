import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const next = requestUrl.searchParams.get('next') || '/'

  // redirect 응답 객체를 먼저 생성하여 쿠키가 response 헤더에 확실히 실리도록 처리
  const redirectUrl = new URL(next, request.url)
  const response = NextResponse.redirect(redirectUrl)

  if (code) {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              request.cookies.set(name, value)
              response.cookies.set(name, value, options)
            })
          },
        },
      }
    )

    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error && data?.user) {
      try {
        const { createAdminClient } = await import('@/lib/supabase/admin')
        const adminSupabase = createAdminClient()
        const user = data.user
        const metadata = user.user_metadata || {}

        await adminSupabase.from('users').upsert(
          {
            id: user.id,
            email: user.email,
            full_name: metadata.full_name || metadata.name || '',
            avatar_url: metadata.avatar_url || metadata.picture || '',
            provider: user.app_metadata?.provider || 'google',
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        )
      } catch (upsertErr) {
        console.error('Failed to sync user in callback:', upsertErr)
      }
    } else if (error) {
      console.error('Exchange code error:', error.message)
    }
  }

  return response
}
