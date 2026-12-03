'use client'

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react'
import { Course } from '@/types/course'
import { useAuth } from '@/context/AuthContext'
import { createClient } from '@/lib/supabase/client'
import {
  parseSchedule,
  isSlotsOverlapping,
  MAX_ALLOWED_CREDITS,
  TimeSlot,
} from '@/lib/utils/schedule'

export interface CartItemWithCourse {
  id: string
  user_id: string
  course_id: number
  created_at: string
  course: Course
}

export interface ConflictInfo {
  targetCourse: Course
  conflictingCourse: Course
}

interface AddToCartResult {
  success: boolean
  requireLogin?: boolean
  alreadyInCart?: boolean
  exceedCredits?: boolean
  timeConflict?: boolean
  conflictCourse?: Course
  error?: string
}

interface CartContextType {
  cartItems: CartItemWithCourse[]
  loading: boolean
  addToCart: (courseOrId: number | Course) => Promise<AddToCartResult>
  removeFromCart: (courseId: number) => Promise<boolean>
  clearCart: () => Promise<boolean>
  isInCart: (courseId: number) => boolean
  cartCount: number
  totalCount: number
  totalCredits: number
  totalPrice: number
  items: CartItemWithCourse[]
  refreshCart: () => Promise<void>
  isLoginModalOpen: boolean
  openLoginModal: () => void
  closeLoginModal: () => void
  conflictModalInfo: ConflictInfo | null
  closeConflictModal: () => void
  conflictingCourseIds: Set<number> // 장바구니 내부에서 서로 시간이 겹치는 교과목 ID Set
  maxCredits: number
}

