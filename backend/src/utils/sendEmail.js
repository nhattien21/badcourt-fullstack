const nodemailer = require('nodemailer');

// Hàm lõi gửi email qua Google Apps Script (Render) hoặc SMTP (Localhost)
const dispatchEmail = async ({ toEmail, subject, htmlContent }) => {
  if (!toEmail) return;

  // 1. Gửi qua HTTPS Google Apps Script (Gửi tới bất kỳ email nào trên Render)
  if (process.env.APPS_SCRIPT_URL) {
    const response = await fetch(process.env.APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      redirect: 'follow',
      body: JSON.stringify({
        to: toEmail.trim(),
        subject,
        html: htmlContent,
      }),
    });
    const text = await response.text();
    console.log(`Đã gửi email tới [${toEmail}] qua Apps Script:`, text);
    return;
  }

  // 2. Dự phòng SMTP khi chạy Localhost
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

    await transporter.sendMail({
      from: `"BADCourt Đặt Sân" <${process.env.EMAIL_USER}>`,
      to: toEmail.trim(),
      subject,
      html: htmlContent,
    });
  }
};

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
        <p style="font-size: 13px; color: #4b5563; line-height: 1.5;">
          Vui lòng đến sân trước giờ chơi 10 phút và xuất trình mã đặt sân này tại quầy.
          Nếu cần hủy lịch, vui lòng thực hiện <strong>trước giờ chơi tối thiểu 2 tiếng</strong>.
        </p>
      </div>
    </div>
  `;

  await dispatchEmail({ toEmail, subject, htmlContent });
};

const sendBookingCancellationEmail = async ({
  toEmail,
  customerName,
  bookingId,
  courtName,
  subCourtInfo,
  bookingDate,
  startTime,
  endTime,
  totalPrice,
  cancelledByAdmin = false
}) => {
  if (!toEmail) return;

  const subject = `[BADCourt] Xác nhận hủy lịch ${subCourtInfo} - ${courtName} (${bookingDate})`;
  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #fecaca; border-radius: 12px; overflow: hidden;">
      <div style="background-color: #991b1b; color: #ffffff; padding: 20px; text-align: center;">
        <h2 style="margin: 0; letter-spacing: 0.5px;">❌ XÁC NHẬN HỦY LỊCH ĐẶT SÂN</h2>
        <p style="margin: 6px 0 0; color: #fde68a; font-size: 13px;">Hệ thống Đặt Sân Cầu Lông BADCourt</p>
      </div>
      <div style="padding: 24px; background-color: #ffffff; color: #1f2937;">
        <p>Xin chào <strong>${customerName || 'Quý khách'}</strong>,</p>
        <p>
          ${cancelledByAdmin
            ? 'Lịch đặt sân của bạn đã được <strong>ban quản lý sân hủy</strong>.'
            : 'Yêu cầu hủy lịch đặt sân của bạn đã được xử lý thành công theo quy định (trước giờ chơi tối thiểu 2 tiếng).'}
        </p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px;">
          <tr style="background-color: #fef2f2;">
            <td style="padding: 10px; border: 1px solid #e5e7eb; font-weight: bold;">Mã đặt sân:</td>
            <td style="padding: 10px; border: 1px solid #e5e7eb; color: #991b1b; font-weight: bold;">#${String(bookingId).slice(-8).toUpperCase()}</td>
          </tr>
          <tr>
            <td style="padding: 10px; border: 1px solid #e5e7eb; font-weight: bold;">Cụm sân:</td>
            <td style="padding: 10px; border: 1px solid #e5e7eb;">${courtName}</td>
          </tr>
          <tr style="background-color: #fef2f2;">
            <td style="padding: 10px; border: 1px solid #e5e7eb; font-weight: bold;">Vị trí sân:</td>
            <td style="padding: 10px; border: 1px solid #e5e7eb; font-weight: bold;">${subCourtInfo}</td>
          </tr>
          <tr>
            <td style="padding: 10px; border: 1px solid #e5e7eb; font-weight: bold;">Ngày & Giờ đã hủy:</td>
            <td style="padding: 10px; border: 1px solid #e5e7eb;">${bookingDate} (${startTime} - ${endTime})</td>
          </tr>
          <tr style="background-color: #fef2f2;">
            <td style="padding: 10px; border: 1px solid #e5e7eb; font-weight: bold;">Giá trị đơn:</td>
            <td style="padding: 10px; border: 1px solid #e5e7eb; font-weight: bold;">${Number(totalPrice).toLocaleString('vi-VN')} VNĐ</td>
          </tr>
          <tr>
            <td style="padding: 10px; border: 1px solid #e5e7eb; font-weight: bold;">Trạng thái:</td>
            <td style="padding: 10px; border: 1px solid #e5e7eb; color: #dc2626; font-weight: bold;">ĐÃ HỦY</td>
          </tr>
        </table>
        <p style="font-size: 13px; color: #4b5563; line-height: 1.5;">
          Nếu đơn này đã thanh toán trước, hệ thống/ban quản lý sẽ hoàn tiền 100% theo quy định. Hẹn gặp lại bạn ở các lịch chơi tiếp theo!
        </p>
      </div>
    </div>
  `;

  await dispatchEmail({ toEmail, subject, htmlContent });
};

const sendResetPasswordEmail = async ({ toEmail, fullName, otp }) => {
  if (!toEmail) return;

  const subject = `[BADCourt] Mã OTP đặt lại mật khẩu: ${otp}`;
  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; border: 1px solid #d1fae5; border-radius: 12px; overflow: hidden;">
      <div style="background-color: #064e2b; color: #ffffff; padding: 18px; text-align: center;">
        <h2 style="margin: 0; letter-spacing: 1px;">🔐 KHÔI PHỤC MẬT KHẨU</h2>
        <p style="margin: 6px 0 0; color: #fcd34d; font-size: 13px;">Hệ thống Đặt Sân Cầu Lông BADCourt</p>
      </div>
      <div style="padding: 24px; background-color: #ffffff; color: #1f2937;">
        <p>Xin chào <strong>${fullName || 'bạn'}</strong>,</p>
        <p>Mã xác nhận (OTP) để đặt lại mật khẩu tài khoản BADCourt của bạn là:</p>
        <div style="text-align: center; margin: 20px 0;">
          <span style="display: inline-block; background-color: #f0fdf4; border: 2px dashed #059669; color: #064e2b; font-size: 28px; font-weight: bold; letter-spacing: 6px; padding: 12px 24px; border-radius: 10px;">
            ${otp}
          </span>
        </div>
        <p style="font-size: 13px; color: #6b7280;">Mã OTP có hiệu lực trong <strong>10 phút</strong>. Nếu bạn không yêu cầu đổi mật khẩu, vui lòng bỏ qua email này.</p>
      </div>
    </div>
  `;

  await dispatchEmail({ toEmail, subject, htmlContent });
};

sendBookingConfirmationEmail.sendBookingCancellationEmail = sendBookingCancellationEmail;
sendBookingConfirmationEmail.sendResetPasswordEmail = sendResetPasswordEmail;
module.exports = sendBookingConfirmationEmail;
