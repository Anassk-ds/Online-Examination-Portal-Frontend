import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTheme } from './useTheme.js';
import { registerUser, loginUser } from './apiClient.js';
import { FiSun, FiMoon, FiEye, FiEyeOff, FiArrowLeft } from 'react-icons/fi';
import './adminLogin.css';

// Admins still sign in with email + password (students use the exam passcode
// on the main /login page). The old two-panel slider is gone - this is its own page.
const AdminLogin = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [masterCode, setMasterCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const storedRole = localStorage.getItem('userRole');
    const storedEmail = localStorage.getItem('userEmail');
    if (storedRole && storedEmail) {
      navigate(storedRole === 'admin' ? '/admin' : '/dashboard');
    }
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!email.trim() || !password.trim() || (isRegister && !name.trim())) {
      return setError('Please fill in all fields.');
    }
    if (isRegister && !masterCode.trim()) {
      return setError('Master Admin verification code is required.');
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        const data = await registerUser({ name, email, password, role: 'admin', masterCode });
        setSuccess(data.message);
        setIsRegister(false);
        setName(''); setPassword(''); setMasterCode('');
      } else {
        const data = await loginUser({ email, password, role: 'admin' });
        localStorage.setItem('userEmail', data.user.email);
        localStorage.setItem('userName', data.user.name);
        localStorage.setItem('userRole', data.user.role);
        navigate('/admin');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="al-page page-fade-in">
      <Link to="/login" className="theme-toggle-btn btn-animated al-back">
        <FiArrowLeft /> Student login
      </Link>
      <button onClick={toggleTheme} className="theme-toggle-btn btn-animated al-theme">
        {theme === 'light' ? <FiMoon /> : <FiSun />}
      </button>

      <div className="portal-card portal-card-dark card-animated">
        <div className="portal-header">
          <h2 style={{ color: '#f9fafb' }}>Admin Console</h2>
          <p style={{ color: '#9ca3af' }}>Secure Infrastructure Access</p>
        </div>

        {error && <div className="alert-error">{error}</div>}
        {success && <div className="alert-success">{success}</div>}

        <form onSubmit={handleSubmit} className="portal-form">
          {isRegister && (
            <div className="portal-field">
              <label className="portal-label-dark">Full Name</label>
              <input type="text" placeholder="Your full name" value={name} onChange={(e) => setName(e.target.value)} className="portal-input-dark input-animated" />
            </div>
          )}
          <div className="portal-field">
            <label className="portal-label-dark">Admin Email</label>
            <input type="email" placeholder="admin@university.com" value={email} onChange={(e) => setEmail(e.target.value)} className="portal-input-dark input-animated" />
          </div>
          <div className="portal-field">
            <label className="portal-label-dark">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="portal-input-dark input-animated"
                style={{ paddingRight: '40px' }}
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="password-toggle-btn password-toggle-btn-dark" aria-label="Toggle password visibility">
                {showPassword ? <FiEyeOff /> : <FiEye />}
              </button>
            </div>
          </div>

          {isRegister && (
            <div className="portal-field">
              <label className="portal-label-dark">Master Admin Verification Code</label>
              <input type="text" placeholder="Verification code" value={masterCode} onChange={(e) => setMasterCode(e.target.value)} className="portal-input-dark input-animated" />
            </div>
          )}

          {!isRegister && (
            <div className="portal-forgot-row">
              <Link to="/forgot-password" className="portal-link-dark btn-animated">Forgot password?</Link>
            </div>
          )}

          <button type="submit" className="portal-btn-admin btn-animated" disabled={submitting}>
            {submitting ? 'Please wait…' : isRegister ? 'Create Admin Account' : 'Sign In'}
          </button>

          <div className="portal-toggle-row">
            <span onClick={() => { setError(''); setSuccess(''); setIsRegister(!isRegister); }} className="portal-link-dark btn-animated">
              {isRegister ? 'Return to Standard Admin Login' : 'New Admin? Register Here'}
            </span>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdminLogin;
