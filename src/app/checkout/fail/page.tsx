'use client'

import React, { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'

function CheckoutFailContent() {
  const searchParams = useSearchParams()
  const code = searchParams.get('code') || 'PAYMENT_FAILED'
  const message = searchParams.get('message') || '결제 진행 중 오류가 발생했습니다.'

  return (
    <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 border border-zinc-200/80 shadow-xl text-center space-y-6 animate-in fade-in zoom-in-95 duration-200">
      <div className="w-16 h-16 rounded-3xl bg-red-100 text-red-600 flex items-center justify-center mx-auto shadow-xs">
        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </div>

      <div>
        <span className="px-2.5 py-0.5 rounded-full bg-red-50 text-red-700 text-[11px] font-bold border border-red-200">
          결제 승인 실패
        </span>
        <h2 className="text-xl font-bold text-zinc-950 mt-2">결제가 완료되지 않았습니다</h2>
        <p className="text-xs text-zinc-500 mt-1">
          결제 도중 오류가 발생했거나 승인이 취소되었습니다.
        </p>
      </div>

      <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-200/80 text-left space-y-1.5 text-xs">
        <div className="flex justify-between">
          <span className="text-zinc-500">오류 코드</span>
          <span className="font-mono font-bold text-zinc-800">{code}</span>
        </div>
        <div className="flex flex-col gap-0.5 pt-1">
          <span className="text-zinc-500">사유</span>
          <span className="text-zinc-700 font-medium">{message}</span>
        </div>
      </div>

      <div className="flex flex-col gap-2 pt-2">
        <Link
          href="/checkout"
          className="w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-md active:scale-98"
        >
          다시 결제 시도하기
        </Link>
        <Link
          href="/"
          className="w-full py-3 rounded-2xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-semibold transition-all"
        >
          강의 목록으로 가기
        </Link>
      </div>
    </div>
  )
}

export default function CheckoutFailPage() {
  return (
    <div className="min-h-screen bg-[#f4f5f7] flex items-center justify-center p-4 font-sans">
      <Suspense
        fallback={
          <div className="w-full max-w-md bg-white rounded-3xl p-8 border border-zinc-200 shadow-xl text-center">
            <div className="py-12 flex flex-col items-center justify-center gap-4">
              <span className="w-10 h-10 border-4 border-red-500/30 border-t-red-500 rounded-full animate-spin" />
              <h2 className="text-base font-bold text-zinc-900">결제 정보 확인 중...</h2>
            </div>
          </div>
        }
      >
        <CheckoutFailContent />
      </Suspense>
    </div>
  )
}
