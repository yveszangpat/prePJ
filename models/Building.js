
const mongoose = require('mongoose');
const BuildingSchema = new mongoose.Schema({
    building_name: String,   // เช่น "ตึกคอมพิวเตอร์"
    floor: String,           // ชั้นที่เท่าไร
    room: String,            // ห้องที่เท่าไร
    table_number: String,    // โต๊ะที่เท่าไร
    note: String,
    createdAt: { type: Date, default: Date.now }
});


module.exports = mongoose.model('Building', BuildingSchema);