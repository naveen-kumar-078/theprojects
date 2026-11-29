import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { User, Mail, Lock, Shield, Edit3, CheckCircle2, AlertCircle, Save, X, KeyRound } from 'lucide-react';

export default function ProfilePage({ user, setUser, setActivePage, isAuthChecking = false }) {
  // If user is not authenticated, prompt redirect once check finishes
  useEffect(() => {
    if (isAuthChecking) return;
    if (!user) {
      setActivePage('login');
    }
  }, [user, isAuthChecking]);

  // Edit Profile form states
  const [isEditing, setIsEditing] = useState(false);
  const fullNameInitial = [user?.first_name, user?.last_name].filter(Boolean).join(' ') || '';
  const [fullName, setFullName] = useState(fullNameInitial);
  const [username, setUsername] = useState(user?.username || '');
  const [email, setEmail] = useState(user?.email || '');

  // Edit Profile status
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');

  // Password Change form states
  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // Sync state if user prop changes
  useEffect(() => {
    if (user) {
      const fn = [user.first_name, user.last_name].filter(Boolean).join(' ');
      setFullName(fn);
      setUsername(user.username || '');
      setEmail(user.email || '');
    }
  }, [user]);

  const handleCancelEdit = () => {
    const fn = [user?.first_name, user?.last_name].filter(Boolean).join(' ');
    setFullName(fn);
    setUsername(user?.username || '');
    setEmail(user?.email || '');
    setIsEditing(false);
    setProfileError('');
    setProfileSuccess('');
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');
    setProfileSaving(true);

    try {
      const res = await api.updateUserProfile({
        fullName,
        username,
        email
      });

      if (res.error) {
        setProfileError(res.error);
      } else if (res.user) {
        setUser(res.user);
        setIsEditing(false);
        setProfileSuccess('Profile updated successfully.');
        setTimeout(() => setProfileSuccess(''), 4000);
      }
    } catch (err) {
      setProfileError('Failed to update profile. Please verify your connection.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters long.');
      return;
    }

    setPasswordSaving(true);
    try {
      const res = await api.changePassword({
        currentPassword,
        newPassword,
        confirmPassword
      });

      if (res.error) {
        setPasswordError(res.error);
      } else {
        setPasswordSuccess('Password changed successfully.');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setShowPasswordSection(false);
        setTimeout(() => setPasswordSuccess(''), 4000);
      }
    } catch (err) {
      setPasswordError('Failed to change password. Please verify current password.');
    } finally {
      setPasswordSaving(false);
    }
  };

  if (!user) return null;

  const displayName = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username;

  return (
    <div className="forge-container" style={{ padding: '40px 20px 80px 20px', maxWidth: 860, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: '#fff', marginBottom: 6 }}>
          Account & Profile
        </h1>
        <p style={{ color: '#888', fontSize: 13 }}>
          Manage your personal identity credentials, account contact details, and security settings.
        </p>
      </div>

      {/* Global Alerts */}
      {profileSuccess && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          backgroundColor: 'rgba(34, 197, 94, 0.1)',
          border: '1px solid rgba(34, 197, 94, 0.3)',
          color: '#4ade80',
          padding: '12px 16px',
          borderRadius: 8,
          fontSize: 13.5,
          marginBottom: 20
        }}>
          <CheckCircle2 size={18} />
          {profileSuccess}
        </div>
      )}

      {passwordSuccess && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          backgroundColor: 'rgba(34, 197, 94, 0.1)',
          border: '1px solid rgba(34, 197, 94, 0.3)',
          color: '#4ade80',
          padding: '12px 16px',
          borderRadius: 8,
          fontSize: 13.5,
          marginBottom: 20
        }}>
          <CheckCircle2 size={18} />
          {passwordSuccess}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 24 }}>
        {/* User Identity Card */}
        <div style={{
          backgroundColor: '#161618',
          border: '1px solid #27272a',
          borderRadius: 12,
          padding: '28px 30px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #D71920 0%, #990000 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 24,
                fontWeight: 900,
                color: '#fff',
                boxShadow: '0 0 16px rgba(215, 25, 32, 0.35)',
                flexShrink: 0
              }}>
                {(user.first_name ? user.first_name[0] : user.username[0] || 'U').toUpperCase()}
              </div>
              <div>
                <h2 style={{ fontSize: 20, fontWeight: 800, color: '#fff', marginBottom: 2 }}>
                  {displayName}
                </h2>
                <span style={{ fontSize: 13, color: '#a1a1aa' }}>
                  @{user.username} • <span style={{ color: '#4ade80' }}>Verified Member</span>
                </span>
              </div>
            </div>

            {!isEditing && (
              <button
                onClick={() => { setIsEditing(true); setProfileError(''); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  backgroundColor: '#27272a',
                  color: '#fff',
                  border: '1px solid #3f3f46',
                  padding: '8px 16px',
                  borderRadius: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <Edit3 size={15} color="#D71920" />
                Edit Profile
              </button>
            )}
          </div>

          {profileError && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#ef4444',
              padding: '10px 14px',
              borderRadius: 6,
              fontSize: 13,
              marginBottom: 20
            }}>
              <AlertCircle size={16} />
              {profileError}
            </div>
          )}

          {isEditing ? (
            /* Edit Profile Form */
            <form onSubmit={handleProfileSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 18, marginBottom: 24 }}>
                {/* Full Name */}
                <div>
                  <label style={{ fontSize: 11, color: '#a1a1aa', fontWeight: 700, display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                    Full Name
                  </label>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    backgroundColor: '#1f1f23',
                    border: '1px solid #333338',
                    borderRadius: 6,
                    padding: '0 12px'
                  }}>
                    <User size={16} color="#888" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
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
                  <label style={{ fontSize: 11, color: '#a1a1aa', fontWeight: 700, display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                    Username
                  </label>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    backgroundColor: '#1f1f23',
                    border: '1px solid #333338',
                    borderRadius: 6,
                    padding: '0 12px'
                  }}>
                    <User size={16} color="#888" />
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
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

                {/* Email Address */}
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ fontSize: 11, color: '#a1a1aa', fontWeight: 700, display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                    Email Address
                  </label>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    backgroundColor: '#1f1f23',
                    border: '1px solid #333338',
                    borderRadius: 6,
                    padding: '0 12px'
                  }}>
                    <Mail size={16} color="#888" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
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
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  disabled={profileSaving}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    backgroundColor: '#27272a',
                    color: '#d4d4d8',
                    border: '1px solid #3f3f46',
                    padding: '9px 18px',
                    borderRadius: 6,
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  <X size={15} />
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={profileSaving}
                  className="forge-btn-primary"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '9px 20px',
                    fontSize: 13
                  }}
                >
                  <Save size={15} />
                  {profileSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          ) : (
            /* Read-Only Profile View */
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 16,
              backgroundColor: '#111113',
              border: '1px solid #202024',
              borderRadius: 8,
              padding: '20px'
            }}>
              <div>
                <span style={{ fontSize: 11, color: '#71717a', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.4px', display: 'block', marginBottom: 4 }}>
                  Full Name
                </span>
                <span style={{ fontSize: 14, color: '#f4f4f5', fontWeight: 600 }}>
                  {displayName}
                </span>
              </div>

              <div>
                <span style={{ fontSize: 11, color: '#71717a', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.4px', display: 'block', marginBottom: 4 }}>
                  Username
                </span>
                <span style={{ fontSize: 14, color: '#f4f4f5', fontWeight: 600 }}>
                  {user.username}
                </span>
              </div>

              <div>
                <span style={{ fontSize: 11, color: '#71717a', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.4px', display: 'block', marginBottom: 4 }}>
                  Email Address
                </span>
                <span style={{ fontSize: 14, color: '#f4f4f5', fontWeight: 600 }}>
                  {user.email || 'No email registered'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Security & Password Card */}
        <div style={{
          backgroundColor: '#161618',
          border: '1px solid #27272a',
          borderRadius: 12,
          padding: '28px 30px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: showPasswordSection ? 20 : 0 }}>
            <div>
              <h3 style={{ fontSize: 18, fontWeight: 800, color: '#fff', marginBottom: 3, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Shield size={18} color="#D71920" />
                Security Credentials
              </h3>
              <p style={{ color: '#888', fontSize: 12.5 }}>
                Ensure your PC FORGE blueprints and custom configurations remain secure.
              </p>
            </div>

            {!showPasswordSection && (
              <button
                onClick={() => { setShowPasswordSection(true); setPasswordError(''); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  backgroundColor: '#202024',
                  color: '#fff',
                  border: '1px solid #333338',
                  padding: '8px 16px',
                  borderRadius: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <KeyRound size={15} color="#D71920" />
                Change Password
              </button>
            )}
          </div>

          {passwordError && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#ef4444',
              padding: '10px 14px',
              borderRadius: 6,
              fontSize: 13,
              marginBottom: 16
            }}>
              <AlertCircle size={16} />
              {passwordError}
            </div>
          )}

          {showPasswordSection && (
            <form onSubmit={handlePasswordSubmit} style={{ marginTop: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 20 }}>
                {/* Current Password */}
                <div>
                  <label style={{ fontSize: 11, color: '#a1a1aa', fontWeight: 700, display: 'block', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                    Current Password
                  </label>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    backgroundColor: '#1f1f23',
                    border: '1px solid #333338',
                    borderRadius: 6,
                    padding: '0 12px'
                  }}>
                    <Lock size={15} color="#888" />
                    <input
                      type="password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="••••••••"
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

                {/* New Password */}
                <div>
                  <label style={{ fontSize: 11, color: '#a1a1aa', fontWeight: 700, display: 'block', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                    New Password
                  </label>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    backgroundColor: '#1f1f23',
                    border: '1px solid #333338',
                    borderRadius: 6,
                    padding: '0 12px'
                  }}>
                    <Lock size={15} color="#888" />
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min 6 characters"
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

                {/* Confirm New Password */}
                <div>
                  <label style={{ fontSize: 11, color: '#a1a1aa', fontWeight: 700, display: 'block', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                    Confirm New Password
                  </label>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    backgroundColor: '#1f1f23',
                    border: '1px solid #333338',
                    borderRadius: 6,
                    padding: '0 12px'
                  }}>
                    <Lock size={15} color="#888" />
                    <input
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat new password"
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
              </div>

              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordSection(false);
                    setCurrentPassword('');
                    setNewPassword('');
                    setConfirmPassword('');
                    setPasswordError('');
                  }}
                  disabled={passwordSaving}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    backgroundColor: '#27272a',
                    color: '#d4d4d8',
                    border: '1px solid #3f3f46',
                    padding: '9px 18px',
                    borderRadius: 6,
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  <X size={15} />
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={passwordSaving}
                  className="forge-btn-primary"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '9px 20px',
                    fontSize: 13
                  }}
                >
                  <Save size={15} />
                  {passwordSaving ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
