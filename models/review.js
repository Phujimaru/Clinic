const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
      index: true,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    // ชี้ไปที่ "ประวัติการใช้บริการที่เสร็จสิ้นจริง"
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      unique: true, // 1 booking รีวิวได้ 1 ครั้ง
      index: true,
    },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);


// ช่วยให้ค้นหารายการรีวิวต่อบริการเร็ว
reviewSchema.index({ serviceId: 1, createdAt: -1 });
// ช่วยให้ค้นหาประวัติรีวิวของ user ต่อบริการเร็ว
reviewSchema.index({ userId: 1, serviceId: 1, createdAt: -1 });

module.exports = mongoose.model('Review', reviewSchema);
