'use client';

import { useState, useEffect } from 'react';

const SOCIAL_LINKS = [
  {
    id: 'facebook',
    label: 'Facebook',
    labelAr: 'فيسبوك',
    icon: '📘',
    color: '#1877F2',
    bg: 'rgba(24,119,242,0.1)',
    href: 'https://facebook.com/OmegaContractors',
    svgPath: 'M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    labelAr: 'انستجرام',
    icon: '📸',
    color: '#E4405F',
    bg: 'rgba(228,64,95,0.1)',
    href: 'https://instagram.com/OmegaContractors',
    svgPath: 'M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z',
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    labelAr: 'واتساب',
    icon: '💬',
    color: '#25D366',
    bg: 'rgba(37,211,102,0.1)',
    href: 'https://wa.me/201234567890',
    svgPath: 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z',
  },
  {
    id: 'email',
    label: 'Email',
    labelAr: 'البريد الإلكتروني',
    icon: '📧',
    color: '#EA4335',
    bg: 'rgba(234,67,53,0.1)',
    href: 'mailto:info@omega-contractors.com',
    svgPath: 'M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z',
  },
];

export default function CompanyPage() {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setLoaded(true);
  }, []);

  return (
    <div
      dir="rtl"
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 40%, #0f2027 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: "'Segoe UI', Tahoma, Arial, sans-serif",
        padding: '24px 16px',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Decorative background rings */}
      <div style={{
        position: 'absolute', top: '-100px', right: '-100px',
        width: '400px', height: '400px', borderRadius: '50%',
        border: '1px solid rgba(201,162,39,0.15)', pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute', top: '-50px', right: '-50px',
        width: '300px', height: '300px', borderRadius: '50%',
        border: '1px solid rgba(201,162,39,0.1)', pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute', bottom: '-120px', left: '-120px',
        width: '500px', height: '500px', borderRadius: '50%',
        border: '1px solid rgba(201,162,39,0.08)', pointerEvents: 'none',
      }} />

      {/* Main Card */}
      <div
        style={{
          background: 'rgba(255,255,255,0.04)',
          backdropFilter: 'blur(20px)',
          borderRadius: '28px',
          border: '1px solid rgba(201,162,39,0.25)',
          padding: '48px 40px',
          maxWidth: '420px',
          width: '100%',
          textAlign: 'center',
          boxShadow: '0 32px 80px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)',
          opacity: loaded ? 1 : 0,
          transform: loaded ? 'translateY(0)' : 'translateY(30px)',
          transition: 'all 0.6s cubic-bezier(0.23,1,0.32,1)',
        }}
      >
        {/* Logo */}
        <div style={{ marginBottom: '24px', position: 'relative' }}>
          <div style={{
            width: '110px', height: '110px', borderRadius: '50%',
            background: 'linear-gradient(135deg, rgba(201,162,39,0.2), rgba(201,162,39,0.05))',
            border: '2px solid rgba(201,162,39,0.4)',
            margin: '0 auto',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 40px rgba(201,162,39,0.15)',
          }}>
            <span style={{ fontSize: '62px', lineHeight: 1, userSelect: 'none' }}>Ω</span>
          </div>
        </div>

        {/* Divider */}
        <div style={{
          width: '60px', height: '2px', margin: '0 auto 20px',
          background: 'linear-gradient(90deg, transparent, #c9a227, transparent)',
        }} />

        {/* Company Name */}
        <h1 style={{
          color: '#ffffff',
          fontSize: '22px',
          fontWeight: '800',
          lineHeight: 1.4,
          margin: '0 0 6px',
          letterSpacing: '0.3px',
        }}>
          شركة أوميجا للمقاولات والتجارة
        </h1>
        <p style={{
          color: '#c9a227',
          fontSize: '13px',
          fontWeight: '600',
          letterSpacing: '2px',
          textTransform: 'uppercase',
          margin: '0 0 36px',
          opacity: 0.85,
        }}>
          Omega Contractors & Trading
        </p>

        {/* Social Links */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {SOCIAL_LINKS.map((link, i) => (
            <a
              key={link.id}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                padding: '14px 20px',
                borderRadius: '14px',
                background: link.bg,
                border: `1px solid ${link.color}33`,
                textDecoration: 'none',
                transition: 'all 0.25s ease',
                opacity: loaded ? 1 : 0,
                transform: loaded ? 'translateX(0)' : 'translateX(20px)',
                transitionDelay: `${0.1 + i * 0.08}s`,
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.background = `${link.color}22`;
                e.currentTarget.style.transform = 'translateX(-4px) scale(1.01)';
                e.currentTarget.style.boxShadow = `0 4px 20px ${link.color}30`;
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.background = link.bg;
                e.currentTarget.style.transform = 'translateX(0) scale(1)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              {/* Icon */}
              <div style={{
                width: '40px', height: '40px', borderRadius: '10px',
                background: `${link.color}20`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                <svg viewBox="0 0 24 24" width="22" height="22" fill={link.color}>
                  <path d={link.svgPath} />
                </svg>
              </div>

              {/* Label */}
              <div style={{ flex: 1, textAlign: 'right' }}>
                <div style={{ color: '#ffffff', fontWeight: '700', fontSize: '15px' }}>
                  {link.labelAr}
                </div>
                <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '12px', marginTop: '2px' }}>
                  {link.label}
                </div>
              </div>

              {/* Arrow */}
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </a>
          ))}
        </div>

        {/* Footer */}
        <div style={{
          marginTop: '32px',
          paddingTop: '20px',
          borderTop: '1px solid rgba(255,255,255,0.06)',
          color: 'rgba(255,255,255,0.25)',
          fontSize: '11px',
          letterSpacing: '0.5px',
        }}>
          © 2025 شركة أوميجا للمقاولات والتجارة
        </div>
      </div>
    </div>
  );
}
