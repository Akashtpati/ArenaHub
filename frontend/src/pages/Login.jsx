import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const { login } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ username: '', email: '', password: '', role: 'ROLE_PLAYER' });
  const [message, setMessage] = useState('');

  const handleToggle = () => setIsLogin(!isLogin);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isLogin) {
        const res = await axios.post('http://localhost:8080/api/auth/signin', {
          username: formData.username,
          password: formData.password
        });
        localStorage.setItem('auth', JSON.stringify(res.data));
        login(res.data);
        setMessage('Login successful!');
      } else {
        const res = await axios.post('http://localhost:8080/api/auth/signup', {
          username: formData.username,
          email: formData.email,
          password: formData.password,
          role: formData.role
        });
        setMessage('Registration successful! Please login.');
        setIsLogin(true);
      }
    } catch (err) {
      setMessage(err.response?.data || 'An error occurred.');
    }
  };

  return (
    <div style={{ maxWidth: '400px', margin: '40px auto' }}>
      <div className="glass-panel">
        <h2 style={{ marginBottom: '24px', textAlign: 'center', color: 'var(--primary)' }}>
          {isLogin ? 'Welcome Back' : 'Create Account'}
        </h2>
        
        {message && (
          <div style={{ padding: '12px', marginBottom: '16px', background: 'rgba(0, 0, 0, 0.1)', borderRadius: '8px', color: 'var(--accent)' }}>
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <input 
            type="text" 
            placeholder="Username" 
            className="input-field" 
            required
            value={formData.username}
            onChange={(e) => setFormData({...formData, username: e.target.value})}
          />
          {!isLogin && (
            <input 
              type="email" 
              placeholder="Email Profile" 
              className="input-field" 
              required
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
            />
          )}
          {!isLogin && (
            <select 
              className="input-field" 
              value={formData.role}
              onChange={(e) => setFormData({...formData, role: e.target.value})}
              style={{ background: 'rgba(0, 0, 0, 0.05)', color: 'black', marginTop: '8px' }}
            >
              <option value="ROLE_PLAYER">I am a Player</option>
              <option value="ROLE_MANAGER">I am a Team Manager</option>
              <option value="ROLE_ADMIN">I am an Administrator</option>
            </select>
          )}
          <input 
            type="password" 
            placeholder="Password" 
            className="input-field" 
            required
            value={formData.password}
            onChange={(e) => setFormData({...formData, password: e.target.value})}
          />
          
          <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '16px' }}>
            {isLogin ? 'Sign In' : 'Sign Up'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '24px', color: 'var(--text-muted)', cursor: 'pointer' }} onClick={handleToggle}>
          {isLogin ? "Don't have an account? Register" : "Already have an account? Login"}
        </p>
      </div>
    </div>
  );
};

export default Login;
