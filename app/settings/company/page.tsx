"use client";

import { useEffect, useState } from 'react';
import { useProtectedRoute } from '@/app/hooks/useProtected';
import api from '@/app/lib/api';

interface CompanySettings {
  facebook: string;
  instagram: string;
  whatsapp: string;
  whatsappDisplay: string;
  email: string;
  logo: string;
}

export default function CompanySettingsPage() {
  const { user, isLoading } = useProtectedRoute();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<CompanySettings>({ facebook: '', instagram: '', whatsapp: '', whatsappDisplay: '', email: '', logo: '' });
  const [logoFile, setLogoFile] = useState<File | null>(null);

  useEffect(() => {
    let mounted = true;
    api.get('/company-settings')
      .then(res => { if (mounted) setData(res.data); })
      .catch(() => {})
    return () => { mounted = false; };
  }, []);

  const handleSave = async () => {
    setLoading(true);
    try {
      // If there's a logo file, upload it first
      if (logoFile) {
        const fd = new FormData();
        fd.append('logo', logoFile);
        const up = await api.post('/company-settings/logo', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        setData(up.data.data);
      }

      // Update settings
      const payload = {
        facebook: data.facebook,
        instagram: data.instagram,
        whatsapp: data.whatsapp,
        whatsappDisplay: data.whatsappDisplay,
        email: data.email,
      };
      await api.put('/company-settings', payload);
      alert('تم حفظ إعدادات الشركة بنجاح');
    } catch (err) {
      console.error(err);
      alert('حدث خطأ أثناء الحفظ');
    } finally { setLoading(false); }
  };

  if (isLoading) return <div>Loading...</div>;

  return (
    <div dir="rtl" style={{ padding: 24, fontFamily: 'Segoe UI, Tahoma, Arial, sans-serif' }}>
      <h1 style={{ marginBottom: 8 }}>إعدادات الشركة</h1>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 20 }}>
        <div style={{ background: '#fff', padding: 18, borderRadius: 12, border: '1px solid #e6eef8' }}>
          <label style={{ display: 'block', marginBottom: 6, fontWeight: 700 }}>فيسبوك</label>
          <input value={data.facebook || ''} onChange={e => setData(prev => ({ ...prev, facebook: e.target.value }))} style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #e6eef8' }} />

          <label style={{ display: 'block', marginTop: 12, marginBottom: 6, fontWeight: 700 }}>انستجرام</label>
          <input value={data.instagram || ''} onChange={e => setData(prev => ({ ...prev, instagram: e.target.value }))} style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #e6eef8' }} />

          <label style={{ display: 'block', marginTop: 12, marginBottom: 6, fontWeight: 700 }}>واتساب (رابط)</label>
          <input value={data.whatsapp || ''} onChange={e => setData(prev => ({ ...prev, whatsapp: e.target.value }))} style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #e6eef8' }} />

          <label style={{ display: 'block', marginTop: 12, marginBottom: 6, fontWeight: 700 }}>واتساب (عرض)</label>
          <input value={data.whatsappDisplay || ''} onChange={e => setData(prev => ({ ...prev, whatsappDisplay: e.target.value }))} style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #e6eef8' }} />

          <label style={{ display: 'block', marginTop: 12, marginBottom: 6, fontWeight: 700 }}>بريد إلكتروني</label>
          <input value={data.email || ''} onChange={e => setData(prev => ({ ...prev, email: e.target.value }))} style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #e6eef8' }} />

          <div style={{ marginTop: 18, display: 'flex', gap: 10 }}>
            <button onClick={handleSave} disabled={loading} style={{ padding: '10px 14px', borderRadius: 10, background: '#1e3a5f', color: '#fff', border: 'none', cursor: 'pointer' }}>{loading ? 'جاري الحفظ...' : 'حفظ'}</button>
          </div>
        </div>

        <div style={{ background: '#fff', padding: 18, borderRadius: 12, border: '1px solid #e6eef8', textAlign: 'center' }}>
          <div style={{ marginBottom: 10, fontWeight: 700 }}>شعار الشركة</div>
          <div style={{ width: 160, height: 160, margin: '0 auto 12px', borderRadius: 12, overflow: 'hidden', border: '1px solid #eef2f7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {data.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={data.logo} alt="logo" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src="/logo.png" alt="logo" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
            )}
          </div>
          <input type="file" accept="image/*" onChange={e => setLogoFile(e.target.files?.[0] || null)} />
          <div style={{ marginTop: 12, fontSize: 12, color: '#64748b' }}>رفع صورة جديدة للوجو سيستبدل الحالي.</div>
        </div>
      </div>
    </div>
  );
}
