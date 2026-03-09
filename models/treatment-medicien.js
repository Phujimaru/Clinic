const mongoose = require("mongoose");

const treatmentMedicineSchema = new mongoose.Schema(
  {
    // Medicine_warehouse_med_wh_id INT (ref)
    medicineWarehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MedicineWarehouse", // หรือชื่อโมเดลคลังยาของคุณ
      required: true,
      index: true,
    },

    // treatment_record_tr_id INT (ref)
    treatmentRecord: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TreatmentRecord",
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

// กันซ้ำ: 1 การรักษาใส่ยาเดิมจากคลังซ้ำไม่ได้
treatmentMedicineSchema.index(
  { treatmentRecord: 1, medicineWarehouse: 1 },
  { unique: true }
);

module.exports = mongoose.model("TreatmentMedicine", treatmentMedicineSchema);
