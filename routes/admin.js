const express = require('express');
const router = express.Router();
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Repair = require('../models/RepairDetail');
const RepairStatus = require("../models/RepairStatus");
const RepairDetail = require("../models/RepairDetail");
const RepairRequests = require('../models/RepairRequests');

// GET หน้า login admin
router.get('/loginadmin', (req, res) => {
    res.render('loginadmin'); // views/loginadmin.ejs
});

// POST login admin
router.post('/login', async (req, res) => {
    const { username, password } = req.body;

    try {
        const user = await User.findOne({ username, role: 'admin' });
        if (!user) return res.render('loginadmin', { mode, alert: 'ไม่พบผู้ใช้' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.render('loginadmin', { mode, alert: 'รหัสผ่านไม่ถูกต้อง' });

        // สร้าง token 
        const token = jwt.sign({ id: user._id, role: user.role }, 'SECRET_KEY', { expiresIn: '1h' });
        res.redirect('/admin/dashboard');

    } catch (err) {
        res.status(500).send('เกิดข้อผิดพลาด');
    }
});

router.get('/dashboard', async (req, res) => {
    try {
        const repairRequests = await RepairRequests.find()
            .populate('repairDetail')
            .populate('status')
            .populate('user')
            .sort({ requestDate: -1 });


        // ดูข้อมูลแต่ละรายการ
        repairRequests.forEach((req, index) => {
            console.log(`\n--- Request ${index + 1} ---`);
            console.log('ID:', req._id);
            console.log('RepairDetail:', req.repairDetail);
            console.log('Status:', req.status);
            console.log('User:', req.user);
        });

        const repairs = repairRequests.map(req => {
            // ตรวจสอบว่า populate สำเร็จหรือไม่
            if (!req.repairDetail || !req.status) {
                console.error('Missing data for request:', req._id);
                return null;
            }

            let statusCode = 'pending';
            if (req.status.statusName === 'รอดำเนินการ') {
                statusCode = 'pending';
            } else if (req.status.statusName === 'กำลังดำเนินการ') {
                statusCode = 'inprogress';
            } else if (req.status.statusName === 'เสร็จสิ้น') {
                statusCode = 'completed';
            }

            return {
                _id: req._id,
                reporter_name: req.user?.name || 'ไม่ระบุ',
                reporter_email: req.user?.email || 'ไม่ระบุ',
                building_name: req.repairDetail.building_name,
                floor: req.repairDetail.floor,
                room: req.repairDetail.room,
                table_number: req.repairDetail.table_number,
                note: req.repairDetail.note,
                item_name: req.repairDetail.item_name,
                problem_description: req.repairDetail.problem_description,
                createdAt: req.requestDate,
                status: statusCode,
                statusName: req.status.statusName
            };
        }).filter(item => item !== null); // กรองข้อมูลที่เป็น null ออก


        res.render('dashboard', { repairs });
    } catch (err) {
        console.error('Error loading dashboard:', err);
        res.status(500).send('เกิดข้อผิดพลาด: ' + err.message);
    }
});

module.exports = router;