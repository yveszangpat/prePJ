const express = require('express');
const router = express.Router();
const User = require('../models/User');
const RepairRequest = require('../models/RepairRequests');
const RepairStatus = require('../models/RepairStatus');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { authenticateToken, JWT_SECRET } = require("./auth");




router.get('/logintech', (req, res) => {
    const mode = req.query.mode === 'register' ? 'register' : 'login';
    res.render('logintech', { mode, alert: null });
});


router.post('/logintech', async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.render('logintech', { mode: 'logintech', alert: 'กรุณากรอกข้อมูลให้ครบถ้วน' });
    }

    try {
        const user = await User.findOne({ username });

        if (!user) {
            return res.render('logintech', { mode: 'logintech', alert: 'ไม่พบผู้ใช้' });
        }

        // ตรวจสอบ role ก่อน
        if (user.role !== 'technician') {
            return res.render('logintech', { mode: 'logintech', alert: 'ผู้ใช้ไม่มีสิทธิ์เข้าระบบช่างเทคนิค' });
        }

        const match = await bcrypt.compare(password, user.password);
        if (!match) {
            return res.render('logintech', { mode: 'logintech', alert: 'รหัสผ่านไม่ถูกต้อง' });
        }

        // สร้าง JWT token
        const token = jwt.sign(
            { id: user._id, role: user.role },
            JWT_SECRET,
            { expiresIn: '1h' }
        );

        // เก็บ token ลง cookie
        res.cookie('token', token, {
            httpOnly: true,
            secure: false,
            maxAge: 3600000,
        });

        return res.redirect('/technician/task');
    } catch (err) {
        console.error(err);
        return res.render('logintech', { mode: 'logintech', alert: 'เกิดข้อผิดพลาด กรุณาลองใหม่' });
    }
});