const CartContext = createContext<CartContextType>({
  cartItems: [],
  loading: false,
  addToCart: async () => ({ success: false }),
  removeFromCart: async () => false,
  clearCart: async () => false,
  isInCart: () => false,
  cartCount: 0,
  totalCount: 0,
  totalCredits: 0,
  totalPrice: 0,
  items: [],
  refreshCart: async () => {},
  isLoginModalOpen: false,
  openLoginModal: () => {},
  closeLoginModal: () => {},
  conflictModalInfo: null,
  closeConflictModal: () => {},
  conflictingCourseIds: new Set(),
  maxCredits: MAX_ALLOWED_CREDITS,
})

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const [cartItems, setCartItems] = useState<CartItemWithCourse[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false)
  const [conflictModalInfo, setConflictModalInfo] = useState<ConflictInfo | null>(null)

  const supabase = createClient()

  // 1. 장바구니 목록 불러오기
  const fetchCartItems = useCallback(async () => {
    if (!user) {
      setCartItems([])
      return
    }

    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('cart_items')
        .select(`
          id,
          user_id,
          course_id,
          created_at,
          courses (*)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Failed to fetch cart items:', error.message)
        return
      }

      const formattedItems: CartItemWithCourse[] = (data || [])
        .filter((item: any) => item.courses != null)
        .map((item: any) => ({
          id: item.id,
          user_id: item.user_id,
          course_id: item.course_id,
          created_at: item.created_at,
          course: item.courses as Course,
        }))

      setCartItems(formattedItems)
    } catch (err) {
      console.error('Error in fetchCartItems:', err)
    } finally {
      setLoading(false)
    }
  }, [user, supabase])

  useEffect(() => {
    if (user) {
      fetchCartItems()
    } else {
      setCartItems([])
    }
  }, [user, fetchCartItems])

  const isInCart = useCallback(
    (courseId: number): boolean => {
      return cartItems.some((item) => item.course_id === courseId)
    },
    [cartItems]
  )

  // 총 학점 계산
  const totalCredits = useMemo(
    () => cartItems.reduce((acc, curr) => acc + (curr.course?.학점 || 0), 0),
    [cartItems]
  )

  const totalPrice = useMemo(
    () => cartItems.reduce((acc, curr) => acc + (curr.course?.수강가격 || 0), 0),
    [cartItems]
  )

  // 장바구니 내부에서 서로 시간이 겹치는 교과목 ID Set 계산 (패널에서 빨간색 표시용)
  const conflictingCourseIds = useMemo(() => {
    const conflictSet = new Set<number>()
    const parsedList = cartItems.map((item) => ({
      courseId: item.course.순번,
      slots: parseSchedule(item.course['시간표(시간)'] || item.course['시간표(교시)']),
    }))

    for (let i = 0; i < parsedList.length; i++) {
      for (let j = i + 1; j < parsedList.length; j++) {
        if (isSlotsOverlapping(parsedList[i].slots, parsedList[j].slots)) {
          conflictSet.add(parsedList[i].courseId)
          conflictSet.add(parsedList[j].courseId)
        }
      }
    }
    return conflictSet
  }, [cartItems])

  // 2. 장바구니 담기 (학점 한도 및 시간표 중복 검사 포함)
  const addToCart = async (courseOrId: number | Course): Promise<AddToCartResult> => {
    if (!user) {
      setIsLoginModalOpen(true)
      return { success: false, requireLogin: true }
    }

    // course 객체 확보
    let targetCourse: Course | null = null
    let courseId: number

    if (typeof courseOrId === 'number') {
      courseId = courseOrId
      const { data } = await supabase.from('courses').select('*').eq('순번', courseId).single()
      targetCourse = data as Course
    } else {
      courseId = courseOrId.순번
      targetCourse = courseOrId
    }

    if (!targetCourse) {
      return { success: false, error: '교과목 정보를 찾을 수 없습니다.' }
    }

    if (isInCart(courseId)) {
      return { success: false, alreadyInCart: true }
    }

    // (1) 학점 검사: 총 학점 + 새 과목 학점이 18학점 초과 시 담지 않음
    const newCredits = totalCredits + (targetCourse.학점 || 0)
    if (newCredits > MAX_ALLOWED_CREDITS) {
      return {
        success: false,
        exceedCredits: true,
        error: `최대 수강 가능 학점(${MAX_ALLOWED_CREDITS}학점)을 초과합니다. (현재: ${totalCredits}학점, 신청: ${targetCourse.학점}학점)`,
      }
    }

    // (2) 시간표 중복 검사: 이미 담긴 교과목들과 시간 충돌 여부 확인
    const targetSlots: TimeSlot[] = parseSchedule(
      targetCourse['시간표(시간)'] || targetCourse['시간표(교시)']
    )

    if (targetSlots.length > 0) {
      for (const item of cartItems) {
        const existingSlots = parseSchedule(
          item.course['시간표(시간)'] || item.course['시간표(교시)']
        )
        if (isSlotsOverlapping(targetSlots, existingSlots)) {
          // 충돌 발생: 확인 팝업 모달 띄우기
          setConflictModalInfo({
            targetCourse,
            conflictingCourse: item.course,
          })
          return {
            success: false,
            timeConflict: true,
            conflictCourse: item.course,
          }
        }
      }
    }

    // (3) Supabase DB Insert
    try {
      const { error } = await supabase.from('cart_items').insert({
        user_id: user.id,
        course_id: courseId,
      })

      if (error) {
        console.error('Failed to add to cart:', error.message)
        return { success: false, error: error.message }
      }

      await fetchCartItems()
      return { success: true }
    } catch (err: any) {
      console.error('Error adding to cart:', err)
      return { success: false, error: err.message || '오류가 발생했습니다.' }
    }
  }

  // 3. 삭제
  const removeFromCart = async (courseId: number): Promise<boolean> => {
    if (!user) return false

    try {
      const { error } = await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', user.id)
        .eq('course_id', courseId)

      if (error) {
        console.error('Failed to remove from cart:', error.message)
        return false
      }

      setCartItems((prev) => prev.filter((item) => item.course_id !== courseId))
      return true
    } catch (err) {
      console.error('Error removing from cart:', err)
      return false
    }
  }

  // 4. 전체 비우기
  const clearCart = async (): Promise<boolean> => {
    if (!user) return false

    try {
      const { error } = await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', user.id)

      if (error) {
        console.error('Failed to clear cart:', error.message)
        return false
      }

      setCartItems([])
      return true
    } catch (err) {
      console.error('Error clearing cart:', err)
      return false
    }
  }

  const cartCount = cartItems.length

  return (
    <CartContext.Provider
      value={{
        cartItems,
        loading,
        addToCart,
        removeFromCart,
        clearCart,
        isInCart,
        cartCount,
        totalCount: cartCount,
        totalCredits,
        totalPrice,
        items: cartItems,
        refreshCart: fetchCartItems,
        isLoginModalOpen,
        openLoginModal: () => setIsLoginModalOpen(true),
        closeLoginModal: () => setIsLoginModalOpen(false),
        conflictModalInfo,
        closeConflictModal: () => setConflictModalInfo(null),
        conflictingCourseIds,
        maxCredits: MAX_ALLOWED_CREDITS,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return context
}
