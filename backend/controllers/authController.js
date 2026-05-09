const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/database');

const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required' });
    }

    const [users] = await db.execute(
      'SELECT * FROM users WHERE username = ?',
      [username]
    );

    if (users.length === 0) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const user = users[0];
    
    // Simple password comparison (no hashing)
    if (password !== user.password) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Check if user is approved (admin is always approved)
    if (user.role !== 'admin' && !user.approved) {
      return res.status(403).json({ message: "You don't have permission to enter into the system. Please wait for admin approval." });
    }

    const token = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    });

    res.json({
      message: 'Login successful',
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        full_name: user.full_name,
        email: user.email
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const logout = (req, res) => {
  res.clearCookie('token');
  res.json({ message: 'Logout successful' });
};

const getProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    let profileData = {};

    if (req.user.role === 'teacher') {
      const [teachers] = await db.execute(`
        SELECT t.*, c.name as class_name, c.semester, co.name as course_name
        FROM teachers t
        LEFT JOIN classes c ON t.class_id = c.id
        LEFT JOIN courses co ON c.course_id = co.id
        WHERE t.user_id = ?
      `, [userId]);
      profileData = teachers[0] || {};
    } else if (req.user.role === 'student') {
      const [students] = await db.execute(`
        SELECT s.*, c.name as class_name, c.semester, co.name as course_name
        FROM students s
        LEFT JOIN classes c ON s.class_id = c.id
        LEFT JOIN courses co ON c.course_id = co.id
        WHERE s.user_id = ?
      `, [userId]);
      profileData = students[0] || {};
    }

    res.json({
      user: {
        id: req.user.id,
        username: req.user.username,
        role: req.user.role,
        full_name: req.user.full_name,
        email: req.user.email
      },
      profile: profileData
    });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Registration for teachers and students
const registerTeacher = async (req, res) => {
  try {
    const { username, password, email, full_name, phone, address, qualification } = req.body;
    
    // Check if username already exists
    const [existingUser] = await db.execute('SELECT id FROM users WHERE username = ?', [username]);
    if (existingUser.length > 0) {
      return res.status(400).json({ message: 'Username already exists' });
    }
    
    // Create user account (not approved by default)
    const [userResult] = await db.execute(
      'INSERT INTO users (username, password, role, email, full_name, approved) VALUES (?, ?, ?, ?, ?, ?)',
      [username, password, 'teacher', email, full_name, false]
    );
    
    // Create teacher profile
    await db.execute(
      'INSERT INTO teachers (user_id, phone, address, qualification) VALUES (?, ?, ?, ?)',
      [userResult.insertId, phone, address, qualification]
    );
    
    res.status(201).json({ message: 'Registration successful. Please wait for admin approval.' });
  } catch (error) {
    res.status(500).json({ message: 'Registration failed', error: error.message });
  }
};

const registerStudent = async (req, res) => {
  try {
    const { username, password, email, full_name, roll_number, phone, address, parent_contact, class_id } = req.body;
    
    // Check if username already exists
    const [existingUser] = await db.execute('SELECT id FROM users WHERE username = ?', [username]);
    if (existingUser.length > 0) {
      return res.status(400).json({ message: 'Username already exists' });
    }
    
    // Create user account (not approved by default)
    const [userResult] = await db.execute(
      'INSERT INTO users (username, password, role, email, full_name, approved) VALUES (?, ?, ?, ?, ?, ?)',
      [username, password, 'student', email, full_name, false]
    );
    
    // Create student profile with class_id
    await db.execute(
      'INSERT INTO students (user_id, roll_number, phone, address, parent_contact, class_id) VALUES (?, ?, ?, ?, ?, ?)',
      [userResult.insertId, roll_number, phone, address, parent_contact, class_id]
    );
    
    res.status(201).json({ message: 'Registration successful. Please wait for admin approval.' });
  } catch (error) {
    res.status(500).json({ message: 'Registration failed', error: error.message });
  }
};

module.exports = { login, logout, getProfile, registerTeacher, registerStudent };