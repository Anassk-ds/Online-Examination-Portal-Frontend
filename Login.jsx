import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTheme } from './useTheme.js';
import { registerUser, studentLogin } from './apiClient.js';
import { FiSun, FiMoon, FiEye, FiEyeOff, FiArrowLeft, FiFileText, FiClock, FiCheckCircle, FiAward } from 'react-icons/fi';
import './studentLogin.css';

const COLLEGE_NAME = 'Chalapathi Institute of Technology';

const emptyForm = { name: '', email: '', rollNumber: '', branch: '', batch: '' };

const Login = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  // 'login' or 'register'. Login has two steps: first the email, then the passcode.
  const [mode, setMode] = useState('login');
  const [step, setStep] = useState('email');

  const [email, setEmail] = useState('');
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Already signed in? Skip the login page.
  useEffect(() => {
    const storedRole = localStorage.getItem('userRole');
    const storedEmail = localStorage.getItem('userEmail');
    if (storedRole && storedEmail) {
      navigate(storedRole === 'admin' ? '/admin' : '/dashboard');
    }
  }, [navigate]);

  const clearMessages = () => {
    setError('');
    setSuccess('');
  };

  const handleUsePasscode = (e) => {
    e.preventDefault();
    clearMessages();
    if (!email.trim()) return setError('Please enter your email id.');
    setStep('passcode');
  };

  const handleBack = () => {
    clearMessages();
    setPasscode('');
    setStep('email');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    clearMessages();
    if (!passcode.trim()) return;

    setSubmitting(true);
    try {
      const data = await studentLogin({ email, passcode });
      localStorage.setItem('userEmail', data.user.email);
      localStorage.setItem('userName', data.user.name);
      localStorage.setItem('userRole', data.user.role);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    clearMessages();

    const { name, email: regEmail, rollNumber, branch, batch } = form;
    if (!name.trim() || !regEmail.trim() || !rollNumber.trim() || !branch.trim() || !batch.trim()) {
      return setError('Please fill in all the fields.');
    }

    setSubmitting(true);
    try {
      const data = await registerUser({ ...form, role: 'student' });
      setSuccess(data.message);
      setEmail(regEmail);
      setForm(emptyForm);
      setMode('login');
      setStep('email');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const updateForm = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const switchMode = (nextMode) => {
    clearMessages();
    setMode(nextMode);
    setStep('email');
    setPasscode('');
  };

  return (
    <div className="sl-page page-fade-in">
      <div className="sl-hero" aria-hidden="true">
        <div className="sl-hero-photo" />
        <span className="sl-blob sl-blob-1" />
        <span className="sl-blob sl-blob-2" />
        <span className="sl-blob sl-blob-3" />

        <div className="sl-float sl-float-1"><FiFileText /></div>
        <div className="sl-float sl-float-2"><FiClock /></div>
        <div className="sl-float sl-float-3"><FiCheckCircle /></div>
        <div className="sl-float sl-float-4"><FiAward /></div>

        <div className="sl-hero-caption">
          <h2>Online Examination Portal</h2>
          <span>{COLLEGE_NAME}</span>
        </div>
      </div>

      <div className="sl-main">
        <div className="sl-topbar">
          <Link to="/" className="sl-chip"><FiArrowLeft /> Home</Link>
          <button type="button" onClick={toggleTheme} className="sl-chip" aria-label="Toggle theme">
            {theme === 'light' ? <FiMoon /> : <FiSun />}
          </button>
        </div>

        <div className="sl-content">
          <div className="sl-brand">
            <div className="sl-logo">CIT</div>
            <div>
              <h1>{COLLEGE_NAME}</h1>
              <p>Make sure that you login via email domain</p>
            </div>
          </div>

          {error && <div className="alert-error sl-alert">{error}</div>}
          {success && <div className="alert-success sl-alert">{success}</div>}

          <div className="sl-card">
            {mode === 'login' && step === 'email' && (
              <form onSubmit={handleUsePasscode}>
                <label className="sl-label" htmlFor="sl-email">Enter Your Email Id</label>
                <input
                  id="sl-email"
                  type="email"
                  className="sl-input"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoFocus
                />
                <div className="sl-actions">
                  <button type="submit" className="sl-btn sl-btn-green">Use Passcode</button>
                </div>
              </form>
            )}

            {mode === 'login' && step === 'passcode' && (
              <form onSubmit={handleLogin}>
                <label className="sl-label" htmlFor="sl-passcode">
                  Enter Passcode <span className="sl-label-note">({email.trim()})</span>
                </label>
                <div className="sl-input-wrap">
                  <input
                    id="sl-passcode"
                    type={showPasscode ? 'text' : 'password'}
                    className="sl-input"
                    placeholder="Passcode given by your invigilator"
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    autoFocus
                  />
                  <button type="button" className="sl-eye" onClick={() => setShowPasscode(!showPasscode)} aria-label="Show or hide passcode">
                    {showPasscode ? <FiEyeOff /> : <FiEye />}
                  </button>
                </div>
                <div className="sl-actions">
                  <button type="button" className="sl-btn sl-btn-outline" onClick={handleBack}>Back</button>
                  <button type="submit" className="sl-btn sl-btn-green" disabled={!passcode.trim() || submitting}>
                    {submitting ? 'Please wait…' : 'Continue'}
                  </button>
                </div>
              </form>
            )}

            {mode === 'register' && (
              <form onSubmit={handleRegister}>
                <label className="sl-label">Register to take exams</label>
                <input className="sl-input" placeholder="Full name" value={form.name} onChange={updateForm('name')} />
                <input className="sl-input" type="email" placeholder="Email id" value={form.email} onChange={updateForm('email')} />
                <input className="sl-input" placeholder="Roll number" value={form.rollNumber} onChange={updateForm('rollNumber')} />
                <div className="sl-row">
                  <input className="sl-input" placeholder="Branch (e.g. CSE)" value={form.branch} onChange={updateForm('branch')} />
                  <input className="sl-input" placeholder="Batch (e.g. 2027)" value={form.batch} onChange={updateForm('batch')} />
                </div>
                <div className="sl-actions">
                  <button type="button" className="sl-btn sl-btn-outline" onClick={() => switchMode('login')}>Back</button>
                  <button type="submit" className="sl-btn sl-btn-green" disabled={submitting}>
                    {submitting ? 'Please wait…' : 'Register'}
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="sl-footer-links">
            {mode === 'login' ? (
              <span>New student? <button type="button" onClick={() => switchMode('register')}>Register here</button></span>
            ) : (
              <span>Already registered? <button type="button" onClick={() => switchMode('login')}>Sign in</button></span>
            )}
            <Link to="/admin-login">Admin login</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
