const mongoose = require("mongoose");

const treatmentRecordSchema = new mongoose.Schema(
  {
    // 💰 ราคารวม
    amountPrice: {
      type: Number,
      default: 0,
      min: 0,
    },

    // 📅 วันที่รักษา
    treatmentDate: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },

    // 👨‍⚕️ ผู้บันทึก (สัตวแพทย์ / ผู้ช่วย)
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
      index: true,
    },

    // 📅 การนัดหมาย (ถ้ามี)
    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
      default: null,
      index: true,
    },

    // 🧾 หมายเหตุทั่วไป
    note: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    // 🩺 วินิจฉัย
    diagnosis: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    // 🌡 อุณหภูมิ (องศาเซลเซียส)
    temperature: {
      type: Number,
      min: 0,
      max: 60,
      default: null,
    },

    // ⚖️ น้ำหนักที่ชั่งจริง (kg)
    measuredWeight: {
      type: Number,
      min: 0,
      default: null,
    },

    // 📝 รายละเอียดเพิ่มเติม / บันทึกการตรวจ
    detail: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    // ✅ อาการที่บันทึกในการรักษานี้
    symptoms: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Symptom",
      },
    ],

    // 🖼 รูปภาพเพิ่มเติม
    additionalImages: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "AdditionalImage",
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("TreatmentRecord", treatmentRecordSchema);
