'use client';

import React, { useRef } from 'react';

export default function ReturnFormPage() {
  const printRef = useRef<HTMLDivElement>(null);
  const [showSignatures, setShowSignatures] = React.useState(false);
  const [projectName, setProjectName] = React.useState('');

  const handlePrint = () => {
    if (printRef.current) {
      const printWindow = window.open('', '', 'height=900,width=1200');
      if (printWindow) {
        printWindow.document.write(`
          <html>
          <head>
            <title>ورقة العهدة</title>
            <style>
              body { margin: 0; padding: 20px; font-family: Arial, sans-serif; direction: rtl; }
              * { box-sizing: border-box; }
            </style>
          </head>
          <body>
            ${printRef.current.innerHTML}
          </body>
          </html>
        `);
        printWindow.document.close();
        setTimeout(() => printWindow.print(), 250);
      }
    }
  };

  return (
    <div style={{ padding: '20px', backgroundColor: '#f5f5f5', minHeight: '100vh' }}>
      <div style={{ marginBottom: '20px', display: 'flex', gap: '15px', flexWrap: 'wrap', alignItems: 'center' }}>
        <button
          onClick={handlePrint}
          style={{
            padding: '12px 24px',
            backgroundColor: '#1e3a5f',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '16px',
            fontWeight: 'bold',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          }}
        >
          🖨️ طباعة
        </button>
        
        <input 
          type="text"
          placeholder="اسم المشروع (اختياري)..."
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
          style={{
            padding: '10px 15px',
            border: '2px solid #ddd',
            borderRadius: '6px',
            fontSize: '14px',
            fontFamily: 'inherit',
            transition: 'border-color 0.3s',
          }}
          onFocus={(e) => e.currentTarget.style.borderColor = '#1e3a5f'}
          onBlur={(e) => e.currentTarget.style.borderColor = '#ddd'}
        />
        
        <button
          onClick={() => setShowSignatures(!showSignatures)}
          style={{
            padding: '10px 16px',
            backgroundColor: showSignatures ? '#4CAF50' : '#ddd',
            color: showSignatures ? 'white' : '#333',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: 'bold',
            transition: 'all 0.3s',
          }}
        >
          {showSignatures ? '✓ التوقيعات مفعلة' : '✗ التوقيعات معطلة'}
        </button>
      </div>

      <div
        ref={printRef}
        dir="rtl"
        style={{
          backgroundColor: 'white',
          padding: '35px 45px',
          maxWidth: '850px',
          margin: '0 auto',
          fontFamily: 'Arial, sans-serif',
          fontSize: '12px',
          lineHeight: '1.5',
          color: '#333',
          boxShadow: '0 0 20px rgba(0,0,0,0.1)',
        }}
      >
        {/* Header with Logo and Title */}
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: '20px',
          paddingBottom: '15px',
          borderBottom: '2px solid #000',
        }}>
          {/* Logo */}
          <div style={{ flex: 0 }}>
            <svg width="110" height="65" viewBox="0 0 200 120" xmlns="http://www.w3.org/2000/svg">
              <g>
                <circle cx="30" cy="40" r="28" fill="none" stroke="#1e3a5f" strokeWidth="2"/>
                <circle cx="30" cy="40" r="22" fill="none" stroke="#c9a227" strokeWidth="1.5"/>
                <text x="30" y="50" fontSize="32" fontWeight="bold" fill="#1e3a5f" textAnchor="middle" fontFamily="serif">Ω</text>
                <text x="80" y="30" fontSize="13" fontWeight="bold" fill="#1e3a5f" fontFamily="Arial">OMEGA</text>
                <text x="80" y="48" fontSize="9" fill="#666" fontFamily="Arial">CONTRACTING</text>
                <text x="80" y="60" fontSize="9" fill="#666" fontFamily="Arial">AND TRADING</text>
              </g>
            </svg>
          </div>

          {/* Title */}
          <div style={{ textAlign: 'center', flex: 1 }}>
            <h1 style={{ margin: '0 0 3px 0', fontSize: '20px', fontWeight: 'bold', color: '#1e3a5f' }}>
              كشف عهدة موظف
            </h1>
            <p style={{ margin: '0', fontSize: '10px', color: '#0066cc' }}>
              (إقرار استلام عهدة شخصية / مشروع)
            </p>
          </div>
        </div>

        {/* Employee Info Section */}
        <div style={{ marginBottom: '25px', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px' }}>
          {/* Employee Name */}
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontWeight: 'bold', fontSize: '12px', marginBottom: '8px', color: '#1e3a5f' }}>
              👤 اسم الموظف
            </div>
            <div style={{
              borderBottom: '2px solid #333',
              paddingTop: '20px',
              minHeight: '25px',
              fontSize: '12px'
            }} />
          </div>

          {/* Position */}
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontWeight: 'bold', fontSize: '12px', marginBottom: '8px', color: '#1e3a5f' }}>
              💼 القسم / الوظيفة
            </div>
            <div style={{
              borderBottom: '2px solid #333',
              paddingTop: '20px',
              minHeight: '25px',
              fontSize: '12px'
            }} />
          </div>

          {/* Project */}
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontWeight: 'bold', fontSize: '12px', marginBottom: '8px', color: '#1e3a5f' }}>
              📋 {projectName || 'المشاريع التابع لها'}
            </div>
            <div style={{
              borderBottom: '2px solid #333',
              paddingTop: '20px',
              minHeight: '25px',
              fontSize: '12px'
            }} />
          </div>
        </div>

        {/* Table Title */}
        <div style={{ marginBottom: '12px', marginTop: '20px' }}>
          <h3 style={{ margin: '0', fontSize: '12px', fontWeight: 'bold', color: '#1e3a5f' }}>
            تفاصيل العهدة المسلمة:
          </h3>
        </div>

        {/* Table */}
        <table style={{
          width: '100%',
          borderCollapse: 'collapse',
          marginBottom: '30px',
          border: '1px solid #000',
          fontSize: '12px',
        }}>
          <thead>
            <tr style={{ backgroundColor: '#1e3a5f', color: 'white' }}>
              <th style={{ border: '1px solid #000', padding: '10px 5px', fontWeight: 'bold', textAlign: 'center', width: '5%' }}>ر</th>
              <th style={{ border: '1px solid #000', padding: '10px 5px', fontWeight: 'bold', textAlign: 'center', width: '15%' }}>الباركود (System ID)</th>
              <th style={{ border: '1px solid #000', padding: '10px 5px', fontWeight: 'bold', textAlign: 'center', width: '18%' }}>اسم الأصل / الموضع</th>
              <th style={{ border: '1px solid #000', padding: '10px 5px', fontWeight: 'bold', textAlign: 'center', width: '15%' }}>المشروع الحالي</th>
              <th style={{ border: '1px solid #000', padding: '10px 5px', fontWeight: 'bold', textAlign: 'center', width: '12%' }}>الكمية</th>
              <th style={{ border: '1px solid #000', padding: '10px 5px', fontWeight: 'bold', textAlign: 'center', width: '12%' }}>الحالة</th>
              <th style={{ border: '1px solid #000', padding: '10px 5px', fontWeight: 'bold', textAlign: 'center', width: '13%' }}>ملاحظات</th>
            </tr>
          </thead>
          <tbody>
            {[...Array(10)].map((_, idx) => (
              <tr key={idx} style={{ height: '40px' }}>
                <td style={{ border: '1px solid #ddd', padding: '5px', textAlign: 'center', fontWeight: 'bold' }}>
                  {idx + 1}
                </td>
                <td style={{ border: '1px solid #ddd', padding: '5px', textAlign: 'center' }} />
                <td style={{ border: '1px solid #ddd', padding: '5px', textAlign: 'center' }} />
                <td style={{ border: '1px solid #ddd', padding: '5px', textAlign: 'center' }} />
                <td style={{ border: '1px solid #ddd', padding: '5px', textAlign: 'center' }} />
                <td style={{ border: '1px solid #ddd', padding: '5px', textAlign: 'center' }} />
                <td style={{ border: '1px solid #ddd', padding: '5px', textAlign: 'center' }} />
              </tr>
            ))}
          </tbody>
        </table>

        {/* Signature Section */}
        {showSignatures && (
          <>
            <div style={{ marginTop: '40px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '60px' }}>
              {/* Employee Signature */}
              <div style={{ textAlign: 'center' }}>
                <div style={{ marginBottom: '60px' }}>
                  <div style={{
                    borderBottom: '2px solid #333',
                    height: '40px',
                  }} />
                </div>
                <p style={{ margin: '0 0 5px 0', fontWeight: 'bold', fontSize: '12px', color: '#1e3a5f' }}>
                  إقرار المسلم (الموظف)
                </p>
                <p style={{ margin: '3px 0 0 0', fontSize: '10px', color: '#666', lineHeight: '1.4' }}>
                  أقر بأنني استلمت الأصول المذكورة أعلاه وأعلن بالتفصيل عليها وتحمل المسئولية عند الطلب
                </p>
              </div>

              {/* Manager Signature */}
              <div style={{ textAlign: 'center' }}>
                <div style={{ marginBottom: '60px' }}>
                  <div style={{
                    borderBottom: '2px solid #333',
                    height: '40px',
                  }} />
                </div>
                <p style={{ margin: '0 0 5px 0', fontWeight: 'bold', fontSize: '12px', color: '#1e3a5f' }}>
                  اعتماد الإدارة (أمين المخزن / المدير)
                </p>
                <p style={{ margin: '3px 0 0 0', fontSize: '10px', color: '#666', lineHeight: '1.4' }}>
                  أقر بأن المسلم أعلاه استلم الأصول المذكورة منه ويحتفظ بها وأتحمل المسئولية عند الطلب
                </p>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Print Styles */}
      <style>{`
        @media print {
          body { margin: 0; padding: 0; }
          * { box-sizing: border-box; }
        }
      `}</style>
    </div>
  );
}
