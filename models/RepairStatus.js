const mongoose = require('mongoose');

const RepairStatusSchema = new mongoose.Schema({
  statusName: {
    type: String,
    enum: ['รอดำเนินการ', 'กำลังดำเนินการ', 'ซ่อมเสร็จแล้ว', 'ยกเลิก'],
    default: 'รอดำเนินการ',
  },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('RepairStatus', RepairStatusSchema);