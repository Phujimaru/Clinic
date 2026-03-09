const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({

  auth: {
    provider: {
      type: String,
      enum: ['local', 'google', 'facebook'],
      default: 'local'
    },

    local: {
      email: { type: String, unique: true, sparse: true },
      passwordHash: String
    },

    google: {
      googleId: String,
      email: String
    },

    facebook: {
      facebookId: String,
      email: String
    }
  },

  profile: {
    username: { type: String, required: true },
    photo: { type: String, default: '' },
    phone: { type: String, default: '' },
    address: { type: String, default: '' }
  }

}, { timestamps: true });


module.exports = mongoose.model('User', UserSchema);