const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Get all courses (public access for registration)
router.get('/courses', async (req, res) => {
  try {
    const [courses] = await db.execute('SELECT id, name, code FROM courses ORDER BY name');
    res.json(courses);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching courses', error: error.message });
  }
});

// Get all classes (public access for registration)
router.get('/classes', async (req, res) => {
  try {
    const [classes] = await db.execute(`
      SELECT c.id, c.name, c.course_id, co.name as course_name 
      FROM classes c
      JOIN courses co ON c.course_id = co.id
      ORDER BY co.name, c.name
    `);
    res.json(classes);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching classes', error: error.message });
  }
});

module.exports = router;