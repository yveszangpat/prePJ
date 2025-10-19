const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  password: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: String,
  role: {
    type: String,
    enum: ['technician', 'admin'],
    default: 'technician'
  },
  department: String,
  specialization: String, // ความเชี่ยวชาญ เช่น ไฟฟ้า, ประปา, คอมพิวเตอร์
  isActive: { type: Boolean, default: true }, // สถานะการทำงาน
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', UserSchema);