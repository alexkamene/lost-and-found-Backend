const mongoose = require('mongoose');

const claimRequestSchema = new mongoose.Schema({
  item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

  // 🔹 Verification details
  studentId: { type: String, required: true },
  admissionNumber: { type: String, required: true },
  nationalId: { type: String, required: true },
  contactNumber: { type: String, required: true }, // active phone number
  proofOfOwnership: { type: String }, // e.g. "I lost this at library, has my name inside"
  message: { type: String, required: true }, // explanation from claimant

  // 🔹 Status tracking
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // admin who approved/rejected
  reviewedAt: { type: Date },

  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('ClaimRequest', claimRequestSchema);
