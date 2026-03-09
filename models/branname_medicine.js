const mongoose = require('mongoose');

const medicineBrandNameSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    order: {
      type: Number,
      default: 0
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true,
    collection: 'medicinebrandname'
  }
);

module.exports = mongoose.model('MedicineBrandName', medicineBrandNameSchema);
