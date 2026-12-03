import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function PATCH(req: NextRequest) {
  try {
    // 1. 로그인 사용자 확인 및 관리자 권한(is_admin) 검증
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: '로그인이 필요한 작업입니다.' }, { status: 401 })
    }

    const { data: dbUser } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .maybeSingle()

    if (!dbUser || dbUser.role !== 'admin') {
      return NextResponse.json({ error: '관리자 권한이 필요합니다.' }, { status: 403 })
    }

    const body = await req.json()
    const { targetUserId, role } = body

    if (!targetUserId) {
      return NextResponse.json({ error: '대상 회원 ID가 필요합니다.' }, { status: 400 })
    }

    if (!role || (role !== 'user' && role !== 'admin')) {
      return NextResponse.json({ error: "권한은 'user' 또는 'admin'이어야 합니다." }, { status: 400 })
    }

    // 본인 계정의 권한은 변경 불가
    if (targetUserId === user.id) {
      return NextResponse.json({ error: '본인 계정의 권한은 변경할 수 없습니다.' }, { status: 400 })
    }

    // 2. 관리자 클라이언트로 target user의 role 변경
    const admin = createAdminClient()
    const { data: updatedUser, error: updateError } = await admin
      .from('users')
      .update({
        role,
        updated_at: new Date().toISOString(),
      })
      .eq('id', targetUserId)
      .select()
      .single()

    if (updateError) {
      console.error('Error updating user role:', updateError)
      return NextResponse.json({ error: '권한 변경에 실패했습니다.' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      user: updatedUser,
    })
  } catch (err: any) {
    console.error('Unexpected error in PATCH /api/admin/users/role:', err)
    return NextResponse.json(
      { error: err.message || '서버 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}
