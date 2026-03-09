const mongoose = require("mongoose");

const treatmentPetSchema = new mongoose.Schema(
  {
    // Pets_pid INT (ref)
    pet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Pet",
      required: true,
      index: true,
    },

    // Pets_Users_uid INT (ref)
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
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

// กันซ้ำ: 1 การรักษาใส่ pet เดิมซ้ำไม่ได้
treatmentPetSchema.index(
  { treatmentRecord: 1, pet: 1 },
  { unique: true }
);

module.exports = mongoose.model("TreatmentPet", treatmentPetSchema);
