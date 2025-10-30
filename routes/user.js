const express = require('express');
const router = express.Router();
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const RepairRequest = require("../models/RepairRequests");
const RepairStatus = require("../models/RepairStatus");
const Repair = require("../models/RepairDetail");
const { authenticateToken, JWT_SECRET } = require("./auth");


router.get('/login', (req, res) => {
  const mode = req.query.mode === 'register' ? 'register' : 'login';
  res.render('login', { mode, alert: null });
});


router.get('/repair', (req, res) => {
  res.render('repair-request');
});

router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.render('login', { mode: 'login', alert: 'กรุณากรอกข้อมูลให้ครบถ้วน' });
  }

  try {
    const user = await User.findOne({ username });
    if (!user) {
      return res.render('login', { mode: 'login', alert: 'ไม่พบผู้ใช้' });
    }


    if (user.role !== 'user') {
      return res.render('login', { mode: 'login', alert: 'บัญชีนี้ไม่สามารถเข้าสู่ระบบผู้ใช้ได้' });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.render('login', { mode: 'login', alert: 'รหัสผ่านไม่ถูกต้อง' });
    }

    // สร้าง token 
    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '1h' });
    // login สำเร็จและเก็บ เก็บ Token ใน Cookie ด้วย เพื่อที่จะดึงข้อมูลมาแก้ไขโปรไฟล์ต่อได้
    res.cookie("token", token, {
      httpOnly: true, // ป้องกัน JS access (ปลอดภัยกว่า localStorage)
      secure: false,  // ถ้าใช้ HTTPS จริงค่อยเปลี่ยนเป็น true
      maxAge: 3600000 // อายุ 1 ชั่วโมง
    });

    //user loginเสร็จ tokenจะถูกเก็บใน cookieอัตโนมัติและทุก requestต่อไป /profileจะมี tokenให้ตรวจสอบได้
    res.redirect('/user/repair');

    console.log(token)
  } catch (err) {
    console.error(err);
    res.render('login', { mode: 'login', alert: 'เกิดข้อผิดพลาด กรุณาลองใหม่' });
  }
});


router.post('/register', async (req, res) => {
  const { username, name, password, email, phone } = req.body;

  if (!username || !name || !password || !email) {
    return res.render('login', { mode: 'register', alert: 'กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน' });
  }

  try {
    const existingUser = await User.findOne({ $or: [{ username }, { email }] });
    if (existingUser) {
      return res.render('login', { mode: 'register', alert: 'Username หรือ Email ถูกใช้งานแล้ว' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      username,
      name,
      password: hashedPassword,
      email,
      phone,
      role: 'user'
    });

    await newUser.save();

    res.render('login', { mode: 'login', alert: 'สมัครสมาชิกสำเร็จ! กรุณาเข้าสู่ระบบ' });
    console.log(token)
  } catch (err) {
    console.error(err);
    res.render('login', { mode: 'register', alert: 'เกิดข้อผิดพลาดในการสมัครสมาชิก' });
  }
});


router.post("/repairs", authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const {
      building_name,
      floor,
      room,
      table_number,
      note,
      item_name,
      problem_description
    } = req.body;


    const user = await User.findById(req.user.id);

    const repairDetail = new Repair({
      reporter_name: user.name,
      reporter_email: user.email,
      building_name,
      floor,
      room,
      table_number,
      note,
      item_name,
      problem_description
    });
    await repairDetail.save();
    console.log("✅ RepairDetail saved:", repairDetail._id);

    // 2.RepairStatus
    let pendingStatus = await RepairStatus.findOne({ statusName: 'รอดำเนินการ' });
    if (!pendingStatus) {
      pendingStatus = new RepairStatus({ statusName: 'รอดำเนินการ' });
      await pendingStatus.save();
    }
    console.log("✅ Status found/created:", pendingStatus._id);

    //สร้าง RepairRequest
    const repairRequest = new RepairRequest({
      user: userId,
      repairDetail: repairDetail._id,
      status: pendingStatus._id
    });


    await repairRequest.save();

    res.redirect('/user/repair');
  } catch (err) {
    console.error("❌ ERROR:", err.message);
    console.error("Full error:", err);
    res.status(500).send("เกิดข้อผิดพลาด: " + err.message);
  }
});



router.get('/profile', authenticateToken, async (req, res) => {
  try {
    // สมมติว่า user id เก็บใน หรือ token
    const userId = req.user?.id; // ถ้าใช้ JWT ให้ middleware decode
    if (!userId) return res.redirect('/user/login');

    const user = await User.findById(userId).lean();
    if (!user) return res.redirect('/user/login');

    res.render('profile', { user, alert: null });
  } catch (err) {
    console.error(err);
    res.render('profile', { user: null, alert: 'เกิดข้อผิดพลาด กรุณาลองใหม่' });
  }
});

// POST อัปเดตข้อมูลส่วนตัว
router.post('/profile', authenticateToken, async (req, res) => {
  try {
    const userId = req.user?.id; // จาก JWT middleware
    if (!userId) return res.redirect('/user/login');

    const { name, email, phone, password } = req.body;
    const updateData = { name, email, phone };

    if (password && password.trim() !== '') {
      const salt = await bcrypt.genSalt(10);
      updateData.password = await bcrypt.hash(password, salt);
    }

    await User.findByIdAndUpdate(userId, updateData);

    const user = await User.findById(userId).lean();
    res.render('profile', { user, alert: 'อัปเดตข้อมูลเรียบร้อยแล้ว!' });
  } catch (err) {
    console.error(err);
    res.render('profile', { user: req.body, alert: 'เกิดข้อผิดพลาด ไม่สามารถบันทึกได้' });
  }
});


router.get('/status', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id; // user ปัจจุบันจาก JWT

    // ดึงงานของผู้ใช้เท่านั้น
    const repairRequests = await RepairRequest.find({ user: userId })
      .populate('status')
      .populate('repairDetail')
      .sort({ createdAt: -1 })
      .lean();

    // แบ่งกลุมงานตามสถานะ
    const pending = repairRequests.filter(r => r.status?.statusName === 'รอดำเนินการ');
    const inProgress = repairRequests.filter(r => r.status?.statusName === 'กำลังดำเนินการ');
    const completed = repairRequests.filter(r => r.status?.statusName === 'เสร็จสิ้น');

    res.render('status', { pending, inProgress, completed });
  } catch (err) {
    console.error(err);
    res.status(500).send('เกิดข้อผิดพลาด ไม่สามารถดึงข้อมูลสถานะงานได้');
  }
});

module.exports = router;
