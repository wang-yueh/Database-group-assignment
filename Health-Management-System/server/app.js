const express = require('express');
const cors = require('cors');
const { pool } = require('./database');

const app = express();
app.use(cors());
app.use(express.json());

/* ==================== 1. 登录与注册 ==================== */
app.post('/api/login', async (req, res) => {
  const { userId, password } = req.body; // 前端传过来的账号实际是 user_id
  try {
    const [rows] = await pool.query(
      'SELECT * FROM users WHERE user_id=? AND password=?',
      [userId, password]
    );
    if (rows.length === 0) {
      return res.status(401).json({ success: false, message: '账号或密码错误' });
    }
    // 登录成功，剔除密码返回
    const user = rows[0];
    delete user.password;
    res.json({ success: true, user });
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: '服务器错误' });
  }
});

app.post('/api/register', async (req, res) => {
  const { user_id, password, birth_ym, gender } = req.body;
  if (!user_id || !password) {
    return res.status(400).json({ success: false, message: '用户名和密码不能为空' });
  }
  if (!birth_ym || !gender) {
    return res.status(400).json({ success: false, message: '请填写性别和出生年月' });
  }
  try {
    const [exist] = await pool.query('SELECT user_id FROM users WHERE user_id=?', [user_id]);
    if (exist.length > 0) {
      return res.status(400).json({ success: false, message: '该用户名已被注册' });
    }
    // users 表中 birth_ym、gender 为非空字段，其余身体指标允许为空，注册后再补充
    await pool.query(
      'INSERT INTO users (user_id, password, birth_ym, gender) VALUES (?, ?, ?, ?)',
      [user_id, password, birth_ym, gender]
    );
    res.json({ success: true, message: '注册成功' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: '注册失败：' + e.message });
  }
});

/* ==================== 2. 用户信息 ==================== */
app.get('/api/user/:userId', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE user_id=?', [req.params.userId]);
    res.json(rows[0] || null);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.put('/api/user/:userId', async (req, res) => {
  const {
    birth_ym, gender, height_cm, weight_kg, body_fat_pct,
    waist_cm, systolic_bp, diastolic_bp, resting_hr, activity_level
  } = req.body;
  try {
    await pool.query(
      `UPDATE users SET birth_ym=?, gender=?, height_cm=?, weight_kg=?, 
       body_fat_pct=?, waist_cm=?, systolic_bp=?, diastolic_bp=?, 
       resting_hr=?, activity_level=? WHERE user_id=?`,
      [birth_ym, gender, height_cm, weight_kg, body_fat_pct, 
       waist_cm, systolic_bp, diastolic_bp, resting_hr, activity_level, req.params.userId]
    );
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/* ==================== 3. 膳食日志 ==================== */
app.get('/api/diet/:userId', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM diet_records WHERE user_id=? ORDER BY record_date DESC, id DESC',
      [req.params.userId]
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/diet', async (req, res) => {
  const { user_id, record_date, meal, food_name, portion, calories_kcal, food_category, note } = req.body;
  try {
    const [result] = await pool.query(
      `INSERT INTO diet_records 
       (user_id, record_date, meal, food_name, portion, calories_kcal, food_category, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [user_id, record_date, meal, food_name, portion, calories_kcal, food_category, note]
    );
    res.json({ success: true, id: result.insertId });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.put('/api/diet/:id', async (req, res) => {
  const { record_date, meal, food_name, portion, calories_kcal, food_category, note } = req.body;
  try {
    const [result] = await pool.query(
      `UPDATE diet_records 
       SET record_date=?, meal=?, food_name=?, portion=?, calories_kcal=?, food_category=?, note=?
       WHERE id=?`,
      [record_date, meal, food_name, portion, calories_kcal, food_category, note, req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, error: '记录不存在' });
    }
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete('/api/diet/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM diet_records WHERE id=?', [req.params.id]);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/* ==================== 4. 运动日志 ==================== */
app.get('/api/exercise/:userId', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM exercise_records WHERE user_id=? ORDER BY record_date DESC, id DESC',
      [req.params.userId]
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/exercise', async (req, res) => {
  const { user_id, record_date, exercise_type, duration_min, intensity, calories_burned } = req.body;
  try {
    const [result] = await pool.query(
      `INSERT INTO exercise_records 
       (user_id, record_date, exercise_type, duration_min, intensity, calories_burned)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [user_id, record_date, exercise_type, duration_min, intensity, calories_burned]
    );
    res.json({ success: true, id: result.insertId });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete('/api/exercise/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM exercise_records WHERE id=?', [req.params.id]);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/* ==================== 5. 目标管理 ==================== */
app.get('/api/goals/:userId', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM goals WHERE user_id=?', [req.params.userId]);
    res.json(rows[0] || null);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.put('/api/goals/:userId', async (req, res) => {
  const {
    current_weight_kg, target_weight_kg, target_date,
    goal_type, daily_target_kcal, weekly_exercise_min
  } = req.body;
  const uid = req.params.userId;
  try {
    // goals 表的非空字段在首次保存时使用默认值，避免 INSERT 失败
    const today = new Date().toISOString().split('T')[0];
    const [rows] = await pool.query('SELECT * FROM goals WHERE user_id=?', [uid]);

    if (rows.length === 0) {
      await pool.query(
        `INSERT INTO goals 
         (user_id, current_weight_kg, target_weight_kg, target_date, goal_type, daily_target_kcal, weekly_exercise_min)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          uid,
          current_weight_kg ?? 0,
          target_weight_kg ?? current_weight_kg ?? 0,
          target_date || today,
          goal_type || '维持',
          daily_target_kcal ?? 1800,
          weekly_exercise_min ?? 150
        ]
      );
    } else {
      const cur = rows[0];
      await pool.query(
        `UPDATE goals SET current_weight_kg=?, target_weight_kg=?, target_date=?,
         goal_type=?, daily_target_kcal=?, weekly_exercise_min=? WHERE user_id=?`,
        [
          current_weight_kg ?? cur.current_weight_kg,
          target_weight_kg ?? cur.target_weight_kg,
          target_date || cur.target_date,
          goal_type || cur.goal_type,
          daily_target_kcal ?? cur.daily_target_kcal,
          weekly_exercise_min ?? cur.weekly_exercise_min,
          uid
        ]
      );
    }
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

const PORT = process.env.PORT || 3003;

/* ==================== 注销账户 ==================== */
app.delete('/api/user/:userId', async (req, res) => {
  const { userId } = req.params;
  
  // const { password } = req.body;

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction(); // 开启事务

    await connection.query('DELETE FROM diet_records WHERE user_id=?', [userId]);
    await connection.query('DELETE FROM exercise_records WHERE user_id=?', [userId]);
    await connection.query('DELETE FROM goals WHERE user_id=?', [userId]);

    const [result] = await connection.query('DELETE FROM users WHERE user_id=?', [userId]);

    if (result.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: '用户不存在' });
    }

    await connection.commit(); // 提交事务
    res.json({ success: true, message: '账户已注销' });
  } catch (error) {
    await connection.rollback();
    console.error(error);
    res.status(500).json({ success: false, message: '注销失败，请稍后重试' });
  } finally {
    connection.release();
  }
});

app.listen(PORT, () => {
  console.log(`Backend started on http://localhost:${PORT}`);
});