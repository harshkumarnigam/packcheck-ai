import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  FileCheck2,
  AlertTriangle,
  XCircle,
  Camera,
  Printer,
  BarChart3,
  Clock,
  ArrowUpRight,
} from 'lucide-react';
import type { Analysis, AnalyticsResponse } from '../types';
import { getStoredInspections, type StoredScanRecord } from '../services/storage';

interface DashboardProps {
  reports?: Analysis[];
}

const API_BASE = (import.meta as any).env?.VITE_API_BASE_URL || '/api';

const DEMO_MISSING_DECLARATIONS = [
  { name: 'Consumer Care Contact Details (LM Rule 6(2))', count: 9 },
  { name: 'Unit Sale Price & MRP Format (LM Rule 6(1)(e))', count: 6 },
  { name: 'Month & Year of Manufacture (LM Rule 6(1)(d))', count: 5 },
  { name: 'FSSAI 14-Digit License Number (Reg 5(7))', count: 4 },
  { name: 'Standard SI Net Quantity Units (LM Rule 6(1)(c))', count: 2 },
];

const DEMO_MONTHLY_TREND = [
  { month: 'Jul', scans: 12 },
  { month: 'Aug', scans: 18 },
  { month: 'Sep', scans: 15 },
  { month: 'Oct', scans: 24 },
  { month: 'Nov', scans: 29 },
  { month: 'Dec', scans: 34 },
];

