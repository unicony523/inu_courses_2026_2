import nodemailer from 'nodemailer'

interface SendPaymentEmailParams {
  toEmail: string
  customerName: string
  orderNo: string
  orderName: string
  totalPrice: number
  paymentMethod: string
  approvedAt: string
}

export async function sendPaymentSuccessEmail({
  toEmail,
  customerName,
  orderNo,
  orderName,
  totalPrice,
  paymentMethod,
  approvedAt,
}: SendPaymentEmailParams) {
  try {
    // 1. SMTP 설정 확인 (.env.local에 SMTP_USER, SMTP_PASS 설정 시 실제 발송)
    const smtpUser = process.env.SMTP_USER || process.env.GMAIL_USER
    const smtpPass = process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD

    if (!smtpUser || !smtpPass) {
      console.log('---------------------------------------------------------')
      console.log('🔔 [결제 완료 알림 시뮬레이션]')
      console.log(`수신자: ${toEmail} (${customerName} 님)`)
      console.log(`주문번호: ${orderNo}`)
      console.log(`신청과목: ${orderName}`)
      console.log(`결제금액: ${totalPrice.toLocaleString()}원 (${paymentMethod})`)
      console.log(`승인일시: ${approvedAt}`)
      console.log('💡 안내: 실제 메일함으로 받으시려면 Gmail 앱 비밀번호(SMTP_USER, SMTP_PASS)를 .env.local에 등록하시면 바로 발송됩니다.')
      console.log('---------------------------------------------------------')
      return { success: true, simulated: true }
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    })

    const info = await transporter.sendMail({
      from: `"인천대학교 수강신청센터" <${smtpUser}>`,
      to: toEmail,
      subject: `[결제완료] ${orderName} 수강신청 결제가 완료되었습니다.`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e4e4e7; border-radius: 16px;">
          <h2 style="color: #2563eb; margin-top: 0;">수강신청 결제 완료 안내</h2>
          <p style="font-size: 14px; color: #52525b;">안녕하세요, <strong>${customerName}</strong>님.<br>신청하신 교과목의 수강 결제가 정상적으로 완료되었습니다.</p>
          
          <div style="background-color: #f4f4f5; border-radius: 12px; padding: 16px; margin: 20px 0; font-size: 13px;">
            <p style="margin: 6px 0;"><strong>주문 번호:</strong> ${orderNo}</p>
            <p style="margin: 6px 0;"><strong>신청 내역:</strong> ${orderName}</p>
            <p style="margin: 6px 0;"><strong>결제 금액:</strong> <span style="color: #2563eb; font-weight: bold;">${totalPrice.toLocaleString()}원 (테스트 결제)</span></p>
            <p style="margin: 6px 0;"><strong>결제 수단:</strong> ${paymentMethod}</p>
            <p style="margin: 6px 0;"><strong>결제 일시:</strong> ${approvedAt}</p>
          </div>

          <p style="font-size: 12px; color: #a1a1aa; line-height: 1.5;">
            * 본 결제는 테스트 환경(토스페이먼츠 Sandbox)에서 진행되어 실제 비용이 청구되지 않습니다.<br>
            * 상세 수강 신청 내역은 [마이페이지 > 주문내역]에서 확인하실 수 있습니다.
          </p>
        </div>
      `,
    })

    console.log('Email sent successfully:', info.messageId)
    return { success: true, messageId: info.messageId }
  } catch (error) {
    console.error('Failed to send payment email:', error)
    return { success: false, error }
  }
}
