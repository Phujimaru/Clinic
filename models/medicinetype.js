const mongoose = require('mongoose');

const medicinetypeSchema = new mongoose.Schema(
  {
    medtype: {
      type: String,
      required: true,
      trim: true,
      default: ''
    },
    color: {
      type: String,
      trim: true,
      default: '#8FB2F1'
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true,
    collection: 'medicinetype'
  }
);

module.exports = mongoose.model('Medicinetype', medicinetypeSchema);
