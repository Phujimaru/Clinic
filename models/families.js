const mongoose = require('mongoose');

const familySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },

    /// 🔵 รูปโปรไฟล์ (วงกลม)
    profileImage: {
      type: String,
      default: '',
    },

    /// 🟣 รูปพื้นหลัง (cover)
    coverImage: {
      type: String,
      default: '',
    },

    description: {
      type: String,
      default: '',
    },

    /// 🔑 รหัสเข้าร่วม
    joinCode: {
      type: String,
      unique: true,
      required: true,
    },

    members: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true,
        },
        role: {
          type: String,
          enum: ['owner', 'member'],
          default: 'member',
        },
        joinedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Family', familySchema);