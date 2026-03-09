const mongoose = require('mongoose');

const AdminSchema = new mongoose.Schema({

  auth: {
    provider: {
      type: String,
      enum: ['local'],
      default: 'local'
    },

    local: {
      email: { type: String, unique: true, sparse: true },
      passwordHash: { type: String, required: true }
    }
  },

  profile: {
    username: { type: String, required: true }
  },
    role: {
      type: String,
      enum: ['สัตวแพทย์','ผู้ช่วยสัตวแพทย์'],
      default: 'สัตวแพทย์'
    },

},{ timestamps: true ,
    collection: 'admins'
});


module.exports = mongoose.model('Admin', AdminSchema);