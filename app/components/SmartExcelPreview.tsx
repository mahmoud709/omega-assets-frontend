'use client';

import React, { useState } from 'react';
import * as XLSX from 'xlsx';

interface ExcelData {
  headers: string[];
  rows: any[];
}

export default function SmartExcelPreview() {
  const [excelData, setExcelData] = useState<ExcelData | null>(null);
  const [fileName, setFileName] = useState('');
  const [enableSmartGrouping, setEnableSmartGrouping] = useState(false);
  const [groupingInfo, setGroupingInfo] = useState('');

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();

    reader.onload = (event) => {
      try {
        const arrayBuffer = event.target?.result as ArrayBuffer;
        const workbook = XLSX.read(arrayBuffer, { type: 'array' });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[];

        if (data.length > 0) {
          const headers = data[0];
          const rows = data.slice(1);
          setExcelData({ headers, rows });
          setGroupingInfo('');
        }
      } catch (error) {
        console.error('Error reading file:', error);
        alert('خطأ في قراءة الملف');
      }
    };

    reader.readAsArrayBuffer(file);
  };

  const analyzeWithSmartGrouping = () => {
    if (!excelData) return;

    try {
      const analysis = {
        totalRows: excelData.rows.length,
        totalColumns: excelData.headers.length,
        columnTypes: {} as { [key: string]: string[] },
        uniqueValues: {} as { [key: string]: number },
      };

      // تحليل الأعمدة والقيم المميزة
      excelData.headers.forEach((header, idx) => {
        const values = excelData.rows
          .map(row => row[idx])
          .filter(v => v !== null && v !== undefined && v !== '');

        analysis.uniqueValues[header] = new Set(values).size;

        // تحديد نوع البيانات
        const types = new Set<string>();
        values.forEach(val => {
          if (typeof val === 'number') types.add('رقمي');
          else if (typeof val === 'string') types.add('نصي');
          else types.add('آخر');
        });
        analysis.columnTypes[header] = Array.from(types);
      });

      const info = `
📊 التجميع الذكي للبيانات:
━━━━━━━━━━━━━━━━━━━━━━━━━
📈 إجمالي الصفوف: ${analysis.totalRows}
📋 إجمالي الأعمدة: ${analysis.totalColumns}

🔍 تحليل الأعمدة:
${Object.entries(analysis.columnTypes)
  .map(
    ([col, types]) =>
      `  • ${col}: ${types.join(', ')} (${analysis.uniqueValues[col]} قيمة مميزة)`
  )
  .join('\n')}
      `;

      setGroupingInfo(info);
    } catch (error) {
      console.error('Error analyzing data:', error);
    }
  };

  return (
    <div
      dir="rtl"
      style={{
        backgroundColor: 'white',
        borderRadius: '16px',
        padding: '32px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
        marginTop: '24px',
      }}
    >
      {/* Header */}
      <div
        style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          borderRadius: '12px',
          padding: '24px',
          marginBottom: '24px',
          color: 'white',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
          <span style={{ fontSize: '24px' }}>👁️</span>
          <h2 style={{ margin: '0', fontSize: '20px', fontWeight: 'bold' }}>معاينة ملف Excel الذكي</h2>
        </div>
        <p style={{ margin: '8px 0 0 0', fontSize: '13px', opacity: 0.9 }}>
          قم بتحميل ملف Excel وتحليله ذكياً مع تجميع البيانات المشابهة
        </p>
      </div>

      {/* Upload Section */}
      <div style={{ marginBottom: '24px' }}>
        <label
          style={{
            display: 'inline-block',
            padding: '12px 20px',
            backgroundColor: '#4CAF50',
            color: 'white',
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: 'bold',
            fontSize: '14px',
            transition: 'background 0.3s',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#45a049')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#4CAF50')}
        >
          📁 اختر ملف Excel
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileUpload}
            style={{ display: 'none' }}
          />
        </label>

        {fileName && (
          <span style={{ marginRight: '12px', color: '#666', fontWeight: '500' }}>
            ✓ {fileName}
          </span>
        )}
      </div>

      {/* Smart Grouping Button */}
      {excelData && (
        <div style={{ marginBottom: '24px' }}>
          <button
            onClick={() => {
              setEnableSmartGrouping(!enableSmartGrouping);
              if (!enableSmartGrouping) {
                analyzeWithSmartGrouping();
              }
            }}
            style={{
              padding: '10px 20px',
              backgroundColor: enableSmartGrouping ? '#2196F3' : '#ddd',
              color: enableSmartGrouping ? 'white' : '#333',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: 'bold',
              fontSize: '14px',
              transition: 'all 0.3s',
            }}
          >
            {enableSmartGrouping ? '✓ التجميع الذكي مفعل' : '✗ تفعيل التجميع الذكي'}
          </button>
        </div>
      )}

      {/* Preview Section */}
      {excelData && (
        <>
          <h3 style={{ fontSize: '14px', fontWeight: 'bold', color: '#333', marginBottom: '12px' }}>
            معاينة البيانات:
          </h3>

          <div
            style={{
              overflowX: 'auto',
              marginBottom: '24px',
              border: '1px solid #e0e0e0',
              borderRadius: '8px',
            }}
          >
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '13px',
              }}
            >
              <thead>
                <tr style={{ backgroundColor: '#f5f5f5' }}>
                  {excelData.headers.map((header, idx) => (
                    <th
                      key={idx}
                      style={{
                        padding: '12px',
                        textAlign: 'right',
                        fontWeight: '600',
                        borderBottom: '2px solid #ddd',
                        color: '#333',
                      }}
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {excelData.rows.slice(0, 5).map((row, rowIdx) => (
                  <tr key={rowIdx} style={{ borderBottom: '1px solid #eee' }}>
                    {excelData.headers.map((_, colIdx) => (
                      <td
                        key={colIdx}
                        style={{
                          padding: '12px',
                          textAlign: 'right',
                          color: '#555',
                          backgroundColor: rowIdx % 2 === 0 ? '#fafafa' : 'white',
                        }}
                      >
                        {row[colIdx]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {excelData.rows.length > 5 && (
            <p style={{ color: '#999', fontSize: '12px', marginBottom: '16px' }}>
              عرض 5 صفوف من أصل {excelData.rows.length} صف
            </p>
          )}

          {/* Smart Grouping Analysis */}
          {enableSmartGrouping && groupingInfo && (
            <div
              style={{
                backgroundColor: '#f0f7ff',
                border: '2px solid #667eea',
                borderRadius: '8px',
                padding: '16px',
                whiteSpace: 'pre-wrap',
                fontFamily: 'monospace',
                fontSize: '12px',
                color: '#333',
                lineHeight: '1.8',
              }}
            >
              {groupingInfo}
            </div>
          )}
        </>
      )}

      {!excelData && (
        <div
          style={{
            textAlign: 'center',
            padding: '40px',
            color: '#999',
          }}
        >
          <p style={{ fontSize: '14px' }}>👆 اختر ملف Excel لعرض معاينته</p>
        </div>
      )}
    </div>
  );
}
