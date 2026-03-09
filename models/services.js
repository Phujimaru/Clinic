const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema(
  {
    name: {type: String,required: true,trim: true,default: ''},
    description: {type: String,trim: true,default: ''},
    type: {type: String,required: true,enum: ['treatment', 'vaccine', 'grooming', 'checkup'],default: 'checkup'},
    price: {type: Number,required: true},
    image: {type: String,default: ''},
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      required: true,
      index: true
    },
    usageCount: {type: Number,default: 0},
    ratingAvg: {type: Number,default: 0,max: 5}, ///ค่าเฉลี่ย
    ratingCount: {type: Number,default: 0},   /// นับจำนวน
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Service', serviceSchema);
