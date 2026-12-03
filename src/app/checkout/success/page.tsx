'use client'

import React, { useEffect, useState, useRef, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useCart } from '@/context/CartContext'

function CheckoutSuccessContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { refreshCart } = useCart()

  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [orderResult, setOrderResult] = useState<{
    orderId: string
    orderNo: string
    paymentMethod: string
    totalPrice: number
    approvedAt: string
  } | null>(null)

  // React StrictMode 등에서 중복 confirm 방지용 ref
  const isConfirmingRef = useRef(false)

  useEffect(() => {
    const paymentKey = searchParams.get('paymentKey')
    const orderId = searchParams.get('orderId')
    const amount = searchParams.get('amount')

    if (!paymentKey || !orderId || !amount) {
      setErrorMsg('결제 승인에 필요한 정보가 누락되었습니다.')
      setLoading(false)
      return
    }

    if (isConfirmingRef.current) return
    isConfirmingRef.current = true

    async function confirmPayment() {
      try {
        const res = await fetch('/api/payments/confirm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            paymentKey,
            orderId,
            amount: Number(amount),
          }),
        })

        const data = await res.json()

        if (!res.ok || !data.success) {
          throw new Error(data.message || data.error || '결제 승인 처리에 실패했습니다.')
        }

        setOrderResult({
          orderId: data.orderId,
          orderNo: data.orderNo,
          paymentMethod: data.paymentMethod,
          totalPrice: data.totalPrice,
          approvedAt: data.approvedAt,
        })

        // 장바구니 비우기 동기화
        await refreshCart()
      } catch (err: any) {
        console.error('Payment confirm error:', err)
        setErrorMsg(err.message || '결제 처리 중 오류가 발생했습니다.')
      } finally {
        setLoading(false)
      }
    }

    confirmPayment()
  }, [searchParams, refreshCart])

  return (
    <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 border border-zinc-200/80 shadow-xl text-center space-y-6 animate-in fade-in zoom-in-95 duration-200">
      {loading ? (
        <div className="py-12 flex flex-col items-center justify-center gap-4">
          <span className="w-10 h-10 border-4 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" />
          <h2 className="text-base font-bold text-zinc-900">결제 승인 진행 중...</h2>
          <p className="text-xs text-zinc-400">
            토스페이먼츠와 통신하여 결제 내역을 안전하게 확인하고 있습니다.
          </p>
        </div>
      ) : errorMsg ? (
        <div className="py-4 space-y-4">
          <div className="w-14 h-14 rounded-3xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
            <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-bold text-zinc-950">결제 처리에 실패했습니다</h2>
            <p className="text-xs text-red-500 mt-1.5 leading-relaxed font-medium">
              {errorMsg}
            </p>
          </div>

          <div className="pt-4 flex gap-2">
            <Link
              href="/checkout"
              className="flex-1 py-3 rounded-2xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-semibold transition-all"
            >
              결제창으로 돌아가기
            </Link>
            <Link
              href="/"
              className="flex-1 py-3 rounded-2xl bg-zinc-900 hover:bg-black text-white text-xs font-semibold transition-all"
            >
              홈으로 이동
            </Link>
          </div>
        </div>
      ) : (
        <div className="py-2 space-y-6">
          {/* 파란색 V 체크 아이콘 및 완료 안내 */}
          <div className="w-16 h-16 rounded-3xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto shadow-xs border border-blue-100">
            <svg className="w-9 h-9" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
            </svg>
          </div>

          <div>
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold border border-blue-200">
              결제 완료 (테스트 모드)
            </span>
            <h2 className="text-xl font-bold text-zinc-950 mt-2">수강신청 결제가 완료되었습니다!</h2>
            <p className="text-xs text-zinc-500 mt-1">
              테스트 환경으로 진행되어 실제 요금은 청구되지 않습니다.
            </p>
          </div>

          {/* 결제 정보 요약 */}
          {orderResult && (
            <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-200/80 text-left space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-zinc-500">주문 번호</span>
                <span className="font-mono font-bold text-zinc-900">{orderResult.orderNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">결제 수단</span>
                <span className="font-semibold text-zinc-800">{orderResult.paymentMethod}</span>
              </div>
              <div className="flex justify-between border-t border-zinc-200/60 pt-2">
                <span className="text-zinc-700 font-bold">결제 금액</span>
                <span className="font-mono font-extrabold text-blue-600 text-sm">
                  {orderResult.totalPrice.toLocaleString()}원
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2 pt-2">
            <Link
              href="/orders"
              className="w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-md active:scale-98 flex items-center justify-center gap-1.5"
            >
              <span>내 주문/수강 내역 확인하기</span>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            </Link>
            <Link
              href="/"
              className="w-full py-3 rounded-2xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-semibold transition-all"
            >
              강의 목록으로 가기
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}

export default function CheckoutSuccessPage() {
  return (
    <div className="min-h-screen bg-[#f4f5f7] flex items-center justify-center p-4 font-sans">
      <Suspense
        fallback={
          <div className="w-full max-w-md bg-white rounded-3xl p-8 border border-zinc-200 shadow-xl text-center">
            <div className="py-12 flex flex-col items-center justify-center gap-4">
              <span className="w-10 h-10 border-4 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" />
              <h2 className="text-base font-bold text-zinc-900">결제 정보 확인 중...</h2>
            </div>
          </div>
        }
      >
        <CheckoutSuccessContent />
      </Suspense>
    </div>
  )
}
