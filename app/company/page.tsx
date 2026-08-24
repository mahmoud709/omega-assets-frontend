'use client';

import { useEffect, useState } from 'react';
import api from '@/app/lib/api';
import SmartExcelPreview from '@/app/components/SmartExcelPreview';

// SVG icons kept as functions for reuse
const Svg = {
  whatsapp: (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="#fff"> <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" /></svg>
  ),
  facebook: (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="#fff"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>
  ),
  instagram: (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="#fff"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" /></svg>
  ),
  email: (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="#1e3a5f"><path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" /></svg>
  ),
};

export default function CompanyPage() {
  const [show, setShow] = useState(false);
  const [settings, setSettings] = useState<any>(null);
  useEffect(() => { setTimeout(() => setShow(true), 50); }, []);

  useEffect(() => {
    let mounted = true;
    api.get('/company-settings')
      .then(res => { if (mounted) setSettings(res.data); })
      .catch(() => { });
    return () => { mounted = false; };
  }, []);

  return (
    <div
      dir="rtl"
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(150deg, #eef2f7 0%, #dce4f0 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
        fontFamily: 'Cairo, Segoe UI, Tahoma, sans-serif',
        position: 'fixed',
        inset: 0,
        overflowY: 'auto',
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap');
        @keyframes fadeUp { from { opacity:0; transform:translateY(20px) } to { opacity:1; transform:translateY(0) } }
        .soc-link { transition: transform .2s, box-shadow .2s !important; }
        .soc-link:hover { transform: translateY(-3px) !important; }
      `}</style>

      <div style={{ width: '100%', maxWidth: '400px', opacity: show ? 1 : 0, transition: 'opacity .4s' }}>

        {/* ── Identity Card ── */}
        <div style={{
          background: '#fff',
          borderRadius: '28px',
          overflow: 'hidden',
          boxShadow: '0 12px 48px rgba(30,58,95,0.14)',
          marginBottom: '14px',
          animation: show ? 'fadeUp .5s ease both' : 'none',
        }}>
          {/* Top banner */}
          <div style={{
            background: '#ffffff',
            padding: '40px 28px 32px',
            textAlign: 'center',
            position: 'relative',
            overflow: 'hidden',
          }}>
            {/* decorative circles */}
            {[140, 200].map(s => (
              <div key={s} style={{
                position: 'absolute', top: `-${s / 3}px`, left: `-${s / 3}px`,
                width: `${s}px`, height: `${s}px`, borderRadius: '50%',
                border: '1px solid rgba(201,162,39,0.15)', pointerEvents: 'none',
              }} />
            ))}

            {/* Logo */}
            <div style={{
              width: '140px', height: '80px', borderRadius: '20px',
              background: 'rgba(255,255,255,0.08)',
              margin: '0 auto 18px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 0 0 10px rgba(201,162,39,0.07)',
            }}>
              {settings && settings.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={settings.logo} alt="logo" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src="/logo.png" alt="logo" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
              )}
            </div>

            <h1 style={{ color: '#1e3a5f', fontSize: '20px', fontWeight: 800, lineHeight: 1.45, margin: '0 0 6px' }}>
              شركة أوميجا للمقاولات والتجارة
            </h1>
            <p style={{ color: '#c9a227', fontSize: '11px', fontWeight: 700, letterSpacing: '2px', margin: 0 }}>
              OMEGA CONTRACTORS &amp; TRADING
            </p>
          </div>

          {/* Subtitle */}
          <div style={{ padding: '16px 24px 14px', textAlign: 'center', borderBottom: '1px solid #f1f5f9' }}>
            <p style={{ color: '#64748b', fontSize: '13.5px', fontWeight: 600, margin: 0 }}>
              تواصل معنا عبر وسائل التواصل الاجتماعي
            </p>
          </div>

          {/* Social links */}
          <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {(() => {
              const s = settings;
              const socials = [
                { id: 'whatsapp', label: 'تواصل عبر واتساب', sub: s?.whatsappDisplay || '+20 123 456 7890', href: s?.whatsapp || 'https://wa.me/201234567890', bg: '#25D366', textColor: '#fff', shadow: 'rgba(37,211,102,0.3)', svg: Svg.whatsapp },
                { id: 'facebook', label: 'صفحتنا على فيسبوك', sub: s?.facebook?.replace(/^https?:\/\//, '') || 'Omega Contractors', href: s?.facebook || 'https://facebook.com/OmegaContractors', bg: '#1877F2', textColor: '#fff', shadow: 'rgba(24,119,242,0.3)', svg: Svg.facebook },
                { id: 'instagram', label: 'تابعنا على انستجرام', sub: s?.instagram?.replace(/^https?:\/\//, '') || '@OmegaContractors', href: s?.instagram || 'https://instagram.com/OmegaContractors', bg: 'linear-gradient(45deg,#f09433,#e6683c,#dc2743,#cc2366,#bc1888)', textColor: '#fff', shadow: 'rgba(228,64,95,0.3)', svg: Svg.instagram },
                { id: 'email', label: 'راسلنا على الإيميل', sub: s?.email || 'info@omega-contractors.com', href: s?.email ? `mailto:${s.email}` : 'mailto:info@omega-contractors.com', bg: '#ffffff', textColor: '#1e3a5f', border: '1.5px solid #dde3ef', shadow: 'rgba(30,58,95,0.12)', svg: Svg.email },
              ];
              return socials.map((item, i) => (
                <a
                  key={item.id}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="soc-link"
                  style={{
                    display: 'flex', alignItems: 'center', gap: '14px',
                    padding: '14px 16px', borderRadius: '16px',
                    background: item.bg,
                    border: (item as any).border || 'none',
                    textDecoration: 'none',
                    boxShadow: `0 4px 16px ${item.shadow}`,
                    animation: show ? `fadeUp .4s ease ${0.1 + i * 0.07}s both` : 'none',
                  }}
                >
                  <div style={{
                    width: '44px', height: '44px', borderRadius: '12px', flexShrink: 0,
                    background: item.bg === '#ffffff' ? '#eef2f7' : 'rgba(255,255,255,0.18)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    {item.svg}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ color: item.textColor, fontWeight: 700, fontSize: '14.5px' }}>{item.label}</div>
                    <div style={{ color: item.textColor, opacity: 0.65, fontSize: '12px', marginTop: '2px', direction: 'ltr', textAlign: 'right' }}>
                      {item.sub}
                    </div>
                  </div>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                    stroke={item.textColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                    style={{ opacity: 0.55, flexShrink: 0 }}>
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </a>
              ));
            })()}
          </div>
        </div>

        {/* Footer */}
        <p style={{ textAlign: 'center', fontSize: '11.5px', color: '#94a3b8', fontWeight: 500 }}>
          © 2026 شركة أوميجا للمقاولات والتجارة
        </p>

        {/* Smart Excel Preview */}
        <div style={{ marginTop: '32px' }}>
          <SmartExcelPreview />
        </div>
      </div>
    </div>
  );
}
