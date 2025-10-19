var express = require('express');
var router = express.Router();

router.get('/', function (req, res) {
  res.render('index', { title: 'ระบบแจ้งซ่อม' });
});

router.get('/repair', function (req, res) {
  res.render('repair-request');
});

router.get('/login', function (req, res) {
  res.render('login');
});

router.get('/dashboard', function (req, res) {
  res.render('dashboard');
});

module.exports = router;