router.post('/registertech', async (req, res) => {
    const { username, name, password, email, phone } = req.body;

    if (!username || !name || !password || !email) {
        return res.render('registertech', { mode: 'registertech', alert: 'กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน' });
    }

    try {
        const existingUser = await User.findOne({ $or: [{ username }, { email }] });
        if (existingUser) {
            return res.render('logintech', { mode: 'registertech', alert: 'Username หรือ Email ถูกใช้งานแล้ว' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newUser = new User({
            username,
            name,
            password: hashedPassword,
            email,
            phone,
            role: 'technician',
        });

        await newUser.save();


        return res.render('logintech', { mode: 'logintech', alert: 'สมัครสมาชิกสำเร็จ! กรุณาเข้าสู่ระบบ' });
    } catch (err) {
        console.error(err);
        return res.render('logintech', { mode: 'registertech', alert: 'เกิดข้อผิดพลาดในการสมัครสมาชิก' });
    }
});


router.get('/profiletech', authenticateToken, async (req, res) => {
    try {
        const userId = req.user?.id; // middleware decode ดึง userId จาก token
        if (!userId) return res.redirect('/technicain/logintech');

        const user = await User.findById(userId).lean();
        if (!user) return res.redirect('/technicain/logintech');

        res.render('profiletech', { user });
    } catch (err) {
        console.error(err);
        res.render('profiletech', { user: null, alert: 'เกิดข้อผิดพลาด กรุณาลองใหม่' });
    }
});


router.post('/profiletech', authenticateToken, async (req, res) => {
    try {
        const userId = req.user?.id; 
        if (!userId) return res.redirect('/technicain/logintech'); 

        const { name, email, phone, password } = req.body; //ดึงค่าที่มาจากform(body)
        const updateData = { name, email, phone };

        // ถ้ามีการเปลี่ยนรหัสผ่าน ให้แฮชรหัสผ่านใหม่ด้วย
        if (password && password.trim() !== '') {
            const salt = await bcrypt.genSalt(10);
            updateData.password = await bcrypt.hash(password, salt);
        }

        await User.findByIdAndUpdate(userId, updateData);

        const user = await User.findById(userId).lean();
        res.render('profiletech', { user, alert: 'อัปเดตข้อมูลเรียบร้อยแล้ว!' });
    } catch (err) {
        console.error(err);
        res.render('profiletech', { user: req.body, alert: 'เกิดข้อผิดพลาด ไม่สามารถบันทึกได้' });
    }
});


router.get('/task', authenticateToken, async (req, res) => {
    try {
        // ค้นหา status "รอดำเนินการ" ก่อน
        const pendingStatus = await RepairStatus.findOne({ statusName: 'รอดำเนินการ' });

        if (!pendingStatus) {
            return res.render('task', { repairRequests: [] });
        }

        // ค้นหางานที่มีสถานะรอดำเนินการ
        const repairRequests = await RepairRequest.find({
            status: pendingStatus._id
        })
            .populate('status')
            .populate('repairDetail')
            .populate('user')
            .sort({ requestDate: -1 });


        res.render('task', { repairRequests });
    } catch (err) {
        console.error(err);
        res.status(500).send('เกิดข้อผิดพลาด');
    }
});

router.post('/task/:id/accept', async (req, res) => {
    try {
        const requestId = req.params.id;
        console.log('Accept Request ID:', requestId);

        // หา repair request ทีละงาน
        const repairRequest = await RepairRequest.findById(requestId);

        if (!repairRequest) {
            console.log('RepairRequest not found');
            return res.status(404).send('ไม่พบรายการซ่อม');
        }

        // ค้นหา Status "กำลังดำเนินการ"
        const inProgressStatus = await RepairStatus.findOne({ statusName: 'กำลังดำเนินการ' });

        if (!inProgressStatus) {
            // ถ้ายังไม่มีให้สร้างขึ้นมา
            const newStatus = await RepairStatus.create({
                statusName: 'กำลังดำเนินการ',
                updatedAt: Date.now()
            });

            await RepairRequest.findByIdAndUpdate(
                requestId,
                {
                    status: newStatus._id,
                    updatedAt: Date.now()
                }
            );
        } else {
            // อัปเดต RepairRequest ให้ชี้ไปที่ Master Status
            await RepairRequest.findByIdAndUpdate(
                requestId,
                {
                    status: inProgressStatus._id,
                    updatedAt: Date.now()
                }
            );
        }


        res.redirect('/technician/task');
    } catch (err) {
        console.error(err);
        res.status(500).send('ไม่สามารถอัปเดตสถานะได้');
    }
});


router.get('/mytask', authenticateToken, async (req, res) => {
    try {
        // ดึงงานทั้งหมด พร้อม populate status, repairDetail, user
        // populate เป็นฟีเจอร์ของ Mongoose ที่ใช้สำหรับ ดึงข้อมูลจาก collection อื่นมาแทนค่า ObjectId ที่เก็บอยู่ใน document ปกติ
        const repairRequests = await RepairRequest.find()
            .populate('status')
            .populate('repairDetail')
            .populate('user')
            .sort({ requestDate: -1 });

        // แยกงานเป็นสองกลุ่ม
        const inProgress = repairRequests.filter(r => r.status?.statusName === 'กำลังดำเนินการ');
        const completed = repairRequests.filter(r => r.status?.statusName === 'เสร็จสิ้น');


        res.render('mytask', { inProgress, completed });
    } catch (err) {
        console.error(err);
        res.status(500).send('เกิดข้อผิดพลาด');
    }
});


router.post('/mytask/:id/complete', async (req, res) => {
    try {
        const requestId = req.params.id; // ดึง ID งานจากพารามิเตอร์

        const repairRequest = await RepairRequest.findById(requestId); // หา repair request ทีละงาน

        if (!repairRequest) {
            return res.status(404).send('ไม่พบรายการซ่อม');
        }

        // หา RepairStatus ที่ชื่อ “เสร็จสิ้น” ถ้าไม่มี ให้สร้างใหม่
        let completedStatus = await RepairStatus.findOne({ statusName: 'เสร็จสิ้น' }); 

        if (!completedStatus) {
            completedStatus = await RepairStatus.create({
                statusName: 'เสร็จสิ้น',
                updatedAt: Date.now()
            });
        }

        // ใช้ _id ของ status ที่ได้ มาอัปเดต RepairRequestให้เป็นเสร็จสิ้น
        await RepairRequest.findByIdAndUpdate(
            requestId,
            {
                status: completedStatus._id,
                updatedAt: Date.now()
            }
        );

        res.redirect('/technician/mytask');
    } catch (err) {
        console.error(err);
        res.status(500).send('ไม่สามารถอัปเดตสถานะได้');
    }
});

module.exports = router;