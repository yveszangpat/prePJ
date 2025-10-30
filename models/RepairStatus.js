const mongoose = require('mongoose');

const RepairStatusSchema = new mongoose.Schema({
  statusName: {
    type: String,
    enum: ['รอดำเนินการ', 'กำลังดำเนินการ', 'เสร็จสิ้น'],
    default: 'รอดำเนินการ',
  },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('RepairStatus', RepairStatusSchema);