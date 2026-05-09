import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Navigate, Link } from 'react-router-dom';
import { Card, Input, Button, Alert } from '../components/UI';

const Login = () => {
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, user } = useAuth();

  // Redirect if already logged in
  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await login(credentials.username, credentials.password);

    if (!result.success) {
      setError(result.message);
    }
    // No need to manually redirect - useAuth will handle it

    setLoading(false);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setCredentials(prev => ({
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
      backgroundImage: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
    }}>
      <div style={{ width: '100%', maxWidth: '400px', padding: '2rem' }}>
        <Card style={{ textAlign: 'center' }}>
          <div style={{ marginBottom: '2rem' }}>
            <h1 style={{
              color: '#2c3e50',
              marginBottom: '0.5rem',
              fontSize: '2rem'
            }}>
              ClassMate
            </h1>
            <p style={{ color: '#7f8c8d', margin: 0 }}>
              Student Management System
            </p>
          </div>

          {error && <Alert type="error" message={error} />}

          <form onSubmit={handleSubmit}>
            <Input
              label="Username"
              name="username"
              value={credentials.username}
              onChange={handleChange}
              placeholder="Enter your username"
              required
            />

            <Input
              label="Password"
              name="password"
              type="password"
              value={credentials.password}
              onChange={handleChange}
              placeholder="Enter your password"
              required
            />

            <Button
              type="submit"
              disabled={loading}
              style={{ width: '100%', marginTop: '1rem' }}
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
            <p style={{ color: '#7f8c8d', margin: '0 0 1rem 0' }}>
              Don't have an account?
            </p>
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
              <Link to="/register/teacher">
                <Button variant="secondary" style={{ fontSize: '0.9rem', padding: '0.5rem 1rem' }}>
                  Register as Teacher
                </Button>
              </Link>
              <Link to="/register/student">
                <Button variant="secondary" style={{ fontSize: '0.9rem', padding: '0.5rem 1rem' }}>
                  Register as Student
                </Button>
              </Link>
            </div>
          </div>


        </Card>
      </div>
    </div>
  );
};

export default Login;