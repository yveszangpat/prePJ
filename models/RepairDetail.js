const mongoose = require('mongoose');

const RepairDetailSchema = new mongoose.Schema({
    building_name: { type: String, required: true },
    floor: { type: String },
    room: { type: String, required: true },
    table_number: { type: String },
    note: { type: String },

    item_name: { type: String, required: true },    
    problem_description: { type: String, required: true },

    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('RepairDetail', RepairDetailSchema);