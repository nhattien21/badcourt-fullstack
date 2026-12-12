const nodemailer = require('nodemailer');

const sendBookingConfirmationEmail = async ({
  toEmail,
  customerName,
  bookingId,
  courtName,
  subCourtInfo,
  bookingDate,
  startTime,
  endTime,
  totalPrice
}) => {
  if (!toEmail) return;

  const subject = `[BADCourt] Xác nhận đặt ${subCourtInfo} - ${courtName} (${bookingDate})`;
  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #d1fae5; border-radius: 12px; overflow: hidden;">
      <div style="background-color: #064e2b; color: #ffffff; padding: 20px; text-align: center;">
        <h2 style="margin: 0; letter-spacing: 1px;">🏸 XÁC NHẬN ĐẶT SÂN THÀNH CÔNG</h2>
        <p style="margin: 6px 0 0; color: #fcd34d; font-size: 13px;">Hệ thống Đặt Sân Cầu Lông BADCourt</p>
      </div>
      <div style="padding: 24px; background-color: #ffffff; color: #1f2937;">
        <p>Xin chào <strong>${customerName || 'Quý khách'}</strong>,</p>
        <p>Lịch đặt sân của bạn đã được hệ thống xác nhận thành công. Chi tiết hóa đơn:</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px;">
          <tr style="background-color: #f0fdf4;">
            <td style="padding: 10px; border: 1px solid #e5e7eb; font-weight: bold;">Mã đặt sân:</td>
            <td style="padding: 10px; border: 1px solid #e5e7eb; color: #047857; font-weight: bold;">#${String(bookingId).slice(-8).toUpperCase()}</td>
          </tr>
          <tr>
            <td style="padding: 10px; border: 1px solid #e5e7eb; font-weight: bold;">Cụm sân:</td>
            <td style="padding: 10px; border: 1px solid #e5e7eb;">${courtName}</td>
          </tr>
          <tr style="background-color: #f0fdf4;">
            <td style="padding: 10px; border: 1px solid #e5e7eb; font-weight: bold;">Vị trí sân:</td>
            <td style="padding: 10px; border: 1px solid #e5e7eb; font-weight: bold; color: #b45309;">${subCourtInfo}</td>
          </tr>
          <tr>
            <td style="padding: 10px; border: 1px solid #e5e7eb; font-weight: bold;">Ngày & Giờ:</td>
            <td style="padding: 10px; border: 1px solid #e5e7eb;">${bookingDate} (${startTime} - ${endTime})</td>
          </tr>
          <tr style="background-color: #f0fdf4;">
            <td style="padding: 10px; border: 1px solid #e5e7eb; font-weight: bold;">Tổng thanh toán:</td>
            <td style="padding: 10px; border: 1px solid #e5e7eb; color: #dc2626; font-weight: bold; font-size: 16px;">${Number(totalPrice).toLocaleString('vi-VN')} VNĐ</td>
          </tr>
        </table>
        <p style="font-size: 13px; color: #4b5563;">Vui lòng đến sân trước giờ chơi 10 phút và xuất trình mã đặt sân này tại quầy.</p>
      </div>
    </div>
  `;

  // 1. Ưu tiên gửi qua HTTPS Google Apps Script (Chạy mượt trên Render Free Tier)
  if (process.env.APPS_SCRIPT_URL) {
    const response = await fetch(process.env.APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: toEmail,
        subject,
        html: htmlContent,
      }),
    });
    const text = await response.text();
    console.log('Kết quả gửi mail qua HTTPS:', text);
    return;
  }

  // 2. Dự phòng SMTP Nodemailer (Khi chạy localhost)
  if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS.replace(/\s+/g, ''),
      },
    });

    const info = await transporter.sendMail({
      from: `"BADCourt Đặt Sân" <${process.env.EMAIL_USER}>`,
      to: toEmail,
      subject,
      html: htmlContent,
    });
    console.log('Đã gửi email qua SMTP:', info.messageId);
  }
};

module.exports = sendBookingConfirmationEmail;