'use client'

import React, { useState, useEffect } from 'react'
import { Course } from '@/types/course'
import { COURSE_MENU_DATA } from '@/constants/courseMenu'

interface CourseFormModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: (course: Course, isEdit: boolean) => void
  courseToEdit?: Course | null
}

export default function CourseFormModal({
  isOpen,
  onClose,
  onSuccess,
  courseToEdit,
}: CourseFormModalProps) {
  const isEdit = !!courseToEdit

  // 폼 상태
  const [category, setCategory] = useState('')
  const [subCategory, setSubCategory] = useState('')
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [nameEng, setNameEng] = useState('')
  const [professor, setProfessor] = useState('')
  const [classroom, setClassroom] = useState('')
  const [schedulePeriod, setSchedulePeriod] = useState('')
  const [scheduleTime, setScheduleTime] = useState('')
  const [periodType, setPeriodType] = useState('50분(표준)')
  const [credits, setCredits] = useState<number | ''>(3)
  const [unitPrice, setUnitPrice] = useState<number | ''>(50000)
  const [hours, setHours] = useState<number | ''>(3)
  const [theory, setTheory] = useState<number | ''>(3)
  const [practice, setPractice] = useState<number | ''>(0)
  const [capacity, setCapacity] = useState<number | ''>(45)
  const [courseDiv, setCourseDiv] = useState('일반과목')
  const [courseType, setCourseType] = useState('강의(이론)')
  const [grading, setGrading] = useState('상대평가')
  const [language, setLanguage] = useState('N')

  // 인라인 유효성 검사 에러 상태
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  // 수강가격 = 학점 × 학점당 단가 (자동 계산)
  const calculatedPrice =
    typeof credits === 'number' && typeof unitPrice === 'number'
      ? credits * unitPrice
      : 0

  // 이수영역 옵션
  const currentCategoryData = COURSE_MENU_DATA.find((item) => item.category === category)
  const subCategoryOptions = currentCategoryData?.subCategories || []

  // 수정 모드일 때 초기값 채우기
  useEffect(() => {
    if (courseToEdit) {
      setCategory(courseToEdit['이수구분'] || '')
      setSubCategory(courseToEdit['이수영역'] || '')
      setCode(courseToEdit['학수번호'] || '')
      setName(courseToEdit['교과목명'] || '')
      setNameEng(courseToEdit['교과목명(영문)'] || '')
      setProfessor(courseToEdit['담당교수'] || '')
      setClassroom(courseToEdit['강의실'] || '')
      setSchedulePeriod(courseToEdit['시간표(교시)'] || '')
      setScheduleTime(courseToEdit['시간표(시간)'] || '')
      setPeriodType(courseToEdit['교시유형'] || '50분(표준)')
      setCredits(courseToEdit['학점'] ?? 3)
      setUnitPrice(courseToEdit['단가'] ?? 50000)
      setHours(courseToEdit['시수'] ?? 3)
      setTheory(courseToEdit['이론'] ?? 3)
      setPractice(courseToEdit['실습'] ?? 0)
      setCapacity(courseToEdit['정원'] ?? 45)
      setCourseDiv(courseToEdit['수업구분'] || '일반과목')
      setCourseType(courseToEdit['수업유형'] || '강의(이론)')
      setGrading(courseToEdit['성적평가'] || '상대평가')
      setLanguage(courseToEdit['원어강의'] || 'N')
    } else {
      setCategory('기초교양')
      setSubCategory('학문의기초')
      setCode('')
      setName('')
      setNameEng('')
      setProfessor('')
      setClassroom('')
      setSchedulePeriod('')
      setScheduleTime('')
      setPeriodType('50분(표준)')
      setCredits(3)
      setUnitPrice(50000)
      setHours(3)
      setTheory(3)
      setPractice(0)
      setCapacity(45)
      setCourseDiv('일반과목')
      setCourseType('강의(이론)')
      setGrading('상대평가')
      setLanguage('N')
    }
    setErrors({})
  }, [courseToEdit, isOpen])

  // ESC 키 닫기
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'hidden'
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  // 필수값 검증
  const validate = () => {
    const newErrors: Record<string, string> = {}
    if (!category) newErrors.category = '이수구분을 선택해주세요.'
    if (!subCategory) newErrors.subCategory = '이수영역을 선택해주세요.'
    if (!name.trim()) newErrors.name = '교과목명을 입력해주세요.'
    if (credits === '' || Number(credits) <= 0) newErrors.credits = '1 이상의 학점을 입력해주세요.'
    if (unitPrice === '' || Number(unitPrice) < 0) newErrors.unitPrice = '0 이상의 단가를 입력해주세요.'
    if (capacity !== '' && Number(capacity) < 0) newErrors.capacity = '0 이상의 정원을 입력해주세요.'

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate() || submitting) return

    setSubmitting(true)
    try {
      const payload = {
        순번: courseToEdit?.순번,
        이수구분: category,
        이수영역: subCategory,
        학수번호: code.trim(),
        교과목명: name.trim(),
        '교과목명(영문)': nameEng.trim(),
        담당교수: professor.trim(),
        강의실: classroom.trim(),
        '시간표(교시)': schedulePeriod.trim(),
        '시간표(시간)': scheduleTime.trim(),
        교시유형: periodType,
        학점: Number(credits),
        단가: Number(unitPrice),
        수강가격: calculatedPrice,
        시수: hours !== '' ? Number(hours) : Number(credits),
        이론: theory !== '' ? Number(theory) : Number(credits),
        실습: practice !== '' ? Number(practice) : 0,
        정원: capacity !== '' ? Number(capacity) : null,
        수업구분: courseDiv,
        수업유형: courseType,
        성적평가: grading,
        원어강의: language,
      }

      const res = await fetch('/api/admin/courses', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || '저장 중 오류가 발생했습니다.')
      }

      onSuccess(data.course, isEdit)
      onClose()
    } catch (err: any) {
      alert(err.message || '저장 실패')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* 딤 배경 */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* 모달 창 */}
      <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-zinc-200 overflow-hidden z-10 flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-150">
        {/* 상단 헤더 */}
        <div className="p-6 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#171717] text-white flex items-center justify-center shadow-xs">
              <svg className="w-5 h-5 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-bold text-zinc-950 tracking-tight">
                {isEdit ? '교과목 정보 수정' : '신규 교과목 등록'}
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                {isEdit ? `[${courseToEdit?.교과목명}]의 강의 정보를 수정합니다.` : '새로운 수강 교과목 정보를 입력해 등록합니다.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 rounded-xl transition-colors cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* 폼 본문 (스크롤) */}
        <form onSubmit={handleSubmit} className="p-6 md:p-8 overflow-y-auto space-y-6 text-xs">
          {/* 1. 기본 분류 및 교과목명 */}
          <div className="space-y-4">
            <h3 className="font-bold text-zinc-900 border-b pb-2 flex items-center gap-1.5 text-xs uppercase tracking-wider">
              <span>기본 정보</span>
              <span className="text-red-500 font-bold">*</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* 이수구분 셀렉트 */}
              <div>
                <label className="block font-semibold text-zinc-700 mb-1.5">
                  이수구분 <span className="text-red-500">*</span>
                </label>
                <select
                  value={category}
                  onChange={(e) => {
                    const newCat = e.target.value
                    setCategory(newCat)
                    const data = COURSE_MENU_DATA.find((m) => m.category === newCat)
                    setSubCategory(data?.subCategories[0] || '')
                  }}
                  className="w-full h-10 px-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600"
                >
                  {COURSE_MENU_DATA.map((item) => (
                    <option key={item.id} value={item.category}>
                      {item.category}
                    </option>
                  ))}
                </select>
                {errors.category && <p className="text-red-500 text-[11px] mt-1">{errors.category}</p>}
              </div>

              {/* 이수영역 셀렉트 */}
              <div>
                <label className="block font-semibold text-zinc-700 mb-1.5">
                  이수영역 <span className="text-red-500">*</span>
                </label>
                <select
                  value={subCategory}
                  onChange={(e) => setSubCategory(e.target.value)}
                  className="w-full h-10 px-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600"
                >
                  {subCategoryOptions.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
                {errors.subCategory && <p className="text-red-500 text-[11px] mt-1">{errors.subCategory}</p>}
              </div>

              {/* 교과목명 */}
              <div>
                <label className="block font-semibold text-zinc-700 mb-1.5">
                  교과목명 (국문) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="예: 미학의이해"
                  className="w-full h-10 px-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600"
                />
                {errors.name && <p className="text-red-500 text-[11px] mt-1">{errors.name}</p>}
              </div>

              {/* 교과목명(영문) */}
              <div>
                <label className="block font-semibold text-zinc-700 mb-1.5">
                  교과목명 (영문)
                </label>
                <input
                  type="text"
                  value={nameEng}
                  onChange={(e) => setNameEng(e.target.value)}
                  placeholder="예: INTRODUCTION TO AESTHETICS"
                  className="w-full h-10 px-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600"
                />
              </div>

              {/* 학수번호 */}
              <div>
                <label className="block font-semibold text-zinc-700 mb-1.5">
                  학수번호
                </label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="예: 0002644002"
                  className="w-full h-10 px-3 bg-zinc-50 border border-zinc-200 rounded-xl font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600"
                />
              </div>

              {/* 담당교수 */}
              <div>
                <label className="block font-semibold text-zinc-700 mb-1.5">
                  담당교수
                </label>
                <input
                  type="text"
                  value={professor}
                  onChange={(e) => setProfessor(e.target.value)}
                  placeholder="예: 윤영규"
                  className="w-full h-10 px-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600"
                />
              </div>
            </div>
          </div>

          {/* 2. 학점, 단가, 수강가격 & 정원 */}
          <div className="space-y-4">
            <h3 className="font-bold text-zinc-900 border-b pb-2 text-xs uppercase tracking-wider">
              학점 및 수강료 산정
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              {/* 학점 */}
              <div>
                <label className="block font-semibold text-zinc-700 mb-1.5">
                  학점 <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  max="18"
                  value={credits}
                  onChange={(e) => setCredits(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full h-10 px-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600 font-bold text-emerald-600"
                />
                {errors.credits && <p className="text-red-500 text-[11px] mt-1">{errors.credits}</p>}
              </div>

              {/* 학점당 단가 */}
              <div>
                <label className="block font-semibold text-zinc-700 mb-1.5">
                  학점당 단가 (원) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full h-10 px-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600 font-mono"
                />
                {errors.unitPrice && <p className="text-red-500 text-[11px] mt-1">{errors.unitPrice}</p>}
              </div>

              {/* 수강가격 (학점 × 단가 자동 계산, 읽기 전용) */}
              <div>
                <label className="block font-semibold text-zinc-700 mb-1.5">
                  수강가격 (자동 계산)
                </label>
                <div className="w-full h-10 px-3 bg-zinc-100/80 border border-zinc-200 rounded-xl flex items-center font-bold text-blue-600 font-mono">
                  {calculatedPrice.toLocaleString()}원
                </div>
              </div>

              {/* 정원 */}
              <div>
                <label className="block font-semibold text-zinc-700 mb-1.5">
                  정원 (명)
                </label>
                <input
                  type="number"
                  min="0"
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full h-10 px-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600"
                />
              </div>
            </div>
          </div>

          {/* 3. 강의실 및 시간표 */}
          <div className="space-y-4">
            <h3 className="font-bold text-zinc-900 border-b pb-2 text-xs uppercase tracking-wider">
              강의실 및 시간표
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold text-zinc-700 mb-1.5">강의실</label>
                <input
                  type="text"
                  value={classroom}
                  onChange={(e) => setClassroom(e.target.value)}
                  placeholder="예: 12-203"
                  className="w-full h-10 px-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-zinc-700 mb-1.5">시간표 (시간)</label>
                <input
                  type="text"
                  value={scheduleTime}
                  onChange={(e) => setScheduleTime(e.target.value)}
                  placeholder="예: [12-203:수(14:00~14:50)]"
                  className="w-full h-10 px-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-zinc-700 mb-1.5">교시유형</label>
                <select
                  value={periodType}
                  onChange={(e) => setPeriodType(e.target.value)}
                  className="w-full h-10 px-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white"
                >
                  <option value="50분(표준)">50분(표준)</option>
                  <option value="75분">75분</option>
                  <option value="기타">기타</option>
                </select>
              </div>
            </div>
          </div>

          {/* 4. 수업 세부 옵션 */}
          <div className="space-y-4">
            <h3 className="font-bold text-zinc-900 border-b pb-2 text-xs uppercase tracking-wider">
              수업 세부 옵션
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block font-semibold text-zinc-700 mb-1.5">수업구분</label>
                <select
                  value={courseDiv}
                  onChange={(e) => setCourseDiv(e.target.value)}
                  className="w-full h-10 px-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white"
                >
                  <option value="일반과목">일반과목</option>
                  <option value="원격수업">원격수업</option>
                  <option value="블렌디드">블렌디드</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-zinc-700 mb-1.5">수업유형</label>
                <select
                  value={courseType}
                  onChange={(e) => setCourseType(e.target.value)}
                  className="w-full h-10 px-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white"
                >
                  <option value="강의(이론)">강의(이론)</option>
                  <option value="실습">실습</option>
                  <option value="이론및실습">이론및실습</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-zinc-700 mb-1.5">성적평가</label>
                <select
                  value={grading}
                  onChange={(e) => setGrading(e.target.value)}
                  className="w-full h-10 px-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white"
                >
                  <option value="상대평가">상대평가</option>
                  <option value="절대평가">절대평가</option>
                  <option value="P/F">P/F</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-zinc-700 mb-1.5">원어강의</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full h-10 px-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white"
                >
                  <option value="N">N (한국어)</option>
                  <option value="Y">Y (영어/원어)</option>
                </select>
              </div>
            </div>
          </div>

          {/* 하단 푸터 액션 */}
          <div className="pt-4 border-t border-zinc-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-5 py-2.5 rounded-2xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-semibold transition-all cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-2xl bg-[#171717] hover:bg-black text-white font-semibold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>저장 중...</span>
                </>
              ) : (
                <span>{isEdit ? '수정 완료' : '교과목 등록'}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
