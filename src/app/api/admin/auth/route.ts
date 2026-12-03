import { NextRequest, NextResponse } from 'next/server'

// 요청된 관리자 보안 비밀번호
const ADMIN_SECURITY_PASSWORD = 'rlchrydbrdnjs'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { password } = body

    if (!password) {
      return NextResponse.json({ error: '비밀번호를 입력해주세요.' }, { status: 400 })
    }

    if (password === ADMIN_SECURITY_PASSWORD) {
      const response = NextResponse.json({ success: true })
      // 브라우저 세션 동안 또는 8시간 동안 유효한 인증 쿠키 설정 (httpOnly, secure)
      response.cookies.set('admin_auth_passed', 'true', {
        path: '/',
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 8, // 8시간
      })
      return response
    }

    return NextResponse.json(
      { error: '비밀번호가 일치하지 않습니다.' },
      { status: 401 }
    )
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || '인증 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}
