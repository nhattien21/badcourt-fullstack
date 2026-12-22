const Booking = require('../models/Booking');
const Court = require('../models/Court');
const User = require('../models/User');
const sendBookingConfirmationEmail = require('../utils/sendEmail');
const { sendBookingCancellationEmail } = sendBookingConfirmationEmail;

const MIN_CANCEL_HOURS = 2;
const MIN_CANCEL_MS = MIN_CANCEL_HOURS * 60 * 60 * 1000;

// Hàm chuyển đổi format "H:mm" hoặc "HH:mm" thành số phút trong ngày
const timeToMinutes = (timeStr) => {
  if (!timeStr) return 0;
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + (minutes || 0);
};

// Hàm bóc tách tên thảm con từ trường note (ví dụ: "[Sân 5: 16:00 - 17:00]" => "sân 5")
const extractSubCourtName = (note) => {
  if (!note) return 'sân 1';
  const match = note.match(/Sân\s*(\d+)/i);
  return match ? `sân ${match[1]}` : 'sân 1';
};

// Hàm lấy nhãn hiển thị thảm con cho email (ví dụ: "[Sân 5: ...]" => "Sân 5")
const extractSubCourtLabel = (note) => {
  const match = note ? note.match(/\[(Sân\s*\d+)/i) : null;
  return match ? match[1] : 'Sân tiêu chuẩn';
};

// Ghép bookingDate (YYYY-MM-DD) + startTime (H:mm hoặc HH:mm) theo múi giờ Việt Nam (UTC+7)
const getBookingStartMs = (bookingDate, startTime) => {
  if (!bookingDate || !startTime) return NaN;
  const dateStr = String(bookingDate).trim().slice(0, 10);
  const match = String(startTime).trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return NaN;
  const hh = match[1].padStart(2, '0');
  const mm = match[2];
  return new Date(`${dateStr}T${hh}:${mm}:00+07:00`).getTime();
};

// Hàm tự động cập nhật các đơn CONFIRMED/PENDING đã qua thời gian sử dụng sang COMPLETED
const autoUpdateExpiredBookings = async (queryFilter = {}) => {
  try {
    const now = new Date();
    // Chuyển sang giờ Việt Nam (UTC+7) để chạy chính xác trên server Render
    const vnTime = new Date(now.getTime() + 7 * 60 * 60 * 1000);
    const currentDateStr = vnTime.toISOString().slice(0, 10);
    const currentMinutes = vnTime.getUTCHours() * 60 + vnTime.getUTCMinutes();

    const activeBookings = await Booking.find({
      ...queryFilter,
      status: { $in: ['PENDING', 'CONFIRMED'] },
      bookingDate: { $lte: currentDateStr },
    }).select('_id bookingDate endTime');

    const expiredIds = activeBookings
      .filter(
        (b) =>
          b.bookingDate < currentDateStr ||
          (b.bookingDate === currentDateStr && timeToMinutes(b.endTime) <= currentMinutes)
      )
      .map((b) => b._id);

    if (expiredIds.length > 0) {
      await Booking.updateMany(
        { _id: { $in: expiredIds } },
        { $set: { status: 'COMPLETED' } }
      );
    }
  } catch (error) {
    console.error('Lỗi khi tự động cập nhật đơn hết hạn:', error);
  }
};

// Helper gửi email xác nhận hủy lịch (không làm gián đoạn response nếu email lỗi)
const notifyBookingCancelled = async ({ booking, actingUser, isCancelledByAdmin }) => {
  try {
    const [customerAccount, court] = await Promise.all([
      User.findById(booking.user).select('fullName email'),
      Court.findById(booking.court).select('name'),
    ]);

    const toEmail =
      customerAccount?.email || (!isCancelledByAdmin ? actingUser?.email : null);
    if (!toEmail) return;

    await sendBookingCancellationEmail({
      toEmail,
      customerName: customerAccount?.fullName || (!isCancelledByAdmin ? actingUser?.fullName : ''),
      bookingId: booking._id,
      courtName: court?.name || 'Cụm sân BADCourt',
      subCourtInfo: extractSubCourtLabel(booking.note),
      bookingDate: booking.bookingDate,
      startTime: booking.startTime,
      endTime: booking.endTime,
      totalPrice: booking.totalPrice,
      cancelledByAdmin: isCancelledByAdmin,
    });
  } catch (mailErr) {
    console.error('Lỗi gửi email hủy sân:', mailErr.message);
  }
};

// @desc    Lấy danh sách các khung giờ còn trống của 1 sân theo ngày
// @route   GET /api/v1/bookings/available-slots
// @access  Public
exports.getAvailableSlots = async (req, res) => {
  try {
    const { courtId, date } = req.query;

    if (!courtId || !date) {
      return res.status(400).json({ message: 'Vui lòng cung cấp courtId và date (YYYY-MM-DD)' });
    }

    await autoUpdateExpiredBookings({ court: courtId, bookingDate: date });

    const bookedSlots = await Booking.find({
      court: courtId,
      bookingDate: date,
      status: { $in: ['PENDING', 'CONFIRMED', 'COMPLETED'] },
    }).select('startTime endTime status note');

    res.json({
      success: true,
      courtId,
      date,
      bookedSlots,
      operatingHours: { open: '06:00', close: '22:00' },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Đặt sân mới (Kiểm tra trùng lịch theo từng thảm con & gửi Email hóa đơn)
// @route   POST /api/v1/bookings
// @access  Private (Customer hoặc Admin đặt hộ)
exports.createBooking = async (req, res) => {
  try {
    const {
      courtId,
      bookingDate,
      startTime,
      endTime,
      note,
      targetUserId,
      phoneNumber,
      fullName,
      email,
    } = req.body;

    // Kiểm tra sân có tồn tại và đang hoạt động không
    const court = await Court.findById(courtId);
    if (!court) {
      return res.status(404).json({ message: 'Sân không tồn tại' });
    }
    if (court.status === 'MAINTENANCE') {
      return res.status(400).json({ message: 'Sân đang bảo trì, không thể đặt' });
    }

    const startMinutes = timeToMinutes(startTime);
    const endMinutes = timeToMinutes(endTime);

    if (startMinutes >= endMinutes) {
      return res.status(400).json({ message: 'Giờ kết thúc phải lớn hơn giờ bắt đầu' });
    }

    // Tự động cập nhật các đơn hết hạn trước khi kiểm tra trùng lịch
    await autoUpdateExpiredBookings({ court: courtId, bookingDate });

    // 1. CHỐNG TRÙNG LỊCH THEO TỪNG THẢM CON (Sân 1, Sân 2, Sân 5...):
    const targetSubCourt = extractSubCourtName(note);

    const existingBookings = await Booking.find({
      court: courtId,
      bookingDate,
      status: { $in: ['PENDING', 'CONFIRMED', 'COMPLETED'] },
    }).select('startTime endTime note');

    const conflictingBooking = existingBookings.find((b) => {
      const existingSubCourt = extractSubCourtName(b.note);
      // Khác thảm con thì cho phép đặt trùng giờ thoải mái
      if (existingSubCourt !== targetSubCourt) return false;

      const existStart = timeToMinutes(b.startTime);
      const existEnd = timeToMinutes(b.endTime);
      return startMinutes < existEnd && endMinutes > existStart;
    });

    if (conflictingBooking) {
      return res.status(409).json({
        message: `Khung giờ này tại ${targetSubCourt.toUpperCase()} đã có người đặt trước. Vui lòng chọn giờ hoặc thảm khác!`,
      });
    }

    // 2. TÍNH TIỀN: Ưu tiên giá truyền từ Frontend, nếu không thì tự tính theo giờ sân
    const durationHours = req.body.durationHours || (endMinutes - startMinutes) / 60;
    const totalPrice =
      req.body.totalPrice !== undefined
        ? Number(req.body.totalPrice)
        : Math.round(durationHours * court.pricePerHour);

    // 3. XÁC ĐỊNH NGƯỜI ĐẶT (ĐẶT HỘ KHÁCH HÀNG):
    let bookedBy = req.user._id;

    if (targetUserId) {
      bookedBy = targetUserId;
    } else if (phoneNumber || fullName) {
      const searchConditions = [];
      if (phoneNumber && phoneNumber.trim()) {
        searchConditions.push({ phoneNumber: phoneNumber.trim() });
      }
      if (fullName && fullName.trim()) {
        searchConditions.push({ fullName: new RegExp(`^${fullName.trim()}$`, 'i') });
      }

      if (searchConditions.length > 0) {
        const foundUser = await User.findOne({ $or: searchConditions });
        if (foundUser) {
          bookedBy = foundUser._id;
        }
      }
    }

    const booking = await Booking.create({
      user: bookedBy,
      court: courtId,
      bookingDate,
      startTime,
      endTime,
      durationHours,
      totalPrice,
      note,
      status: 'CONFIRMED',
    });

    // 4. TỰ ĐỘNG GỬI EMAIL HÓA ĐƠN CHI TIẾT VỀ GMAIL KHÁCH HÀNG:
    const customerAccount = await User.findById(bookedBy);
    const recipientEmail = (email && email.trim()) || customerAccount?.email;

    if (recipientEmail) {
      try {
        await sendBookingConfirmationEmail({
          toEmail: recipientEmail,
          customerName: fullName || customerAccount?.fullName,
          bookingId: booking._id,
          courtName: court.name,
          subCourtInfo: extractSubCourtLabel(note),
          bookingDate,
          startTime,
          endTime,
          totalPrice,
        });
      } catch (mailErr) {
        console.error('Lỗi gửi email xác nhận đặt sân:', mailErr.message);
      }
    }

    res.status(201).json({
      success: true,
      message: 'Đặt sân thành công!',
      data: booking,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Xem lịch sử đặt sân của cá nhân (Tự động COMPLETED nếu đã qua giờ)
// @route   GET /api/v1/bookings/my-bookings
// @access  Private (Customer)
exports.getMyBookings = async (req, res) => {
  try {
    await autoUpdateExpiredBookings({ user: req.user._id });

    const bookings = await Booking.find({ user: req.user._id })
      .populate('court', 'name type pricePerHour images')
      .sort({ bookingDate: -1, startTime: -1 });

    res.json({ success: true, count: bookings.length, data: bookings });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Admin xem danh sách tất cả lịch đặt (Tự động COMPLETED nếu đã qua giờ)
// @route   GET /api/v1/bookings
// @access  Private (Admin)
exports.getAllBookings = async (req, res) => {
  try {
    const { date, courtId, status } = req.query;

    await autoUpdateExpiredBookings();

    const filter = {};
    if (date) filter.bookingDate = date;
    if (courtId) filter.court = courtId;
    if (status) filter.status = status;

    const bookings = await Booking.find(filter)
      .populate('user', 'fullName phoneNumber email')
      .populate('court', 'name type pricePerHour')
      .sort({ bookingDate: -1, startTime: -1 });

    res.json({ success: true, count: bookings.length, data: bookings });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Khách hàng hủy lịch (Trước giờ chơi tối thiểu 2 tiếng theo giờ VN & gửi Email xác nhận)
// @route   PATCH /api/v1/bookings/:id/cancel
// @access  Private (Customer)
exports.cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ message: 'Không tìm thấy lịch đặt' });
    }

    const ownerId = booking.user.toString();
    const isAdmin = req.user.role === 'ADMIN';

    if (ownerId !== req.user._id.toString() && !isAdmin) {
      return res.status(403).json({ message: 'Bạn không có quyền hủy lịch này' });
    }

    if (booking.status === 'CANCELLED') {
      return res.status(400).json({ message: 'Lịch này đã được hủy trước đó' });
    }

    if (booking.status === 'COMPLETED') {
      return res.status(400).json({ message: 'Trận đấu đã kết thúc, không thể hủy lịch' });
    }

    if (!isAdmin) {
      const bookingStartMs = getBookingStartMs(booking.bookingDate, booking.startTime);
      if (!Number.isNaN(bookingStartMs)) {
        const msLeft = bookingStartMs - Date.now();
        if (msLeft <= 0) {
          return res.status(400).json({
            message: 'Lịch đặt này đã bắt đầu hoặc đã qua giờ chơi nên không thể hủy!',
          });
        }
        if (msLeft < MIN_CANCEL_MS) {
          const totalMinutesLeft = Math.floor(msLeft / 60000);
          const hoursLeft = Math.floor(totalMinutesLeft / 60);
          const minutesLeft = totalMinutesLeft % 60;
          return res.status(400).json({
            message: `Chỉ được phép hủy lịch trước giờ chơi ít nhất ${MIN_CANCEL_HOURS} tiếng (hiện chỉ còn ${hoursLeft} giờ ${minutesLeft} phút). Vui lòng liên hệ ban quản lý!`,
          });
        }
      }
    }

    booking.status = 'CANCELLED';
    await booking.save();

    await notifyBookingCancelled({
      booking,
      actingUser: req.user,
      isCancelledByAdmin: isAdmin && ownerId !== req.user._id.toString(),
    });

    res.json({
      success: true,
      message: 'Đã hủy lịch đặt thành công! Email xác nhận đã được gửi về hộp thư của bạn.',
      data: booking,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Admin cập nhật trạng thái lịch đặt (PENDING, CONFIRMED, COMPLETED, CANCELLED)
// @route   PATCH /api/v1/bookings/:id/status
// @access  Private (Admin)
exports.updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const prevBooking = await Booking.findById(req.params.id).select('status');

    if (!prevBooking) {
      return res.status(404).json({ message: 'Không tìm thấy lịch đặt' });
    }

    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );

    if (status === 'CANCELLED' && prevBooking.status !== 'CANCELLED') {
      await notifyBookingCancelled({
        booking,
        actingUser: req.user,
        isCancelledByAdmin: booking.user.toString() !== req.user._id.toString(),
      });
    }

    res.json({ success: true, message: 'Cập nhật trạng thái thành công', data: booking });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
