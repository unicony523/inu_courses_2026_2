import { createClient } from '@/lib/supabase/client'

export interface CreateOrderResult {
  success: boolean
  orderId?: string
  orderNo?: string
  totalCredits?: number
  totalPrice?: number
  itemCount?: number
  error?: string
}

export interface CancelOrderResult {
  success: boolean
  orderId?: string
  status?: string
  cancelledAt?: string
  error?: string
}

/**
 * 현재 사용자의 장바구니 항목들을 단일 트랜잭션으로 주문(수강신청)으로 변환
 * Supabase Postgres RPC: create_order_from_cart() 호출
 */
export async function createOrderFromCart(): Promise<CreateOrderResult> {
  const supabase = createClient()

  try {
    const { data, error } = await supabase.rpc('create_order_from_cart')

    if (error) {
      console.error('create_order_from_cart RPC Error:', error.message)
      return {
        success: false,
        error: error.message,
      }
    }

    const res = data as any

    return {
      success: true,
      orderId: res.order_id,
      orderNo: res.order_no,
      totalCredits: res.total_credits,
      totalPrice: res.total_price,
      itemCount: res.item_count,
    }
  } catch (err: any) {
    console.error('Unexpected error in createOrderFromCart:', err)
    return {
      success: false,
      error: err.message || '주문 처리 중 알 수 없는 오류가 발생했습니다.',
    }
  }
}

/**
 * 주문 취소 RPC 함수 cancel_order(p_order_id) 호출
 */
export async function cancelOrder(orderId: string): Promise<CancelOrderResult> {
  const supabase = createClient()

  try {
    const { data, error } = await supabase.rpc('cancel_order', {
      p_order_id: orderId,
    })

    if (error) {
      console.error('cancel_order RPC Error:', error.message)
      return {
        success: false,
        error: error.message,
      }
    }

    const res = data as any

    return {
      success: true,
      orderId: res.order_id,
      status: res.status,
      cancelledAt: res.cancelled_at,
    }
  } catch (err: any) {
    console.error('Unexpected error in cancelOrder:', err)
    return {
      success: false,
      error: err.message || '주문 취소 처리 중 알 수 없는 오류가 발생했습니다.',
    }
  }
}
