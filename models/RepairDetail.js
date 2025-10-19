const mongoose = require('mongoose');

const RepairDetailSchema = new mongoose.Schema({
    item_name: String,        // เช่น คอมพิวเตอร์, จอ, สายไฟ
    problem_description: String,
    createdAt: { type: Date, default: Date.now }
});


module.exports = mongoose.model('RepairDetail', RepairDetailSchema);