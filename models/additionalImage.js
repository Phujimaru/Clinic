const mongoose = require("mongoose");

const additionalImageSchema = new mongoose.Schema(
  {
    // treatment_record_tr_id INT (ref)
    treatmentRecord: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TreatmentRecord",
      required: true,
      index: true,
    },

    // image_url VARCHAR(45)  (ในงานจริงมักยาวกว่า 45)
    imageUrl: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500, // แนะนำให้มากกว่า 45 เพราะ URL จาก Cloudinary มักยาว
    },

    // uploaded_at DATETIME
    uploadedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AdditionalImage", additionalImageSchema);
