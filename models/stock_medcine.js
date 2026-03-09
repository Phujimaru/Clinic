const mongoose = require('mongoose');

const stockMedicineItemSchema = new mongoose.Schema(
  {
    medicine: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Medicine',
      required: true,
      index: true
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },
    unitCost: {
      type: Number,
      min: 0,
      default: 0
    },
    expiryDate: {
      type: Date,
      default: null
    },
    note: {
      type: String,
      trim: true,
      default: ''
    }
  },
  { _id: false }
);

const stockMedcineSchema = new mongoose.Schema(
  {
    lotNo: {
      type: String,
      required: true,
      trim: true,
      unique: true
    },
    receivedAt: {
      type: Date,
      default: Date.now
    },
    supplier: {
      type: String,
      trim: true,
      default: ''
    },
    items: {
      type: [stockMedicineItemSchema],
      validate: {
        validator(items) {
          return Array.isArray(items) && items.length > 0;
        },
        message: 'A lot must contain at least one medicine item'
      }
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true,
    collection: 'stock_medcine'
  }
);

module.exports = mongoose.model('StockMedcine', stockMedcineSchema);
