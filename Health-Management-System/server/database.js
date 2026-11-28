const mysql = require('mysql2/promise');
const path = require('path');
// 始终读取 server/.env，避免从项目根目录启动时读不到配置
require('dotenv').config({ path: path.join(__dirname, '.env') });

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  waitForConnections: true,
  connectionLimit: 10,
  // DATE/DATETIME 直接返回 'YYYY-MM-DD' 字符串，避免时区偏移导致日期错一天
  dateStrings: true,
});

module.exports = { pool };