const mongoose = require("mongoose");

const symptomSchema = new mongoose.Schema(
  {
    // FK ? treatment_record (optional for master list)
    treatment_record: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TreatmentRecord",
      required: false,
      default: null,
      index: true,
    },

    symptom_name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

   
    recorded_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
      index: true,
    },

    //checkbox
    isTemplate: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Symptom", symptomSchema);
