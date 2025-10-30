const mongoose = require('mongoose');
const RepairRequestSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // ผู้แจ้งซ่อม
    repairDetail: { type: mongoose.Schema.Types.ObjectId, ref: 'RepairDetail', required: true },
    status: { type: mongoose.Schema.Types.ObjectId, ref: 'RepairStatus', required: true },
    requestDate: { type: Date, default: Date.now },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});
module.exports = mongoose.model('RepairRequest', RepairRequestSchema);