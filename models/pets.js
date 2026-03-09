const mongoose = require('mongoose');

const birthDateHistorySchema = new mongoose.Schema({
  date: { type: Date, required: true },
  recordedAt: { type: Date, default: Date.now },
});

const weightHistorySchema = new mongoose.Schema({
  weight: { type: Number, required: true },
  recordedAt: { type: Date, default: Date.now },
});

const petSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },

    species: {type: String,enum: ['dog', 'cat'],required: true,},

    gender: {type: String,enum: ['male', 'female'],},

    currentBirthDate: Date,
    currentWeight: Number,

    birthDateHistory: [birthDateHistorySchema],
    weightHistory: [weightHistorySchema],

    image: String,

    // 👤 เจ้าของดั้งเดิม (คนเพิ่มสัตว์)
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // 👨‍👩‍👧 ครอบครัว (ยังไม่จำเป็นต้องมี)
    family: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Family',
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Pet', petSchema);