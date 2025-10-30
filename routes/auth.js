const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

require('dotenv').config();
const JWT_SECRET = process.env.JWT_SECRET;

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  // ถ้าไม่มีใน header ลองดูจาก cookie
  const finalToken = token || req.cookies?.token;

  if (!finalToken) {
    return res.status(401).json({ message: 'ไม่พบ Token' });
  }

  jwt.verify(finalToken, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Token ไม่ถูกต้อง' });
    }
    req.user = user;
    next();
    console.log(token)
  });
};

// เอาไว้ตรวจสอบว่า user คนนี้ “ล็อกอินอยู่” และ token ถูกต้องไหม
// ถ้าไม่ผ่าน middleware ตัวนี้จะไม่ให้เข้าหน้านี้

module.exports = { router, authenticateToken, JWT_SECRET };