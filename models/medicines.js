const mongoose = require('mongoose');

const medicineSchema = new mongoose.Schema(
  {
    genericNameTh: {
      type: String,
      required: true,
      trim: true,
      default: ''
    },

    genericNameEn: {
      type: String,
      required: true,
      trim: true,
      default: ''
    },

    brandName: {
      type: String,
      trim: true,
      default: ''
    },

    description: {
      type: String,
      trim: true,
      default: ''
    },

    medicineType: {
      type: String,
      trim: true,
      default: ''
    },

    unit: {
      type: String,
      trim: true,
      default: ''
    },

    image: {
      type: String,
      default: ''
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Medicine', medicineSchema);
