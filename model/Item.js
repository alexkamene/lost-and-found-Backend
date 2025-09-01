const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
  type: { type: String, enum: ['lost', 'found'], required: true },
  title: { type: String, required: true },
  category: { 
    type: String, 
    enum: ['electronics', 'clothing', 'books', 'cards', 'keys', 'other'], 
    required: true 
  },
  description: { type: String, required: true },
  image: { type: String },
  location: { type: String, required: true },
  date: { type: Date, required: true },
  status: { 
    type: String, 
    enum: ['pending', 'approved', 'rejected', 'claimed'], 
    default: 'pending' 
  },
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  tags: [{ type: String }], // New: Tags for better searchability
  comments: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    text: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  }], // New: Comments on items
  statusHistory: [{
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'claimed'] },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    changedAt: { type: Date, default: Date.now },
  }], // New: Status change history
  claimRequests: [{
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  studentId: { type: String },
  admissionNumber: { type: String },
  nationalId: { type: String },
  contactNumber: { type: String },
  message: { type: String },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  createdAt: { type: Date, default: Date.now },
}], // New: Claim requests
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Item', itemSchema);