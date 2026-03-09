const mongoose = require("mongoose");

const bookingPetSchema = new mongoose.Schema(
  {

    pet: { type: mongoose.Schema.Types.ObjectId, ref: "Pet", default: null },

    //สำหรับสัตวืไม่มีในระบบ
    guest: {
      name: { type: String, default: "" },
      species: { type: String, enum: ["dog", "cat"], default: null },
      gender: { type: String, enum: ["male", "female"], default: null },
      weight: { type: Number, default: null },

      contactName: { type: String, default: "" },
      contactPhone: { type: String, default: "" },
      note: { type: String, default: "" },
    },
  },
  { _id: false }
);



const sterilizationBookingSchema = new mongoose.Schema(
  {
    schedule: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ClinicSchedule",
      required: true,
      index: true,
    },
    scheduleDate: { type: Date, required: true, index: true },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    pets: { type: [bookingPetSchema], default: [], required: true },
    slots: { type: [String], default: [], required: true },
    startTime: { type: String, default: null },
    totalPets: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["รอการยืนยัน", "รอรับการบริการ", "รับบริการเสร็จสิ้น", "ยกเลิกแล้ว"],
      default: "รอการยืนยัน",
      index: true,
    },
  },
  { timestamps: true }
);

sterilizationBookingSchema.pre("validate", function () {
  // ต้องมีสัตว์
  if (!Array.isArray(this.pets) || this.pets.length === 0) {
    this.invalidate("pets", "เลือกสัตว์เลี้ยงก่อน");
    return;
  }

  // ต้องมีเวลา
  if (!Array.isArray(this.slots) || this.slots.length === 0) {
    this.invalidate("slots", "เลือกกำหนดการก่อน");
    return;
  }

  // จำนวนเวลา = จำนวนสัตว์ (1 ตัว = 1 ช่วง)
  if (this.slots.length !== this.pets.length) {
    this.invalidate("slots", "จำนวนเวลา ต้องเท่ากับจำนวนสัตว์ (1 ตัว = 1 ช่วงเวลา)");
    return;
  }

  // ห้ามเลือก slot ซ้ำ
  const slotSet = new Set(this.slots.map(String));
  if (slotSet.size !== this.slots.length) {
    this.invalidate("slots", "ไม่สามารถเลือกเวลาเดียวกันซ้ำได้");
    return;
  }

  // ตรวจ pet/guest
  for (const p of this.pets) {
    const hasPet = !!p.pet;
    const hasGuest = !!(p.guest && p.guest.name && String(p.guest.name).trim());

    if (!hasPet && !hasGuest) {
      this.invalidate("pets", "แต่ละรายการสัตว์ต้องมี pet หรือ guest.name");
      return;
    }

    // guest ต้องมี species
    if (!hasPet && hasGuest) {
      if (!p.guest.species) {
        this.invalidate("pets", "กรอกข้อมูล guest ไม่ครบ (species)");
        return;
      }
    }
  }

  // set ค่า helper
  this.totalPets = this.pets.length;

  if (!this.startTime && this.slots.length > 0) {
    const sorted = [...this.slots].map(String).sort();
    this.startTime = sorted[0];
    this.slots = sorted;
  }
});

sterilizationBookingSchema.index(
  { schedule: 1, slots: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $ne: "ยกเลิกแล้ว" }, // ✅ ล็อกทุกสถานะที่ไม่ยกเลิก
    },
  }
);





module.exports = mongoose.model("SterilizationBooking", sterilizationBookingSchema);

