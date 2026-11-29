import React, { useState } from 'react';
import { api } from '../services/api';
import { Flame, Lock, User, Mail, AlertCircle, ShieldCheck } from 'lucide-react';

export default function AuthPage({ 
  isRegister = false, 
  setActivePage, 
  setUser,
  authRedirectTarget = null,
  setAuthRedirectTarget = null
}) {
  // Login form state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Check if there is an active pending AI build or target
  const pendingAIBookmark = sessionStorage.getItem('forge_pending_ai_generate');
  const hasPendingAction = Boolean(pendingAIBookmark || (authRedirectTarget && authRedirectTarget !== 'home'));

  const handleSuccessRedirect = (userObj) => {
    setUser(userObj);

    // If there is a pending AI generate action, redirect back to builder
    if (sessionStorage.getItem('forge_pending_ai_generate')) {
      setActivePage('builder');
      return;
    }

    // If a redirect target was set (e.g. 'mybuilds')
    if (authRedirectTarget) {
      const target = authRedirectTarget;
      if (setAuthRedirectTarget) setAuthRedirectTarget(null);
      setActivePage(target);
      return;
    }

    // Default to builder
    setActivePage('builder');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      let res;
      if (isRegister) {
        if (registerPassword !== confirmPassword) {
          setError("Passwords do not match.");
          setLoading(false);
          return;
        }
        res = await api.register({
          fullName,
          username,
          email,
          password: registerPassword,
          confirmPassword
        });
      } else {
        res = await api.login(loginIdentifier, loginPassword);
      }

      if (res.error) {
        setError(res.error);
      } else if (res.user) {
        handleSuccessRedirect(res.user);
      } else {
        setError("Unexpected response from server. Please try again.");
      }
    } catch (err) {
      setError("Authentication failed. Please verify network connection or credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: 'calc(100vh - 120px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 20px'
    }}>
      <div style={{
        backgroundColor: '#191919',
        border: '1px solid #2a2a2a',
        borderRadius: 12,
        padding: '36px 32px',
        width: '100%',
        maxWidth: 440,
        boxShadow: '0 8px 30px rgba(0, 0, 0, 0.45)'
      }}>
        {/* Brand header */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{
            background: 'linear-gradient(135deg, #D71920 0%, #990000 100%)',
            width: 44,
            height: 44,
            borderRadius: 10,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 12,
            boxShadow: '0 0 16px rgba(215, 25, 32, 0.35)'
          }}>
            <Flame size={24} color="#fff" />
          </div>
          <h2 style={{ fontSize: 22, fontWeight: 900, color: '#fff', marginBottom: 4 }}>
            {isRegister ? 'Join PC FORGE' : 'Access Your Studio'}
          </h2>
          <p style={{ color: '#888', fontSize: 13 }}>
            {isRegister 
              ? 'Create an account to store builds and export custom rigs' 
              : 'Sign in to access your saved hardware blueprints'}
          </p>

          {/* Pending Action Banner */}
          {hasPendingAction && (
            <div style={{
              marginTop: 14,
              backgroundColor: '#141c14',
              border: '1px solid #1e3a1e',
              borderRadius: 6,
              padding: '8px 12px',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 12,
              color: '#4ade80'
            }}>
              <ShieldCheck size={16} color="#4ade80" />
              <span>
                {sessionStorage.getItem('forge_pending_ai_generate')
                  ? 'Your build settings are preserved. AI Generation will resume immediately after sign-in.'
                  : 'You will be redirected directly to your requested page after sign-in.'}
              </span>
            </div>
          )}
        </div>

        {error && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid #ef444450',
            color: '#ef4444',
            padding: '10px 14px',
            borderRadius: 6,
            fontSize: 13,
            marginBottom: 20
          }}>
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {isRegister ? (
            <>
              {/* Full Name */}
              <div>
                <label style={{ fontSize: 11, color: '#aaa', fontWeight: 700, display: 'block', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                  Full Name
                </label>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  backgroundColor: '#222',
                  border: '1px solid #333',
                  borderRadius: 6,
                  padding: '0 12px'
                }}>
                  <User size={16} color="#888" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Bruce Wayne"
                    style={{
                      width: '100%',
                      background: 'transparent',
                      border: 'none',
                      color: '#fff',
                      padding: '10px 10px',
                      fontSize: 13.5,
                      outline: 'none'
                    }}
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label style={{ fontSize: 11, color: '#aaa', fontWeight: 700, display: 'block', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                  Email Address
                </label>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  backgroundColor: '#222',
                  border: '1px solid #333',
                  borderRadius: 6,
                  padding: '0 12px'
                }}>
                  <Mail size={16} color="#888" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@domain.com"
                    style={{
                      width: '100%',
                      background: 'transparent',
                      border: 'none',
                      color: '#fff',
                      padding: '10px 10px',
                      fontSize: 13.5,
                      outline: 'none'
                    }}
                  />
                </div>
              </div>

              {/* Username */}
              <div>
                <label style={{ fontSize: 11, color: '#aaa', fontWeight: 700, display: 'block', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                  Username
                </label>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  backgroundColor: '#222',
                  border: '1px solid #333',
                  borderRadius: 6,
                  padding: '0 12px'
                }}>
                  <User size={16} color="#888" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Choose a username"
                    style={{
                      width: '100%',
                      background: 'transparent',
                      border: 'none',
                      color: '#fff',
                      padding: '10px 10px',
                      fontSize: 13.5,
                      outline: 'none'
                    }}
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label style={{ fontSize: 11, color: '#aaa', fontWeight: 700, display: 'block', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                  Password
                </label>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  backgroundColor: '#222',
                  border: '1px solid #333',
                  borderRadius: 6,
                  padding: '0 12px'
                }}>
                  <Lock size={16} color="#888" />
                  <input
                    type="password"
                    required
                    value={registerPassword}
                    onChange={(e) => setRegisterPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    style={{
                      width: '100%',
                      background: 'transparent',
                      border: 'none',
                      color: '#fff',
                      padding: '10px 10px',
                      fontSize: 13.5,
                      outline: 'none'
                    }}
                  />
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label style={{ fontSize: 11, color: '#aaa', fontWeight: 700, display: 'block', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                  Confirm Password
                </label>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  backgroundColor: '#222',
                  border: '1px solid #333',
                  borderRadius: 6,
                  padding: '0 12px'
                }}>
                  <Lock size={16} color="#888" />
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat your password"
                    style={{
                      width: '100%',
                      background: 'transparent',
                      border: 'none',
                      color: '#fff',
                      padding: '10px 10px',
                      fontSize: 13.5,
                      outline: 'none'
                    }}
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Login Identifier (Username or Email) */}
              <div>
                <label style={{ fontSize: 11, color: '#aaa', fontWeight: 700, display: 'block', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                  Username or Email
                </label>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  backgroundColor: '#222',
                  border: '1px solid #333',
                  borderRadius: 6,
                  padding: '0 12px'
                }}>
                  <User size={16} color="#888" />
                  <input
                    type="text"
                    required
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    placeholder="Enter username or email"
                    style={{
                      width: '100%',
                      background: 'transparent',
                      border: 'none',
                      color: '#fff',
                      padding: '11px 10px',
                      fontSize: 14,
                      outline: 'none'
                    }}
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label style={{ fontSize: 11, color: '#aaa', fontWeight: 700, display: 'block', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                  Password
                </label>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  backgroundColor: '#222',
                  border: '1px solid #333',
                  borderRadius: 6,
                  padding: '0 12px'
                }}>
                  <Lock size={16} color="#888" />
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    style={{
                      width: '100%',
                      background: 'transparent',
                      border: 'none',
                      color: '#fff',
                      padding: '11px 10px',
                      fontSize: 14,
                      outline: 'none'
                    }}
                  />
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="forge-btn-primary"
            style={{ width: '100%', justifyContent: 'center', padding: '12px 0', marginTop: 10 }}
          >
            {loading ? 'Please wait...' : isRegister ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <div style={{ marginTop: 22, textAlign: 'center', fontSize: 13, color: '#888' }}>
          {isRegister ? (
            <span>
              Already registered?{' '}
              <button
                onClick={() => { setError(''); setActivePage('login'); }}
                style={{ background: 'transparent', color: '#D71920', fontWeight: 700 }}
              >
                Log In
              </button>
            </span>
          ) : (
            <span>
              New to PC FORGE?{' '}
              <button
                onClick={() => { setError(''); setActivePage('register'); }}
                style={{ background: 'transparent', color: '#D71920', fontWeight: 700 }}
              >
                Create an account
              </button>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
