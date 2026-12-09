import React, { useState, useEffect } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Menu, X, ShieldCheck, Globe, Camera, Sun, Moon } from 'lucide-react';
import { getPendingSyncCount } from './services/storage';

interface NavbarProps {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  currentPath: string;
  language?: string;
  setLanguage?: (lang: string) => void;
}

export default function Navbar({
  theme,
  toggleTheme,
  currentPath,
  language = 'English',
  setLanguage,
}: NavbarProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    const updatePending = () => setPendingCount(getPendingSyncCount());
    updatePending();
    const timer = setInterval(updatePending, 4000);
    return () => clearInterval(timer);
  }, [currentPath]);

  const isLight = theme === 'light';

  const navLinks = [
    { name: language === 'Hindi' ? 'होम' : 'Home', path: '/' },
    { name: language === 'Hindi' ? 'स्कैनर' : 'Scanner', path: '/scanner' },
    { name: language === 'Hindi' ? 'डैशबोर्ड' : 'Dashboard', path: '/dashboard' },
    { name: language === 'Hindi' ? 'रिपोर्ट्स' : 'Reports', path: '/reports' },
    { name: language === 'Hindi' ? 'नियम' : 'Rules', path: '/rules' },
    { name: language === 'Hindi' ? 'परिचय' : 'About', path: '/about' },
  ];

  const headerBg = isLight ? '#FFFFFF' : '#101820';
  const borderCol = isLight ? '#E2E8F0' : '#1E293B';
  const textPrimary = isLight ? '#101820' : '#F8FAFC';
  const textSecondary = isLight ? '#64748B' : '#94A3B8';

  return (
    <>
      <header
        className="app-navbar-header"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          padding: '10px 16px',
          backgroundColor: headerBg,
          borderBottom: `1px solid ${borderCol}`,
          position: 'sticky',
          top: 0,
          zIndex: 100,
          width: '100%',
          boxSizing: 'border-box',
          boxShadow: isLight ? '0 1px 3px rgba(16, 24, 32, 0.04)' : 'none',
        }}
      >
        {/* Left: Brand + Desktop Nav */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', minWidth: 0, flex: 1 }}>
          <Link
            to="/"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              textDecoration: 'none',
              cursor: 'pointer',
              minWidth: 0,
            }}
          >
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '9px',
                backgroundColor: '#16A34A',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFFFFF',
                boxShadow: '0 2px 8px rgba(22, 163, 74, 0.25)',
                flexShrink: 0,
              }}
            >
              <ShieldCheck size={19} strokeWidth={2.5} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15, minWidth: 0 }}>
              <span
                style={{
                  fontSize: '16px',
                  fontWeight: 800,
                  color: textPrimary,
                  letterSpacing: '-0.3px',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                PackCheck <span style={{ color: '#16A34A' }}>AI</span>
              </span>
              <span
                className="brand-subtitle"
                style={{
                  fontSize: '9.5px',
                  color: textSecondary,
                  fontWeight: 600,
                  letterSpacing: '0.5px',
                  textTransform: 'uppercase',
                  whiteSpace: 'nowrap',
                }}
              >
                Compliance Intelligence
              </span>
            </div>
          </Link>

          {/* Desktop Navigation (Zero-Reload NavLink) */}
          <nav className="desktop-nav" style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
            {navLinks.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                end={link.path === '/'}
                style={({ isActive }) => ({
                  textDecoration: 'none',
                  cursor: 'pointer',
                  fontSize: '13.5px',
                  fontWeight: isActive ? 700 : 500,
                  color: isActive ? '#16A34A' : textSecondary,
                  padding: '7px 11px',
                  borderRadius: '8px',
                  whiteSpace: 'nowrap',
                  backgroundColor: isActive
                    ? isLight
                      ? 'rgba(22, 163, 74, 0.08)'
                      : 'rgba(22, 163, 74, 0.16)'
                    : 'transparent',
                  transition: 'all 0.15s ease',
                })}
              >
                {link.name}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Right: Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
          {pendingCount > 0 && (
            <span
              title="Offline scans waiting to sync"
              style={{
                fontSize: '11px',
                fontWeight: 700,
                padding: '4px 8px',
                borderRadius: '999px',
                backgroundColor: 'rgba(245, 158, 11, 0.15)',
                color: '#D97706',
                border: '1px solid rgba(245, 158, 11, 0.3)',
                whiteSpace: 'nowrap',
              }}
            >
              {pendingCount} Queued
            </span>
          )}

          {/* Language Selector */}
          {setLanguage && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '3px',
                padding: '5px 7px',
                borderRadius: '8px',
                border: `1px solid ${borderCol}`,
                backgroundColor: isLight ? '#F8FAFC' : '#1E293B',
                cursor: 'pointer',
              }}
            >
              <Globe size={13} color="#16A34A" />
              <select
                aria-label="Select Language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: textPrimary,
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  outline: 'none',
                }}
              >
                <option value="English" style={{ color: '#101820' }}>EN</option>
                <option value="Hindi" style={{ color: '#101820' }}>हिन्दी</option>
              </select>
            </div>
          )}

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            style={{
              padding: '7px 8px',
              backgroundColor: isLight ? '#F8FAFC' : '#1E293B',
              color: textPrimary,
              border: `1px solid ${borderCol}`,
              borderRadius: '8px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {isLight ? <Moon size={15} /> : <Sun size={15} />}
          </button>

          {/* Primary Scan CTA */}
          <Link
            to="/scanner"
            className="nav-scan-cta"
            style={{
              backgroundColor: '#16A34A',
              color: '#FFFFFF',
              padding: '7px 12px',
              borderRadius: '8px',
              textDecoration: 'none',
              cursor: 'pointer',
              fontSize: '12.5px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              whiteSpace: 'nowrap',
              boxShadow: '0 2px 6px rgba(22, 163, 74, 0.25)',
            }}
          >
            <Camera size={14} />
            <span>{language === 'Hindi' ? 'स्कैन' : 'Scan Label'}</span>
          </Link>

          {/* Mobile Menu Toggle Button */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="mobile-hamburger-btn"
            aria-label="Toggle navigation menu"
            style={{
              background: isLight ? '#F8FAFC' : '#1E293B',
              border: `1px solid ${borderCol}`,
              color: textPrimary,
              padding: '7px',
              borderRadius: '8px',
              cursor: 'pointer',
              display: 'none',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {isMobileMenuOpen ? <X size={17} /> : <Menu size={17} />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      {isMobileMenuOpen && (
        <div
          style={{
            backgroundColor: headerBg,
            borderBottom: `1px solid ${borderCol}`,
            padding: '12px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            position: 'sticky',
            top: '55px',
            zIndex: 99,
          }}
        >
          {navLinks.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              end={link.path === '/'}
              onClick={() => setIsMobileMenuOpen(false)}
              style={({ isActive }) => ({
                textDecoration: 'none',
                cursor: 'pointer',
                fontSize: '14.5px',
                fontWeight: isActive ? 700 : 500,
                color: isActive ? '#16A34A' : textPrimary,
                padding: '9px 12px',
                borderRadius: '8px',
                backgroundColor: isActive ? 'rgba(22, 163, 74, 0.08)' : 'transparent',
              })}
            >
              {link.name}
            </NavLink>
          ))}
        </div>
      )}

      {/* Persistent Mobile Bottom Navigation Bar (All 6 Tabs Visible) */}
      <nav
        className="mobile-bottom-nav"
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: headerBg,
          borderTop: `1px solid ${borderCol}`,
          display: 'none',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '6px 4px 8px',
          zIndex: 9999,
          overflowX: 'auto',
          boxShadow: '0 -4px 16px rgba(16, 24, 32, 0.08)',
        }}
      >
        {navLinks.map((link) => (
          <NavLink
            key={link.path}
            to={link.path}
            end={link.path === '/'}
            style={({ isActive }) => ({
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textDecoration: 'none',
              cursor: 'pointer',
              color: isActive ? '#16A34A' : textSecondary,
              fontSize: '10.5px',
              fontWeight: isActive ? 700 : 500,
              padding: '5px 4px',
              borderRadius: '7px',
              backgroundColor: isActive ? 'rgba(22, 163, 74, 0.08)' : 'transparent',
              flex: '1 1 0',
              minWidth: '50px',
              textAlign: 'center',
              whiteSpace: 'nowrap',
            })}
          >
            <span>{link.name}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}
