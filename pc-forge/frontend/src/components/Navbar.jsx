import React, { useState } from 'react';
import { 
  Flame, 
  Cpu, 
  Layers, 
  Box, 
  BarChart2, 
  Bookmark, 
  User, 
  LogOut,
  Menu,
  X
} from 'lucide-react';

export default function Navbar({ activePage, setActivePage, user, setUser, setAuthRedirectTarget }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { id: 'home', label: 'Home', icon: Flame },
    { id: 'builder', label: 'Build Your PC', icon: Cpu },
    { id: 'components', label: 'Components', icon: Layers },
    { id: 'studio', label: '3D PC Studio', icon: Box },
    { id: 'analysis', label: 'Performance Analysis', icon: BarChart2 },
    { id: 'mybuilds', label: 'My Builds', icon: Bookmark },
  ];

  const handleNavClick = (id) => {
    if (id === 'mybuilds' && !user) {
      if (setAuthRedirectTarget) setAuthRedirectTarget('mybuilds');
      setActivePage('login');
      setMobileMenuOpen(false);
      return;
    }
    setActivePage(id);
    setMobileMenuOpen(false);
  };

  return (
    <nav style={{
      backgroundColor: '#191919',
      borderBottom: '1px solid #2a2a2a',
      position: 'sticky',
      top: 0,
      zIndex: 1000,
      padding: '0 16px'
    }}>
      <div style={{
        maxWidth: 1400,
        margin: '0 auto',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: 68
      }}>
        {/* Brand Logo */}
        <div 
          onClick={() => handleNavClick('home')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            cursor: 'pointer'
          }}
        >
          <div style={{
            background: 'linear-gradient(135deg, #D71920 0%, #990000 100%)',
            width: 36,
            height: 36,
            borderRadius: 8,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 12px rgba(215, 25, 32, 0.4)',
            flexShrink: 0
          }}>
            <Flame size={22} color="#fff" />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 20, fontWeight: 900, letterSpacing: '1.5px', color: '#fff', lineHeight: 1 }}>
              PC <span style={{ color: '#D71920' }}>FORGE</span>
            </span>
            <span style={{ fontSize: 9, letterSpacing: '2px', color: '#888', textTransform: 'uppercase', marginTop: 2 }}>
              Precision Rig Simulator
            </span>
          </div>
        </div>

        {/* Desktop Navigation Links */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }} className="desktop-nav-items">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: '8px 12px',
                  borderRadius: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  color: isActive ? '#fff' : '#a8a8a8',
                  backgroundColor: isActive ? '#252525' : 'transparent',
                  borderBottom: isActive ? '2px solid #D71920' : '2px solid transparent',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={(e) => {
                  if (!isActive) e.currentTarget.style.color = '#fff';
                }}
                onMouseLeave={(e) => {
                  if (!isActive) e.currentTarget.style.color = '#a8a8a8';
                }}
              >
                <Icon size={15} color={isActive ? '#D71920' : '#888'} />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Desktop Auth status buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }} className="desktop-auth-items">
          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div 
                onClick={() => handleNavClick('profile')}
                title="View & Edit Profile"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  background: activePage === 'profile' ? '#27272a' : '#222',
                  padding: '6px 12px',
                  borderRadius: 6,
                  border: activePage === 'profile' ? '1px solid #D71920' : '1px solid #333',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                <User size={14} color="#D71920" />
                <span style={{ fontSize: 13, color: '#fff', fontWeight: 600 }}>{user.username}</span>
              </div>
              <button
                onClick={async () => {
                  try { await api.logout(); } catch(e){}
                  setUser(null);
                }}
                title="Sign out"
                style={{
                  background: 'transparent',
                  color: '#888',
                  padding: '6px',
                  borderRadius: 6,
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                <LogOut size={17} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={() => handleNavClick('login')}
                style={{
                  background: '#222',
                  color: '#fff',
                  border: '1px solid #333',
                  padding: '7px 14px',
                  borderRadius: 6,
                  fontSize: 12.5,
                  fontWeight: 600
                }}
              >
                Login
              </button>
              <button
                onClick={() => handleNavClick('register')}
                className="forge-btn-primary"
                style={{ padding: '7px 14px', fontSize: 12.5 }}
              >
                Register
              </button>
            </div>
          )}
        </div>

        {/* Mobile Hamburger Button */}
        <button
          className="mobile-menu-btn"
          onClick={() => setMobileMenuOpen(prev => !prev)}
          style={{
            background: '#222',
            color: '#fff',
            border: '1px solid #333',
            borderRadius: 6,
            padding: 8,
            display: 'none',
            alignItems: 'center',
            justifyContent: 'center'
          }}
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div style={{
          backgroundColor: '#161616',
          borderTop: '1px solid #282828',
          padding: '14px 10px 18px 10px',
          display: 'flex',
          flexDirection: 'column',
          gap: 6
        }} className="mobile-drawer">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 14px',
                  borderRadius: 6,
                  fontSize: 14,
                  fontWeight: 600,
                  color: isActive ? '#fff' : '#aaa',
                  backgroundColor: isActive ? '#252525' : 'transparent',
                  textAlign: 'left',
                  width: '100%'
                }}
              >
                <Icon size={16} color={isActive ? '#D71920' : '#888'} />
                {item.label}
              </button>
            );
          })}

          <div style={{ height: 1, backgroundColor: '#282828', margin: '8px 0' }} />

          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 14px' }}>
              <span 
                onClick={() => handleNavClick('profile')}
                style={{ fontSize: 13, color: '#fff', fontWeight: 600, cursor: 'pointer' }}
              >
                👤 {user.username} (Profile)
              </span>
              <button
                onClick={async () => {
                  try { await api.logout(); } catch(e){}
                  setUser(null);
                  setMobileMenuOpen(false);
                }}
                style={{ background: 'transparent', color: '#D71920', fontSize: 13, fontWeight: 700 }}
              >
                Sign Out
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, padding: '4px 6px' }}>
              <button
                onClick={() => handleNavClick('login')}
                style={{
                  background: '#222',
                  color: '#fff',
                  border: '1px solid #333',
                  padding: '10px 0',
                  borderRadius: 6,
                  fontSize: 13,
                  fontWeight: 600
                }}
              >
                Login
              </button>
              <button
                onClick={() => handleNavClick('register')}
                className="forge-btn-primary"
                style={{ padding: '10px 0', fontSize: 13 }}
              >
                Register
              </button>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}