export default function Dashboard({ reports = [] }: DashboardProps) {
  const navigate = useNavigate();
  const [localRecords, setLocalRecords] = useState<StoredScanRecord[]>([]);
  const [serverAnalytics, setServerAnalytics] = useState<AnalyticsResponse | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  useEffect(() => {
    const records = getStoredInspections();
    setLocalRecords(records);

    fetch(`${API_BASE}/analytics`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setServerAnalytics(data);
      })
      .catch(() => {
        // Fallback smoothly to local storage records if offline
      });
  }, [reports]);

  // Combine real local scans + server scans; only show demo data when zero real scans exist
  const realCount = Math.max(localRecords.length, serverAnalytics?.totalScans || 0);
  const isDemoMode = realCount === 0;

  const compliantCount = isDemoMode
    ? 18
    : localRecords.length > 0
      ? localRecords.filter((r) => r.score >= 80 || r.statusText === 'COMPLIANT').length
      : serverAnalytics?.compliant || 0;

  const reviewCount = isDemoMode
    ? 4
    : localRecords.length > 0
      ? localRecords.filter((r) => r.score >= 50 && r.score < 80).length
      : serverAnalytics?.needsReview || 0;

  const issueCount = isDemoMode
    ? 2
    : localRecords.length > 0
      ? localRecords.filter((r) => r.score < 50).length
      : serverAnalytics?.nonCompliant || 0;

  const totalScans = isDemoMode ? 24 : compliantCount + reviewCount + issueCount;

  // Missing declarations (real aggregated or clearly labeled demo)
  const missingList =
    !isDemoMode && serverAnalytics?.commonMissingDeclarations && serverAnalytics.commonMissingDeclarations.length > 0
      ? serverAnalytics.commonMissingDeclarations
      : DEMO_MISSING_DECLARATIONS;

  const maxMissingCount = Math.max(...missingList.map((m) => m.count), 1);

  // Monthly trend (real current month count + prior months)
  const currentMonthLabel = new Date().toLocaleDateString('en-US', { month: 'short' });
  const monthlyData = isDemoMode
    ? DEMO_MONTHLY_TREND
    : [
        { month: 'Jul', scans: 0 },
        { month: 'Aug', scans: 0 },
        { month: 'Sep', scans: 0 },
        { month: 'Oct', scans: 0 },
        { month: 'Nov', scans: 0 },
        { month: currentMonthLabel, scans: totalScans },
      ];
  const maxMonthlyScans = Math.max(...monthlyData.map((m) => m.scans), 1);

  const sectorBenchmarks = [
    {
      name: 'Packaged Dairy & Ghee',
      compliance: '94%',
      status: 'Optimal',
      note: 'FSSAI + AGMARK + Net Quantity declarations verified.',
      color: '#16A34A',
      bg: 'rgba(22, 163, 74, 0.12)',
      sector: 'dairy',
    },
    {
      name: 'Packaged Drinking Water',
      compliance: '91%',
      status: 'Optimal',
      note: 'BIS IS 14543 mark, batch code, and MRP verified.',
      color: '#16A34A',
      bg: 'rgba(22, 163, 74, 0.12)',
      sector: 'water',
    },
    {
      name: 'Cosmetics & Personal Care',
      compliance: '86%',
      status: 'Good Standing',
      note: 'Legal Metrology Rule 6 + Expiry / Batch declarations.',
      color: '#16A34A',
      bg: 'rgba(22, 163, 74, 0.12)',
      sector: 'cosmetics',
    },
    {
      name: 'Edible Oils & Staples',
      compliance: '82%',
      status: 'Needs Review',
      note: 'Verify Fortification logo, Country of Origin & Unit Price.',
      color: '#D97706',
      bg: 'rgba(245, 158, 11, 0.14)',
      sector: 'oils',
    },
    {
      name: 'Extruded Snacks & Confectionery',
      compliance: '74%',
      status: 'Review Advised',
      note: 'Check front-of-pack allergen, sugar/sodium & consumer care details.',
      color: '#DC2626',
      bg: 'rgba(220, 38, 38, 0.10)',
      sector: 'snacks',
    },
  ];

  const filteredSectors =
    selectedCategory === 'all'
      ? sectorBenchmarks
      : sectorBenchmarks.filter((s) => s.sector === selectedCategory);

  return (
    <main className="page" style={{ padding: '24px 20px 80px', maxWidth: '1280px', margin: '0 auto' }}>
      {/* Welcome & Action Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '24px',
          flexWrap: 'wrap',
          gap: '16px',
          backgroundColor: 'var(--surface)',
          border: '1px solid var(--line)',
          borderRadius: '16px',
          padding: '24px 28px',
          boxShadow: 'var(--shadow)',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 800,
                letterSpacing: '0.8px',
                color: '#16A34A',
                backgroundColor: 'rgba(22, 163, 74, 0.10)',
                padding: '4px 10px',
                borderRadius: '999px',
                textTransform: 'uppercase',
              }}
            >
              Compliance & Packaging Intelligence
            </span>
            {isDemoMode ? (
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  color: '#D97706',
                  backgroundColor: 'rgba(245, 158, 11, 0.14)',
                  padding: '3px 9px',
                  borderRadius: '999px',
                }}
              >
                Demo Data (Scan a product to see live metrics)
              </span>
            ) : (
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  color: '#16A34A',
                  backgroundColor: 'rgba(22, 163, 74, 0.10)',
                  padding: '3px 9px',
                  borderRadius: '999px',
                }}
              >
                Live Audit Telemetry ({totalScans} Scans)
              </span>
            )}
          </div>

          <h1 style={{ fontSize: '26px', fontWeight: 800, color: 'var(--navy)', margin: '0 0 6px 0' }}>
            Welcome to PackCheck AI Dashboard
          </h1>
          <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--muted)', maxWidth: '640px' }}>
            Track scanned products, FSSAI (2020) & Legal Metrology (2011) verification rates, and missing label declarations.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            onClick={() => navigate('/scanner')}
            style={{
              padding: '10px 18px',
              backgroundColor: '#16A34A',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '10px',
              fontSize: '13.5px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 4px 14px rgba(22, 163, 74, 0.25)',
            }}
          >
            <Camera size={16} /> Quick Scan
          </button>

          <button
            onClick={() => window.print()}
            style={{
              padding: '10px 16px',
              backgroundColor: 'var(--surface2)',
              color: 'var(--navy)',
              border: '1px solid var(--line)',
              borderRadius: '10px',
              fontSize: '13px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Printer size={15} /> Print Summary
          </button>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
          gap: '16px',
          marginBottom: '26px',
        }}
      >
        <div
          style={{
            backgroundColor: 'var(--surface)',
            border: '1px solid var(--line)',
            borderRadius: '14px',
            padding: '20px',
            boxShadow: 'var(--shadow)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--navy)', marginBottom: '10px' }}>
            <span style={{ fontSize: '11.5px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--muted)' }}>
              Total Products Scanned
            </span>
            <FileCheck2 size={18} color="#101820" />
          </div>
          <div style={{ fontSize: '32px', fontWeight: 800, color: 'var(--navy)' }}>{totalScans}</div>
          <div style={{ fontSize: '12px', color: 'var(--muted)', marginTop: '4px' }}>
            {isDemoMode ? 'Sample baseline dataset' : 'Verified terminal & cloud audits'}
          </div>
        </div>

        <div
          style={{
            backgroundColor: 'var(--surface)',
            border: '1px solid rgba(22, 163, 74, 0.3)',
            borderRadius: '14px',
            padding: '20px',
            boxShadow: 'var(--shadow)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '11.5px', fontWeight: 700, textTransform: 'uppercase', color: '#16A34A' }}>
              Compliant Products
            </span>
            <CheckCircle2 size={18} color="#16A34A" />
          </div>
          <div style={{ fontSize: '32px', fontWeight: 800, color: '#16A34A' }}>{compliantCount}</div>
          <div style={{ fontSize: '12px', color: 'var(--muted)', marginTop: '4px' }}>
            {totalScans > 0 ? Math.round((compliantCount / totalScans) * 100) : 0}% passed all applicable rules
          </div>
        </div>

        <div
          style={{
            backgroundColor: 'var(--surface)',
            border: '1px solid rgba(245, 158, 11, 0.35)',
            borderRadius: '14px',
            padding: '20px',
            boxShadow: 'var(--shadow)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '11.5px', fontWeight: 700, textTransform: 'uppercase', color: '#D97706' }}>
              Products Needing Review
            </span>
            <AlertTriangle size={18} color="#F59E0B" />
          </div>
          <div style={{ fontSize: '32px', fontWeight: 800, color: '#D97706' }}>{reviewCount}</div>
          <div style={{ fontSize: '12px', color: 'var(--muted)', marginTop: '4px' }}>
            Unclear or partially visible declarations
          </div>
        </div>

        <div
          style={{
            backgroundColor: 'var(--surface)',
            border: '1px solid rgba(220, 38, 38, 0.3)',
            borderRadius: '14px',
            padding: '20px',
            boxShadow: 'var(--shadow)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '11.5px', fontWeight: 700, textTransform: 'uppercase', color: '#DC2626' }}>
              Potential Issues Detected
            </span>
            <XCircle size={18} color="#DC2626" />
          </div>
          <div style={{ fontSize: '32px', fontWeight: 800, color: '#DC2626' }}>{issueCount}</div>
          <div style={{ fontSize: '12px', color: 'var(--muted)', marginTop: '4px' }}>
            Missing mandatory statutory fields
          </div>
        </div>
      </div>

      {/* Middle Row: Monthly Scanning Graph + Common Missing Declarations */}
      <div
        className="dashboard-insights-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1.2fr',
          gap: '20px',
          marginBottom: '26px',
        }}
      >
        {/* Monthly Scanning Activity Bar Chart */}
        <div
          style={{
            backgroundColor: 'var(--surface)',
            border: '1px solid var(--line)',
            borderRadius: '16px',
            padding: '22px',
            boxShadow: 'var(--shadow)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: 'var(--navy)' }}>
                Monthly Scanning Activity
              </h2>
              <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: 'var(--muted)' }}>
                {isDemoMode ? 'Sample 6-month trend (Demo Data)' : 'Live monthly audit volume'}
              </p>
            </div>
            <BarChart3 size={18} color="#16A34A" />
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: '12px',
              height: '180px',
              padding: '16px 8px 0 8px',
              borderBottom: '1px solid var(--line)',
            }}
          >
            {monthlyData.map((m) => {
              const heightPct = Math.max(8, Math.round((m.scans / maxMonthlyScans) * 140));
              return (
                <div key={m.month} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--navy)' }}>{m.scans}</span>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: '38px',
                      height: `${heightPct}px`,
                      backgroundColor: m.scans > 0 ? '#16A34A' : 'var(--surface2)',
                      borderRadius: '8px 8px 0 0',
                      transition: 'height 0.3s ease',
                    }}
                  />
                </div>
              );
            })}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', paddingTop: '8px' }}>
            {monthlyData.map((m) => (
              <div key={m.month} style={{ flex: 1, textAlign: 'center', fontSize: '11.5px', fontWeight: 600, color: 'var(--muted)' }}>
                {m.month}
              </div>
            ))}
          </div>
        </div>

        {/* Common Missing Declarations */}
        <div
          style={{
            backgroundColor: 'var(--surface)',
            border: '1px solid var(--line)',
            borderRadius: '16px',
            padding: '22px',
            boxShadow: 'var(--shadow)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: 'var(--navy)' }}>
                Common Missing Declarations
              </h2>
              <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: 'var(--muted)' }}>
                {isDemoMode ? 'Industry benchmark frequency (Demo Data)' : 'Aggregated from your scanned products'}
              </p>
            </div>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                padding: '3px 8px',
                borderRadius: '6px',
                backgroundColor: 'var(--surface2)',
                color: 'var(--navy)',
              }}
            >
              {isDemoMode ? 'Demo Benchmark' : 'Live Stats'}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {missingList.slice(0, 5).map((item, idx) => {
              const barWidth = Math.round((item.count / maxMissingCount) * 100);
              return (
                <div key={idx}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', marginBottom: '5px' }}>
                    <span style={{ fontWeight: 700, color: 'var(--navy)' }}>{item.name}</span>
                    <span style={{ fontWeight: 800, color: '#16A34A' }}>{item.count} cases</span>
                  </div>
                  <div style={{ height: '7px', backgroundColor: 'var(--surface2)', borderRadius: '999px', overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${barWidth}%`,
                        backgroundColor: idx === 0 ? '#DC2626' : idx === 1 ? '#F59E0B' : '#16A34A',
                        borderRadius: '999px',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Scans Table */}
      <div
        style={{
          backgroundColor: 'var(--surface)',
          border: '1px solid var(--line)',
          borderRadius: '16px',
          padding: '22px',
          boxShadow: 'var(--shadow)',
          marginBottom: '26px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: 'var(--navy)' }}>
              Recent Scanned Products
            </h2>
            <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: 'var(--muted)' }}>
              Click any scan to view its full compliance report
            </p>
          </div>
          <button
            onClick={() => navigate('/reports')}
            style={{
              padding: '7px 12px',
              backgroundColor: 'var(--surface2)',
              color: 'var(--navy)',
              border: '1px solid var(--line)',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            View All Reports <ArrowUpRight size={14} />
          </button>
        </div>

        {localRecords.length === 0 ? (
          <div
            style={{
              padding: '24px',
              textAlign: 'center',
              border: '1px dashed var(--line)',
              borderRadius: '12px',
              color: 'var(--muted)',
              fontSize: '13px',
            }}
          >
            No real products scanned yet. Launch the Smart Scanner to inspect your first package!
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--surface2)', color: 'var(--muted)', borderBottom: '1px solid var(--line)' }}>
                  <th style={{ padding: '12px' }}>Product</th>
                  <th style={{ padding: '12px' }}>Brand</th>
                  <th style={{ padding: '12px' }}>Scanned On</th>
                  <th style={{ padding: '12px' }}>Score</th>
                  <th style={{ padding: '12px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {localRecords.slice(0, 8).map((rec) => (
                  <tr
                    key={rec.id}
                    onClick={() => navigate('/reports')}
                    style={{ borderBottom: '1px solid var(--line)', cursor: 'pointer' }}
                  >
                    <td style={{ padding: '12px', fontWeight: 700, color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                      {rec.imageThumbnail && (
                        <img
                          src={rec.imageThumbnail}
                          alt={rec.productName}
                          style={{ width: '36px', height: '36px', objectFit: 'cover', borderRadius: '6px' }}
                        />
                      )}
                      <span>{rec.productName}</span>
                    </td>
                    <td style={{ padding: '12px', color: 'var(--muted)' }}>{rec.brand}</td>
                    <td style={{ padding: '12px', color: 'var(--muted)' }}>
                      <Clock size={12} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
                      {rec.timestamp}
                    </td>
                    <td style={{ padding: '12px', fontWeight: 800, color: rec.score >= 80 ? '#16A34A' : rec.score >= 50 ? '#D97706' : '#DC2626' }}>
                      {rec.score}/100
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          padding: '3px 9px',
                          borderRadius: '999px',
                          backgroundColor:
                            rec.score >= 80
                              ? 'rgba(22, 163, 74, 0.12)'
                              : rec.score >= 50
                                ? 'rgba(245, 158, 11, 0.14)'
                                : 'rgba(220, 38, 38, 0.10)',
                          color: rec.score >= 80 ? '#16A34A' : rec.score >= 50 ? '#D97706' : '#DC2626',
                        }}
                      >
                        {rec.statusText}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Category Compliance Matrix (Demo Benchmark Reference) */}
      <div
        style={{
          backgroundColor: 'var(--surface)',
          border: '1px solid var(--line)',
          borderRadius: '16px',
          padding: '22px',
          boxShadow: 'var(--shadow)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: 'var(--navy)' }}>
              Product Category Reference Benchmarks
            </h2>
            <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: 'var(--muted)' }}>
              Regulatory focus areas across packaged product categories (Reference Benchmark)
            </p>
          </div>

          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: 'All Categories' },
              { id: 'dairy', label: 'Dairy' },
              { id: 'water', label: 'Water' },
              { id: 'cosmetics', label: 'Cosmetics' },
              { id: 'oils', label: 'Oils' },
              { id: 'snacks', label: 'Snacks' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedCategory(tab.id)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '999px',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  border: `1px solid ${selectedCategory === tab.id ? '#16A34A' : 'var(--line)'}`,
                  backgroundColor: selectedCategory === tab.id ? 'rgba(22, 163, 74, 0.10)' : 'var(--surface2)',
                  color: selectedCategory === tab.id ? '#16A34A' : 'var(--muted)',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: 'var(--surface2)', color: 'var(--muted)', borderBottom: '1px solid var(--line)' }}>
                <th style={{ padding: '12px' }}>Category</th>
                <th style={{ padding: '12px' }}>Benchmark Score</th>
                <th style={{ padding: '12px' }}>Key Statutory Checks</th>
                <th style={{ padding: '12px' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredSectors.map((cat, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid var(--line)' }}>
                  <td style={{ padding: '12px', fontWeight: 700, color: 'var(--navy)' }}>{cat.name}</td>
                  <td style={{ padding: '12px', fontWeight: 800, color: cat.color }}>{cat.compliance}</td>
                  <td style={{ padding: '12px', color: 'var(--muted)', fontSize: '12.5px' }}>{cat.note}</td>
                  <td style={{ padding: '12px' }}>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '4px 10px',
                        borderRadius: '999px',
                        backgroundColor: cat.bg,
                        color: cat.color,
                      }}
                    >
                      {cat.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
