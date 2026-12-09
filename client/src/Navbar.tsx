import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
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
    { name: language === 'Hindi' ? 'स्मार्ट स्कैनर' : 'Scanner', path: '/scanner' },
    { name: language === 'Hindi' ? 'डैशबोर्ड' : 'Dashboard', path: '/dashboard' },
    { name: language === 'Hindi' ? 'रिपोर्ट्स' : 'Reports', path: '/reports' },
    { name: language === 'Hindi' ? 'नियम (FSSAI/LM)' : 'Rules', path: '/rules' },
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
          padding: '12px 24px',
          backgroundColor: headerBg,
          borderBottom: `1px solid ${borderCol}`,
          position: 'sticky',
          top: 0,
          zIndex: 100,
          maxWidth: '100%',
          boxSizing: 'border-box',
          boxShadow: isLight ? '0 1px 3px rgba(16, 24, 32, 0.04)' : 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px', minWidth: 0 }}>
          <Link
            to="/"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              textDecoration: 'none',
              flexShrink: 0,
            }}
          >
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: '#16A34A',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFFFFF',
                boxShadow: '0 2px 8px rgba(22, 163, 74, 0.25)',
                flexShrink: 0,
              }}
            >
              <ShieldCheck size={20} strokeWidth={2.5} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15, flexShrink: 0 }}>
              <span
                style={{
                  fontSize: '17px',
                  fontWeight: 800,
                  color: textPrimary,
                  letterSpacing: '-0.3px',
                  whiteSpace: 'nowrap',
                }}
              >
                PackCheck <span style={{ color: '#16A34A' }}>AI</span>
              </span>
              <span
                style={{
                  fontSize: '10px',
                  color: textSecondary,
                  fontWeight: 600,
                  letterSpacing: '0.6px',
                  textTransform: 'uppercase',
                }}
              >
                Compliance Intelligence
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="desktop-nav" style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
            {navLinks.map((link) => {
              const isActive = currentPath === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  style={{
                    textDecoration: 'none',
                    fontSize: '13.5px',
                    fontWeight: isActive ? 700 : 500,
                    color: isActive ? '#16A34A' : textSecondary,
                    padding: '7px 12px',
                    borderRadius: '8px',
                    backgroundColor: isActive
                      ? isLight
                        ? 'rgba(22, 163, 74, 0.08)'
                        : 'rgba(22, 163, 74, 0.16)'
                      : 'transparent',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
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
                gap: '4px',
                padding: '5px 8px',
                borderRadius: '8px',
                border: `1px solid ${borderCol}`,
                backgroundColor: isLight ? '#F8FAFC' : '#1E293B',
              }}
            >
              <Globe size={14} color="#16A34A" />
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
              padding: '7px 9px',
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
            style={{
              backgroundColor: '#16A34A',
              color: '#FFFFFF',
              padding: '8px 14px',
              borderRadius: '8px',
              textDecoration: 'none',
              fontSize: '13px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 2px 6px rgba(22, 163, 74, 0.25)',
            }}
          >
            <Camera size={15} />
            <span>{language === 'Hindi' ? 'स्कैन करें' : 'Scan Label'}</span>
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
            {isMobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      {isMobileMenuOpen && (
        <div
          style={{
            backgroundColor: headerBg,
            borderBottom: `1px solid ${borderCol}`,
            padding: '14px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            position: 'sticky',
            top: '61px',
            zIndex: 99,
          }}
        >
          {navLinks.map((link) => {
            const isActive = currentPath === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setIsMobileMenuOpen(false)}
                style={{
                  textDecoration: 'none',
                  fontSize: '15px',
                  fontWeight: isActive ? 700 : 500,
                  color: isActive ? '#16A34A' : textPrimary,
                  padding: '8px 10px',
                  borderRadius: '8px',
                  backgroundColor: isActive ? 'rgba(22, 163, 74, 0.08)' : 'transparent',
                }}
              >
                {link.name}
              </Link>
            );
          })}
        </div>
      )}

      {/* Persistent Mobile Bottom Navigation Bar */}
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
          justifyContent: 'space-around',
          alignItems: 'center',
          padding: '6px 4px 10px',
          zIndex: 9999,
          boxShadow: '0 -4px 16px rgba(16, 24, 32, 0.08)',
        }}
      >
        {navLinks.map((link) => {
          const isActive = currentPath === link.path;
          return (
            <Link
              key={link.path}
              to={link.path}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '2px',
                textDecoration: 'none',
                color: isActive ? '#16A34A' : textSecondary,
                fontSize: '11px',
                fontWeight: isActive ? 700 : 500,
                padding: '4px 6px',
                borderRadius: '8px',
                backgroundColor: isActive ? 'rgba(22, 163, 74, 0.08)' : 'transparent',
                flex: 1,
                textAlign: 'center',
              }}
            >
              <span>{link.name}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
