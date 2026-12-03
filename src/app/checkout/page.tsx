'use client'

import React, { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { loadTossPayments, TossPaymentsWidgets, clearTossPayments } from '@tosspayments/tosspayments-sdk'
import { useAuth } from '@/context/AuthContext'
import { useCart } from '@/context/CartContext'
import { useToast } from '@/context/ToastContext'

interface PendingOrderData {
  id: string
  order_no: string
  order_name: string
  total_credits: number
  total_price: number
  item_count: number
  status: string
}

export default function CheckoutPage() {
  const router = useRouter()
  const { user, profile, loading: authLoading } = useAuth()
  const { cartItems, totalCredits, totalPrice, cartCount, loading: cartLoading } = useCart()
  const { showToast } = useToast()

  const [order, setOrder] = useState<PendingOrderData | null>(null)
  const [initLoading, setInitLoading] = useState(true)
  const [paying, setPaying] = useState(false)
  const [widgetReady, setWidgetReady] = useState(false)

  const widgetsRef = useRef<TossPaymentsWidgets | null>(null)
  const isMountedRef = useRef(false)

  // 1. 비로그인 또는 장바구니 빈 경우 메인 리다이렉트
  useEffect(() => {
    if (authLoading || cartLoading) return

    if (!user) {
      showToast('로그인이 필요한 페이지입니다.', 'info')
      router.replace('/')
      return
    }

    if (cartItems.length === 0 && !order) {
      showToast('장바구니가 비어 있습니다.', 'info')
      router.replace('/')
      return
    }
  }, [user, authLoading, cartLoading, cartItems.length, order, router, showToast])

  // 2. 컴포넌트 마운트 및 뒤로가기/재방문 시에도 항상 깨끗하게 토스 위젯 초기화
  useEffect(() => {
    if (authLoading || cartLoading || !user || cartItems.length === 0) return

    let isCancelled = false
    isMountedRef.current = true

    async function initPendingOrderAndToss() {
      try {
        setInitLoading(true)

        // (1) 이전 위젯 캐시 정리 및 컨테이너 내부 정리
        try {
          clearTossPayments()
        } catch (e) {
          // ignore
        }

        const methodEl = document.getElementById('payment-method')
        const agreementEl = document.getElementById('agreement')
        if (methodEl) methodEl.innerHTML = ''
        if (agreementEl) agreementEl.innerHTML = ''

        // (2) /api/orders/pending 호출하여 pending 주문 생성 및 order_items 스냅샷 저장
        const res = await fetch('/api/orders/pending', {
          method: 'POST',
        })
        const data = await res.json()

        if (isCancelled) return

        if (!res.ok || !data.success) {
          throw new Error(data.error || '주문 생성에 실패했습니다.')
        }

        const pendingOrder = data.order as PendingOrderData
        setOrder(pendingOrder)

        // (3) 토스페이먼츠 SDK 초기화
        const clientKey = process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY
        if (!clientKey) {
          throw new Error('NEXT_PUBLIC_TOSS_CLIENT_KEY가 설정되지 않았습니다.')
        }

        const tossPayments = await loadTossPayments(clientKey)
        if (isCancelled) return

        const customerKey = user?.id || 'anonymous_customer'
        const widgets = tossPayments.widgets({
          customerKey,
        })
        widgetsRef.current = widgets

        // (4) 금액 설정
        await widgets.setAmount({
          currency: 'KRW',
          value: pendingOrder.total_price,
        })
        if (isCancelled) return

        // (5) 결제수단 및 약관 위젯 렌더링
        await widgets.renderPaymentMethods({
          selector: '#payment-method',
          variantKey: 'DEFAULT',
        })
        if (isCancelled) return

        await widgets.renderAgreement({
          selector: '#agreement',
          variantKey: 'AGREEMENT',
        })
        if (isCancelled) return

        setWidgetReady(true)
      } catch (err: any) {
        if (!isCancelled) {
          console.error('Checkout init error:', err)
          showToast(err.message || '결제 화면 초기화 중 오류가 발생했습니다.', 'error')
        }
      } finally {
        if (!isCancelled) {
          setInitLoading(false)
        }
      }
    }

    initPendingOrderAndToss()

    return () => {
      isCancelled = true
      isMountedRef.current = false
      try {
        clearTossPayments()
      } catch (e) {}
    }
  }, [authLoading, cartLoading, user?.id, cartItems.length])

  // 3. '결제하기' 버튼 클릭 핸들러
  const handlePayment = async () => {
    if (!order || !widgetsRef.current || paying || !widgetReady) return

    setPaying(true)
    try {
      const origin = window.location.origin
      const customerEmail = profile?.email || user?.email || 'customer@example.com'
      const customerName = profile?.full_name || user?.user_metadata?.full_name || '수강신청자'

      await widgetsRef.current.requestPayment({
        orderId: order.id,
        orderName: order.order_name,
        customerEmail,
        customerName,
        successUrl: `${origin}/checkout/success`,
        failUrl: `${origin}/checkout/fail`,
      })
    } catch (err: any) {
      // 1. 카드/결제수단 미선택 등 사용자가 선택을 누락한 경우 토스트로 친절하게 안내
      if (err?.message?.includes('카드 결제 정보를 선택') || err?.message?.includes('결제 정보를 선택') || err?.code === 'NEED_CARD_PAYMENT_INFO') {
        showToast('카드 결제 정보를 선택해주세요.', 'info')
        setPaying(false)
        return
      }

      // 2. 사용자가 토스 결제창을 닫거나 취소한 정상적인 동작일 때는 콘솔 에러 및 에러 토스트를 띄우지 않음
      const isUserCancel =
        err?.code === 'USER_CANCEL' ||
        err?.message?.includes('취소') ||
        err?.message?.includes('USER_CANCEL')

      if (!isUserCancel) {
        showToast(err.message || '결제 진행 중 오류가 발생했습니다.', 'error')
      }
      setPaying(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f5f7] p-4 md:p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* 상단 네비게이션 헤더 */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2 text-zinc-600 hover:text-zinc-950 transition-colors text-xs font-semibold"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span>메인으로 돌아가기</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
            <span className="text-xs font-semibold text-zinc-700">안전 결제</span>
          </div>
        </div>

        {/* 메인 결제 레이아웃: 왼쪽(2/3 결제위젯) + 오른쪽(1/3 sticky 주문요약) */}
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* 왼쪽 2/3: 토스 결제위젯 컨테이너 */}
          <div className="w-full lg:w-2/3 flex flex-col gap-5">
            <div className="bg-white rounded-3xl p-6 md:p-8 border border-zinc-200/80 shadow-sm relative min-h-[460px]">
              <h1 className="text-xl font-bold text-zinc-950 tracking-tight mb-2">
                주문 및 결제하기
              </h1>
              <p className="text-xs text-zinc-400 mb-6">
                원하시는 결제 수단을 선택하고 약관에 동의하신 후 결제를 완료해 주세요.
              </p>

              {/* 위젯 준비 전 로딩 안내 */}
              {initLoading && !widgetReady && (
                <div className="w-full h-48 flex flex-col items-center justify-center gap-3 bg-zinc-50/70 rounded-2xl border border-dashed border-zinc-200 mb-4">
                  <div className="w-8 h-8 border-3 border-zinc-300 border-t-[#171717] rounded-full animate-spin" />
                  <p className="text-xs font-medium text-zinc-500">
                    토스페이먼츠 결제위젯을 불러오는 중입니다...
                  </p>
                </div>
              )}

              {/* 토스 결제수단 UI가 렌더링될 실제 DOM */}
              <div
                id="payment-method"
                className="w-full min-h-[280px]"
              />

              {/* 토스 약관 동의 UI가 렌더링될 실제 DOM */}
              <div
                id="agreement"
                className="w-full mt-4"
              />
            </div>
          </div>

          {/* 오른쪽 1/3: 주문 요약 (sticky) */}
          <div className="w-full lg:w-1/3 sticky top-6 flex flex-col gap-4">
            <div className="bg-white rounded-3xl p-6 border border-zinc-200/80 shadow-sm space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-zinc-100">
                <h2 className="text-sm font-bold text-zinc-900">신청 교과목 요약</h2>
                <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full">
                  총 {cartCount}과목
                </span>
              </div>

              {/* 담긴 교과목 리스트 */}
              <div className="max-h-72 overflow-y-auto space-y-3 pr-1 scrollbar-thin">
                {cartItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-2xl bg-zinc-50 border border-zinc-100 flex flex-col gap-1 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-zinc-900 truncate">
                        {item.course['교과목명']}
                      </span>
                      <span className="font-bold text-blue-600 shrink-0 ml-2">
                        {Number(item.course['수강가격'] || 0).toLocaleString()}원
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-zinc-400">
                      <span>{item.course['담당교수'] || '교수 미정'}</span>
                      <span>{item.course['학점']}학점</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* 금액 및 학점 합계 */}
              <div className="pt-4 border-t border-zinc-100 space-y-2.5 text-xs">
                <div className="flex items-center justify-between text-zinc-500">
                  <span>총 신청 학점</span>
                  <span className="font-semibold text-zinc-800">{totalCredits}학점</span>
                </div>
                <div className="flex items-center justify-between text-zinc-500">
                  <span>주문명</span>
                  <span className="font-medium text-zinc-700 max-w-[180px] truncate">
                    {order?.order_name || '수강신청'}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-zinc-200/60">
                  <span className="text-sm font-bold text-zinc-950">총 결제금액</span>
                  <span className="text-xl font-extrabold text-blue-600">
                    {totalPrice.toLocaleString()}원
                  </span>
                </div>
              </div>

              {/* 결제하기 액션 버튼 */}
              <button
                type="button"
                onClick={handlePayment}
                disabled={paying || !widgetReady}
                className="w-full py-3.5 px-4 rounded-2xl bg-[#171717] hover:bg-black text-white text-sm font-bold transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99]"
              >
                {paying ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>결제 처리 중...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>{totalPrice.toLocaleString()}원 결제하기</span>
                  </>
                )}
              </button>

              <p className="text-[11px] text-zinc-400 text-center leading-relaxed">
                토스페이먼츠의 안전 결제 시스템을 통해 보호됩니다.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
