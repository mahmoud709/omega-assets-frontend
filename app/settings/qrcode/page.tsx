'use client';

import { useState, useRef, useEffect } from 'react';
import { useProtectedRoute } from '@/app/hooks/useProtected';
import { Loading } from '@/app/components';
import { QrCode, Download, Printer, Settings2, Eye, Copy, Check, RefreshCw } from 'lucide-react';
import api from '@/app/lib/api';

const DEFAULT_LINKS = {
  facebook: 'https://facebook.com/OmegaContractors',
  instagram: 'https://instagram.com/OmegaContractors',
  whatsapp: 'https://wa.me/201234567890',
  email: 'mailto:info@omega-contractors.com',
};

const QR_SIZES = [200, 300, 400, 500];
const COMPANY_PAGE_URL = process.env.NEXT_PUBLIC_COMPANY_PAGE_URL || 'http://localhost:3000/company';

function getQrUrl(data: string, size: number) {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(data)}&bgcolor=ffffff&color=1e3a5f&qzone=2&format=png`;
}

export default function QRCodeSettingsPage() {
  const { user, isLoading: authLoading } = useProtectedRoute();
  const [links, setLinks] = useState(DEFAULT_LINKS);
  const [qrSize, setQrSize] = useState(300);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'preview' | 'settings'>('preview');
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;
    api.get('/company-settings')
      .then(res => {
        if (!mounted) return;
        const s = res.data;
        setLinks({
          facebook: s.facebook || DEFAULT_LINKS.facebook,
          instagram: s.instagram || DEFAULT_LINKS.instagram,
          whatsapp: s.whatsapp || DEFAULT_LINKS.whatsapp,
          email: s.email ? `mailto:${s.email}` : DEFAULT_LINKS.email,
        });
      })
      .catch(() => { });
    return () => { mounted = false; };
  }, []);

  const companyPageUrl = COMPANY_PAGE_URL;
  const qrImageUrl = getQrUrl(companyPageUrl, qrSize);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(companyPageUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    const printContent = `
      <!DOCTYPE html>
      <html dir="rtl">
      <head>
        <meta charset="UTF-8">
        <title>طباعة QR Code - شركة أوميجا</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body {
            font-family: 'Segoe UI', Tahoma, Arial, sans-serif;
            display: flex; align-items: center; justify-content: center;
            min-height: 100vh; background: #fff;
          }
          .card {
            text-align: center;
            border: 2px solid #1e3a5f;
            border-radius: 20px;
            padding: 40px;
            width: 320px;
            background: linear-gradient(180deg, #f8fafc 0%, #ffffff 100%);
          }
          .logo-circle {
            width: 80px; height: 80px; border-radius: 50%;
            background: linear-gradient(135deg, #1e3a5f, #2d5986);
            margin: 0 auto 16px;
            display: flex; align-items: center; justify-content: center;
          }
          .logo-text { color: #c9a227; font-size: 40px; font-weight: 900; }
          .company-name {
            font-size: 17px; font-weight: 800; color: #1e3a5f;
            margin-bottom: 4px; line-height: 1.4;
          }
          .company-sub { font-size: 11px; color: #888; margin-bottom: 24px; letter-spacing: 1px; }
          .divider { width: 60px; height: 2px; background: #c9a227; margin: 0 auto 24px; }
          .qr-img { width: 200px; height: 200px; display: block; margin: 0 auto 16px; }
          .scan-text { font-size: 13px; color: #555; margin-bottom: 4px; }
          .url-text { font-size: 10px; color: #999; word-break: break-all; }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="logo-circle"><span class="logo-text">Ω</span></div>
          <div class="company-name">شركة أوميجا للمقاولات والتجارة</div>
          <div class="company-sub">Omega Contractors &amp; Trading</div>
          <div class="divider"></div>
          <img class="qr-img" src="${getQrUrl(companyPageUrl, 400)}" alt="QR Code" />
          <div class="scan-text">امسح الكود للتواصل معنا</div>
          <div class="url-text">${companyPageUrl}</div>
        </div>
      </body>
      </html>
    `;
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(printContent);
    win.document.close();
    win.focus();
    setTimeout(() => { win.print(); win.close(); }, 500);
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = getQrUrl(companyPageUrl, 500);
    link.download = 'omega-qrcode.png';
    link.target = '_blank';
    link.click();
  };

  if (authLoading) return <Loading />;

  const inputStyle = {
    width: '100%', padding: '10px 14px', borderRadius: '10px',
    border: '1px solid #e2e8f0', background: '#f8fafc',
    fontSize: '13px', direction: 'ltr' as const, color: '#1e293b',
    outline: 'none', fontFamily: 'inherit',
  };

  const labelStyle = {
    fontSize: '13px', fontWeight: '600' as const, color: '#475569',
    marginBottom: '6px', display: 'block',
  };

  return (
    <div dir="rtl" style={{ minHeight: '100vh', background: '#f1f5f9', fontFamily: "'Segoe UI', Tahoma, Arial, sans-serif" }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, #1e3a5f 0%, #2d5986 100%)',
        padding: '32px 32px 24px',
        color: '#fff',
      }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '8px' }}>
            <div style={{
              width: '48px', height: '48px', borderRadius: '14px',
              background: 'rgba(201,162,39,0.2)', border: '1px solid rgba(201,162,39,0.4)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <QrCode size={24} color="#c9a227" />
            </div>
            <div>
              <h1 style={{ fontSize: '22px', fontWeight: '800', margin: 0 }}>إعدادات QR Code</h1>
              <p style={{ fontSize: '13px', opacity: 0.6, margin: 0, marginTop: '2px' }}>
                توليد وطباعة كود QR للشركة
              </p>
            </div>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '32px 24px', display: 'grid', gridTemplateColumns: '1fr 340px', gap: '24px' }}>

        {/* Left Column — Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

          {/* Tab bar */}
          <div style={{ display: 'flex', gap: '8px', background: '#fff', padding: '6px', borderRadius: '14px', border: '1px solid #e2e8f0', width: 'fit-content' }}>
            {(['preview', 'settings'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{
                  padding: '8px 20px', borderRadius: '10px', border: 'none',
                  fontSize: '14px', fontWeight: '600', cursor: 'pointer',
                  background: activeTab === tab ? '#1e3a5f' : 'transparent',
                  color: activeTab === tab ? '#fff' : '#64748b',
                  transition: 'all .2s',
                }}
              >
                {tab === 'preview' ? <><Eye size={14} style={{ display: 'inline', marginLeft: '6px' }} />معاينة</> : <><Settings2 size={14} style={{ display: 'inline', marginLeft: '6px' }} />الإعدادات</>}
              </button>
            ))}
          </div>

          {activeTab === 'preview' && (
            <>
              {/* URL Info Card */}
              <div style={{ background: '#fff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '20px' }}>
                <div style={{ fontSize: '13px', fontWeight: '700', color: '#1e293b', marginBottom: '12px' }}>
                  🔗 رابط صفحة الشركة
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <div style={{
                    flex: 1, padding: '10px 14px', borderRadius: '10px',
                    background: '#f1f5f9', border: '1px solid #e2e8f0',
                    fontSize: '12px', color: '#475569', direction: 'ltr',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>
                    {companyPageUrl}
                  </div>
                  <button onClick={handleCopy} style={{
                    padding: '10px 14px', borderRadius: '10px', border: '1px solid #e2e8f0',
                    background: copied ? '#dcfce7' : '#f8fafc', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '6px',
                    color: copied ? '#16a34a' : '#475569', fontWeight: '600', fontSize: '13px',
                    transition: 'all .2s',
                  }}>
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    {copied ? 'تم!' : 'نسخ'}
                  </button>
                  <a href={companyPageUrl} target="_blank" rel="noopener noreferrer" style={{
                    padding: '10px 14px', borderRadius: '10px', border: '1px solid #e2e8f0',
                    background: '#f8fafc', cursor: 'pointer', color: '#1e3a5f',
                    fontWeight: '600', fontSize: '13px', textDecoration: 'none',
                    display: 'flex', alignItems: 'center', gap: '6px',
                  }}>
                    <Eye size={14} />
                    عرض
                  </a>
                </div>
              </div>

              {/* QR Size */}
              <div style={{ background: '#fff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '20px' }}>
                <div style={{ fontSize: '13px', fontWeight: '700', color: '#1e293b', marginBottom: '14px' }}>
                  📐 حجم QR Code
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {QR_SIZES.map(s => (
                    <button
                      key={s}
                      onClick={() => setQrSize(s)}
                      style={{
                        flex: 1, padding: '10px', borderRadius: '10px',
                        border: `2px solid ${qrSize === s ? '#1e3a5f' : '#e2e8f0'}`,
                        background: qrSize === s ? '#1e3a5f' : '#f8fafc',
                        color: qrSize === s ? '#fff' : '#64748b',
                        cursor: 'pointer', fontWeight: '600', fontSize: '13px',
                        transition: 'all .2s',
                      }}
                    >
                      {s}px
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '12px' }}>
                <button onClick={handlePrint} style={{
                  flex: 1, padding: '14px', borderRadius: '14px',
                  background: 'linear-gradient(135deg, #1e3a5f, #2d5986)',
                  border: 'none', color: '#fff', fontWeight: '700', fontSize: '15px',
                  cursor: 'pointer', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', gap: '8px', transition: 'opacity .2s',
                  fontFamily: 'inherit',
                }}
                  onMouseOver={e => (e.currentTarget.style.opacity = '0.88')}
                  onMouseOut={e => (e.currentTarget.style.opacity = '1')}
                >
                  <Printer size={18} />
                  طباعة QR Code
                </button>
                <button onClick={handleDownload} style={{
                  flex: 1, padding: '14px', borderRadius: '14px',
                  background: 'linear-gradient(135deg, #c9a227, #a07d18)',
                  border: 'none', color: '#fff', fontWeight: '700', fontSize: '15px',
                  cursor: 'pointer', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', gap: '8px', transition: 'opacity .2s',
                  fontFamily: 'inherit',
                }}
                  onMouseOver={e => (e.currentTarget.style.opacity = '0.88')}
                  onMouseOut={e => (e.currentTarget.style.opacity = '1')}
                >
                  <Download size={18} />
                  تحميل الصورة
                </button>
              </div>
            </>
          )}

          {activeTab === 'settings' && (
            <div style={{ background: '#fff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{ fontSize: '14px', fontWeight: '700', color: '#1e293b', borderBottom: '1px solid #f1f5f9', paddingBottom: '12px' }}>
                🌐 روابط التواصل الاجتماعي
              </div>
              {[
                { key: 'facebook' as const, label: 'فيسبوك', placeholder: 'https://facebook.com/...', icon: '📘' },
                { key: 'instagram' as const, label: 'انستجرام', placeholder: 'https://instagram.com/...', icon: '📸' },
                { key: 'whatsapp' as const, label: 'واتساب', placeholder: 'https://wa.me/...', icon: '💬' },
                { key: 'email' as const, label: 'البريد الإلكتروني', placeholder: 'mailto:...', icon: '📧' },
              ].map(field => (
                <div key={field.key}>
                  <label style={labelStyle}>{field.icon} {field.label}</label>
                  <input
                    type="text"
                    value={links[field.key]}
                    onChange={e => setLinks(prev => ({ ...prev, [field.key]: e.target.value }))}
                    placeholder={field.placeholder}
                    style={inputStyle}
                    onFocus={e => (e.currentTarget.style.borderColor = '#1e3a5f')}
                    onBlur={e => (e.currentTarget.style.borderColor = '#e2e8f0')}
                  />
                </div>
              ))}
              <button
                onClick={() => setLinks(DEFAULT_LINKS)}
                style={{
                  padding: '10px', borderRadius: '10px', border: '1px solid #e2e8f0',
                  background: '#f8fafc', color: '#64748b', cursor: 'pointer',
                  fontSize: '13px', fontWeight: '600', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', gap: '6px', fontFamily: 'inherit',
                }}
              >
                <RefreshCw size={13} />
                إعادة تعيين الروابط
              </button>
            </div>
          )}
        </div>

        {/* Right Column — QR Preview Card */}
        <div>
          <div ref={printRef} style={{
            background: '#fff', borderRadius: '20px',
            border: '1px solid #e2e8f0', padding: '28px 24px',
            textAlign: 'center', position: 'sticky', top: '24px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.06)',
          }}>
            {/* Company Identity */}
            <div style={{
              width: '72px', height: '72px', borderRadius: '50%',
              background: 'linear-gradient(135deg, #1e3a5f, #2d5986)',
              margin: '0 auto 14px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 6px 20px rgba(30,58,95,0.25)',
            }}>
              <span style={{ color: '#c9a227', fontSize: '38px', fontWeight: '900', lineHeight: 1 }}>Ω</span>
            </div>

            <div style={{ fontSize: '16px', fontWeight: '800', color: '#1e3a5f', marginBottom: '3px', lineHeight: 1.4 }}>
              شركة أوميجا للمقاولات والتجارة
            </div>
            <div style={{ fontSize: '10px', color: '#94a3b8', letterSpacing: '1px', marginBottom: '20px' }}>
              OMEGA CONTRACTORS & TRADING
            </div>

            {/* Divider */}
            <div style={{ width: '50px', height: '2px', background: 'linear-gradient(90deg, transparent, #c9a227, transparent)', margin: '0 auto 20px' }} />

            {/* QR Code */}
            <div style={{
              background: '#f8fafc', borderRadius: '14px', padding: '16px',
              border: '1px solid #e2e8f0', marginBottom: '16px',
              display: 'inline-block',
            }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrImageUrl}
                alt="QR Code"
                width={200} height={200}
                style={{ display: 'block', borderRadius: '8px' }}
              />
            </div>

            <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '6px', fontWeight: '600' }}>
              امسح الكود للتواصل معنا
            </div>
            <div style={{ fontSize: '10px', color: '#94a3b8', wordBreak: 'break-all', direction: 'ltr' }}>
              {companyPageUrl}
            </div>

            {/* Social icons strip */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '18px', paddingTop: '18px', borderTop: '1px solid #f1f5f9' }}>
              {['📘', '📸', '💬', '📧'].map((icon, i) => (
                <div key={i} style={{
                  width: '32px', height: '32px', borderRadius: '8px',
                  background: '#f1f5f9', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: '16px',
                }}>
                  {icon}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
