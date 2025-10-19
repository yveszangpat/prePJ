

const mongoose = require('mongoose');

const RepairRequestSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    building: { type: mongoose.Schema.Types.ObjectId, ref: 'Building', required: true },
    RepairDetail: { type: mongoose.Schema.Types.ObjectId, ref: 'RepairDetail', required: true },
    status: { type: mongoose.Schema.Types.ObjectId, ref: 'RepairStatus', required: true },
    requestDate: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});


RepairRequestSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('RepairRequest', RepairRequestSchema);