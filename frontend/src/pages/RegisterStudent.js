import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card, Input, Button, Alert, Toast, Select } from '../components/UI';
import { authAPI, publicAPI } from '../utils/api';

const RegisterStudent = () => {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    email: '',
    full_name: '',
    roll_number: '',
    phone: '',
    address: '',
    parent_contact: '',
    course_id: '',
    class_id: ''
  });
  const [courses, setCourses] = useState([]);
  const [classes, setClasses] = useState([]);
  const [filteredClasses, setFilteredClasses] = useState([]);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadCoursesAndClasses();
  }, []);

  useEffect(() => {
    if (formData.course_id) {
      const courseClasses = classes.filter(c => c.course_id == formData.course_id);
      setFilteredClasses(courseClasses);
      setFormData(prev => ({ ...prev, class_id: '' }));
    } else {
      setFilteredClasses([]);
    }
  }, [formData.course_id, classes]);

  const loadCoursesAndClasses = async () => {
    try {
      const [coursesRes, classesRes] = await Promise.all([
        publicAPI.getCourses(),
        publicAPI.getClasses()
      ]);
      setCourses(coursesRes.data);
      setClasses(classesRes.data);
    } catch (error) {
      setError('Failed to load courses and classes');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await authAPI.registerStudent(formData);
      setToast({ type: 'success', message: 'Registration successful! Please wait for admin approval.' });
      setTimeout(() => navigate('/login'), 2000);
    } catch (error) {
      setError(error.response?.data?.message || 'Registration failed');
    }

    setLoading(false);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#f5f5f5',
      backgroundImage: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: '2rem'
    }}>
      <div style={{ width: '100%', maxWidth: '500px' }}>
        <Card style={{ textAlign: 'center' }}>
          <div style={{ marginBottom: '2rem' }}>
            <h1 style={{
              color: '#2c3e50',
              marginBottom: '0.5rem',
              fontSize: '1.8rem'
            }}>
              Student Registration
            </h1>
            <p style={{ color: '#7f8c8d', margin: 0 }}>
              Create your student account
            </p>
          </div>

          {error && <Alert type="error" message={error} />}

          <form onSubmit={handleSubmit}>
            <Input
              label="Username"
              name="username"
              value={formData.username}
              onChange={handleChange}
              required
            />

            <Input
              label="Password"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              required
            />

            <Input
              label="Full Name"
              name="full_name"
              value={formData.full_name}
              onChange={handleChange}
              required
            />

            <Input
              label="Email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              required
            />

            <Select
              label="Course"
              name="course_id"
              value={formData.course_id}
              onChange={handleChange}
              options={courses.map(c => ({ value: c.id, label: `${c.name} (${c.code})` }))}
              required
            />

            <Select
              label="Class"
              name="class_id"
              value={formData.class_id}
              onChange={handleChange}
              options={filteredClasses.map(c => ({ value: c.id, label: c.name }))}
              disabled={!formData.course_id}
              required
            />

            <Input
              label="Roll Number"
              name="roll_number"
              value={formData.roll_number}
              onChange={handleChange}
              required
            />

            <Input
              label="Phone"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
            />

            <Input
              label="Address"
              name="address"
              value={formData.address}
              onChange={handleChange}
            />

            <Input
              label="Parent Contact"
              name="parent_contact"
              value={formData.parent_contact}
              onChange={handleChange}
            />

            <Button
              type="submit"
              disabled={loading}
              style={{ width: '100%', marginTop: '1rem' }}
            >
              {loading ? 'Registering...' : 'Register'}
            </Button>
          </form>

          <div style={{ marginTop: '1.5rem' }}>
            <Link to="/login">
              <Button variant="secondary" style={{ fontSize: '0.9rem' }}>
                Back to Login
              </Button>
            </Link>
          </div>
        </Card>
        
        {toast && (
          <Toast 
            type={toast.type} 
            message={toast.message} 
            onClose={() => setToast(null)} 
          />
        )}
      </div>
    </div>
  );
};

export default RegisterStudent;