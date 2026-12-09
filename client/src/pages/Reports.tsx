import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Download,
  Printer,
  Trash2,
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  MapPin,
  Shield,
  X,
  ExternalLink,
  Sparkles,
  Info,
} from 'lucide-react';
import {
  exportInspectionsToCSV,
  getStoredInspections,
  clearAllInspections,
  type StoredScanRecord,
} from '../services/storage';

const API_BASE = (import.meta as any).env?.VITE_API_BASE_URL || '/api';

export default function Reports() {
  const navigate = useNavigate();
  const [reports, setReports] = useState<any[]>([]);
  const [selectedReport, setSelectedReport] = useState<any | null>(null);
  const [filter, setFilter] = useState<'all' | 'compliant' | 'warning' | 'violation'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadReports = async () => {
    const local = getStoredInspections();
    if (local.length > 0) {
      setReports(local);
      setSelectedReport(local[0]);
    }

    // Also fetch any server-persisted scans from /api/history
    try {
      const res = await fetch(`${API_BASE}/history`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.scans) && data.scans.length > 0 && local.length === 0) {
          const mapped = data.scans.map((s: any) => ({
            id: s.id,
            productName: s.productName,
            brand: s.brand,
            category: s.category,
            score: s.score,
            statusText:
              s.compliance?.overallStatus === 'GREEN'
                ? 'COMPLIANT'
                : s.compliance?.overallStatus === 'YELLOW'
                  ? 'NEEDS REVIEW'
                  : 'NON-COMPLIANT',
            timestamp: new Date(s.scannedAt).toLocaleString('en-IN', {
              dateStyle: 'medium',
              timeStyle: 'short',
            }),
            imageThumbnail: '',
            geo: { district: 'Cloud Audit Record', evidenceHash: s.id },
            fullData: s,
          }));
          setReports(mapped);
          setSelectedReport(mapped[0]);
        }
      }
    } catch {
      // Offline or server cold-starting; local records remain active
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  // Optional 1-Click Demo Reports Loader (Explicitly labeled as Demo Data)
  const loadDemoReports = () => {
    const demoItems = [
      {
        id: `DEMO-${Date.now()}-1`,
        isDemo: true,
        productName: 'Mixed Fruit Jam (Demo Sample)',
        brand: 'Demo FMCG Foods Ltd.',
        category: 'Packaged Food',
        score: 75,
        statusText: 'NEEDS REVIEW',
        timestamp: new Date(Date.now() - 3600000).toLocaleString('en-IN', {
          dateStyle: 'medium',
          timeStyle: 'short',
        }),
        imageThumbnail: '',
        geo: {
          district: 'Demo Benchmark • Kanpur',
          evidenceHash: 'DEMO-PC-7841B',
        },
        fullData: {
          brand: 'Demo FMCG Foods Ltd.',
          category: 'Packaged Food',
          fssaiLicense: '10013022001539',
          mrp: '₹ 145.00 (Incl. of all taxes)',
          netWeight: '500 g',
          manufacturingDate: '08/2026',
          expiryDate: 'Best Before 12 Months',
          manufacturerAddress: 'Demo Food Park, Uttar Pradesh, India',
          countryOfOrigin: 'India',
          verdict: {
            title: 'NEEDS REVIEW (DEMO DATA)',
            subtext: 'High sugar advisory (54g/100g). Verify front-of-pack nutritional panel clarity.',
            color: '#D97706',
            bgColor: 'rgba(245, 158, 11, 0.12)',
            borderColor: '#F59E0B',
          },
          harmfulItems: [
            {
              ingredient: 'High Simple Sugar (54g / 100g)',
              level: 'ADVISORY',
              problem: 'Elevated sugar content relative to ICMR-NIN dietary guidelines.',
            },
          ],
          declarations: [
            { name: 'Maximum Retail Price (MRP)', status: 'PASS', details: '₹145.00 declared [LM Rule 6(1)(e)]' },
            { name: 'Net Quantity', status: 'PASS', details: '500 g in standard metric units [LM Rule 6(1)(c)]' },
            { name: 'FSSAI 14-Digit License', status: 'PASS', details: '10013022001539 verified [FSSAI Reg 5(7)]' },
            { name: 'Consumer Care Contact', status: 'REVIEW', details: 'Verify email & toll-free number [LM Rule 6(2)]' },
          ],
        },
      },
      {
        id: `DEMO-${Date.now()}-2`,
        isDemo: true,
        productName: 'Pure Cow Desi Ghee (Demo Sample)',
        brand: 'Demo Dairy Cooperative',
        category: 'Dairy & Clarified Butter',
        score: 96,
        statusText: 'COMPLIANT',
        timestamp: new Date(Date.now() - 7200000).toLocaleString('en-IN', {
          dateStyle: 'medium',
          timeStyle: 'short',
        }),
        imageThumbnail: '',
        geo: {
          district: 'Demo Benchmark • Lucknow',
          evidenceHash: 'DEMO-PC-1182A',
        },
        fullData: {
          brand: 'Demo Dairy Cooperative',
          category: 'Dairy & Clarified Butter',
          fssaiLicense: '10012021000071',
          mrp: '₹ 320.00 (Incl. of all taxes)',
          netWeight: '500 ml',
          manufacturingDate: '09/2026',
          expiryDate: 'Best Before 9 Months',
          manufacturerAddress: 'Demo Dairy Plant, Gujarat, India',
          countryOfOrigin: 'India',
          verdict: {
            title: 'COMPLIANT & VERIFIED (DEMO DATA)',
            subtext: 'All FSSAI (2020) and Legal Metrology (2011) declarations verified.',
            color: '#16A34A',
            bgColor: 'rgba(22, 163, 74, 0.10)',
            borderColor: '#16A34A',
          },
          harmfulItems: [],
          declarations: [
            { name: 'FSSAI 14-Digit License', status: 'PASS', details: '10012021000071 verified [FSSAI Reg 5(7)]' },
            { name: 'Maximum Retail Price (MRP)', status: 'PASS', details: '₹320.00 incl. of all taxes [LM Rule 6(1)(e)]' },
            { name: 'Net Quantity', status: 'PASS', details: '500 ml declared [LM Rule 6(1)(c)]' },
            { name: 'Country of Origin', status: 'PASS', details: 'India [LM Rule 6(10)]' },
          ],
        },
      },
    ];

    setReports(demoItems);
    setSelectedReport(demoItems[0]);
  };

  const handleClearAll = () => {
    if (window.confirm('Clear all saved scan reports from this browser?')) {
      clearAllInspections();
      setReports([]);
      setSelectedReport(null);
    }
  };

  const handleDeleteItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = reports.filter((item) => item.id !== id);
    setReports(updated);
    localStorage.setItem('packcheck_scan_history', JSON.stringify(updated));
    if (selectedReport?.id === id) {
      setSelectedReport(updated[0] || null);
    }
  };

  const handleExportCSV = () => {
    if (reports.length === 0) {
      alert('No scan reports available to export.');
      return;
    }
    exportInspectionsToCSV(reports as StoredScanRecord[]);
  };

  const filteredReports = reports.filter((r) => {
    const matchesSearch =
      r.productName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.brand?.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;

    if (filter === 'compliant') return r.score >= 80;
    if (filter === 'warning') return r.score >= 50 && r.score < 80;
    if (filter === 'violation') return r.score < 50;
    return true;
  });

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg)', color: 'var(--text)', padding: '24px 20px 80px' }}>
      {/* Top Header */}
      <div
        style={{
          maxWidth: '1280px',
          margin: '0 auto 24px auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
          borderBottom: '1px solid var(--line)',
          paddingBottom: '20px',
        }}
      >
        <div>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 800,
              letterSpacing: '1.2px',
              color: '#16A34A',
              textTransform: 'uppercase',
            }}
          >
            Scan History & Compliance Dossiers
          </span>
          <h1 style={{ fontSize: '28px', fontWeight: 800, margin: '4px 0 2px 0', color: 'var(--navy)' }}>
            Packaging Compliance Reports
          </h1>
          <p style={{ margin: 0, fontSize: '13px', color: 'var(--muted)' }}>
            Review past scanned products, filter by compliance status, and export audit-ready PDF or CSV reports.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            onClick={loadDemoReports}
            style={{
              padding: '8px 14px',
              backgroundColor: 'var(--surface)',
              color: 'var(--navy)',
              border: '1px solid var(--line)',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Sparkles size={14} color="#16A34A" /> Load Demo Samples
          </button>

          <button
            onClick={handleExportCSV}
            style={{
              padding: '8px 14px',
              backgroundColor: 'var(--surface)',
              color: '#16A34A',
              border: '1px solid var(--line)',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Download size={14} /> Export CSV
          </button>

          <button
            onClick={() => window.print()}
            style={{
              padding: '8px 14px',
              backgroundColor: '#101820',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Printer size={14} /> Export PDF
          </button>

          {reports.length > 0 && (
            <button
              onClick={handleClearAll}
              style={{
                padding: '8px 12px',
                backgroundColor: 'rgba(220, 38, 38, 0.08)',
                color: '#DC2626',
                border: '1px solid rgba(220, 38, 38, 0.25)',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <Trash2 size={13} /> Clear
            </button>
          )}

          <button
            onClick={() => navigate('/scanner')}
            style={{
              padding: '8px 16px',
              backgroundColor: '#16A34A',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Plus size={14} /> New Scan
          </button>
        </div>
      </div>

      <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
        {/* Filter Pills & Search */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '20px',
          }}
        >
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: `All (${reports.length})`, color: '#16A34A' },
              {
                id: 'compliant',
                label: `Compliant (${reports.filter((r) => r.score >= 80).length})`,
                color: '#16A34A',
              },
              {
                id: 'warning',
                label: `Needs Review (${reports.filter((r) => r.score >= 50 && r.score < 80).length})`,
                color: '#D97706',
              },
              {
                id: 'violation',
                label: `Non-Compliant (${reports.filter((r) => r.score < 50).length})`,
                color: '#DC2626',
              },
            ].map((pill) => {
              const active = filter === pill.id;
              return (
                <button
                  key={pill.id}
                  onClick={() => setFilter(pill.id as any)}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '999px',
                    fontSize: '12px',
                    fontWeight: 700,
                    border: `1px solid ${active ? pill.color : 'var(--line)'}`,
                    backgroundColor: active ? 'rgba(22, 163, 74, 0.10)' : 'var(--surface)',
                    color: active ? pill.color : 'var(--muted)',
                  }}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--line)',
              borderRadius: '10px',
              padding: '7px 12px',
            }}
          >
            <Search size={14} color="var(--muted)" />
            <input
              type="text"
              placeholder="Search product or brand..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text)',
                fontSize: '12.5px',
                outline: 'none',
                width: '200px',
              }}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                style={{ background: 'none', border: 'none', color: 'var(--muted)', fontSize: '12px' }}
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Empty State */}
        {reports.length === 0 ? (
          <div
            style={{
              backgroundColor: 'var(--surface)',
              border: '1.5px dashed var(--line)',
              borderRadius: '16px',
              padding: '56px 20px',
              textAlign: 'center',
            }}
          >
            <Shield size={42} color="#16A34A" style={{ marginBottom: '12px' }} />
            <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--navy)', margin: '0 0 6px 0' }}>
              No Scan Reports Saved Yet
            </h2>
            <p style={{ margin: '0 auto 20px auto', fontSize: '13.5px', color: 'var(--muted)', maxWidth: '480px' }}>
              Scan any packaged product in the Smart Scanner to generate a verified compliance dossier, or load sample reports to preview the format.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <button
                onClick={() => navigate('/scanner')}
                style={{
                  padding: '11px 20px',
                  backgroundColor: '#16A34A',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: 700,
                }}
              >
                Scan a Product Now
              </button>
              <button
                onClick={loadDemoReports}
                style={{
                  padding: '11px 20px',
                  backgroundColor: 'var(--surface2)',
                  color: 'var(--navy)',
                  border: '1px solid var(--line)',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: 700,
                }}
              >
                Preview Demo Reports
              </button>
            </div>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: selectedReport ? '1fr 450px' : '1fr',
              gap: '20px',
              alignItems: 'start',
            }}
          >
            {/* Scan History Table */}
            <div
              style={{
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--line)',
                borderRadius: '16px',
                overflow: 'hidden',
                boxShadow: 'var(--shadow)',
              }}
            >
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ backgroundColor: 'var(--surface2)', color: 'var(--muted)', borderBottom: '1px solid var(--line)' }}>
                      <th style={{ padding: '12px 16px' }}>Product & Brand</th>
                      <th style={{ padding: '12px 16px' }}>Score</th>
                      <th style={{ padding: '12px 16px' }}>Status</th>
                      <th style={{ padding: '12px 16px' }}>Scanned On</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredReports.map((item) => {
                      const isNonCompliant = item.score < 50;
                      const isWarning = item.score >= 50 && item.score < 80;
                      const scoreColor = isNonCompliant ? '#DC2626' : isWarning ? '#D97706' : '#16A34A';
                      const isSelected = selectedReport?.id === item.id;

                      return (
                        <tr
                          key={item.id}
                          onClick={() => setSelectedReport(item)}
                          style={{
                            borderBottom: '1px solid var(--line)',
                            cursor: 'pointer',
                            backgroundColor: isSelected ? 'rgba(22, 163, 74, 0.06)' : 'transparent',
                          }}
                        >
                          <td style={{ padding: '12px 16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              {item.imageThumbnail && (
                                <img
                                  src={item.imageThumbnail}
                                  alt={item.productName}
                                  style={{
                                    width: '40px',
                                    height: '40px',
                                    objectFit: 'cover',
                                    borderRadius: '8px',
                                    border: '1px solid var(--line)',
                                  }}
                                />
                              )}
                              <div>
                                <div style={{ fontWeight: 700, color: 'var(--navy)' }}>{item.productName}</div>
                                <div style={{ fontSize: '11.5px', color: 'var(--muted)' }}>
                                  {item.brand || item.fullData?.brand || 'Packaged Commodity'}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td style={{ padding: '12px 16px', fontWeight: 800, color: scoreColor }}>
                            {item.score}/100
                          </td>

                          <td style={{ padding: '12px 16px' }}>
                            <span
                              style={{
                                padding: '3px 9px',
                                borderRadius: '999px',
                                fontSize: '11px',
                                fontWeight: 700,
                                backgroundColor: isNonCompliant
                                  ? 'rgba(220, 38, 38, 0.1)'
                                  : isWarning
                                    ? 'rgba(245, 158, 11, 0.14)'
                                    : 'rgba(22, 163, 74, 0.12)',
                                color: scoreColor,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                            >
                              {isNonCompliant ? (
                                <AlertCircle size={11} />
                              ) : isWarning ? (
                                <AlertTriangle size={11} />
                              ) : (
                                <CheckCircle2 size={11} />
                              )}
                              {isNonCompliant ? 'NON-COMPLIANT' : isWarning ? 'NEEDS REVIEW' : 'COMPLIANT'}
                            </span>
                          </td>

                          <td style={{ padding: '12px 16px', fontSize: '11.5px', color: 'var(--muted)' }}>
                            <div>{item.timestamp}</div>
                            {item.geo?.district && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '3px', marginTop: '2px' }}>
                                <MapPin size={10} color="#16A34A" /> {item.geo.district}
                              </div>
                            )}
                          </td>

                          <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedReport(item);
                                }}
                                style={{
                                  padding: '5px 10px',
                                  backgroundColor: 'var(--surface2)',
                                  color: 'var(--navy)',
                                  border: '1px solid var(--line)',
                                  borderRadius: '6px',
                                  fontSize: '11.5px',
                                  fontWeight: 700,
                                }}
                              >
                                View
                              </button>
                              <button
                                onClick={(e) => handleDeleteItem(item.id, e)}
                                style={{
                                  padding: '5px 8px',
                                  backgroundColor: 'transparent',
                                  color: 'var(--muted)',
                                  border: '1px solid var(--line)',
                                  borderRadius: '6px',
                                  fontSize: '11px',
                                }}
                                title="Delete report"
                              >
                                ✕
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Detailed Compliance Report Drawer */}
            {selectedReport && (
              <div
                style={{
                  backgroundColor: 'var(--surface)',
                  border: '1px solid #16A34A',
                  borderRadius: '16px',
                  padding: '20px',
                  boxShadow: 'var(--shadow)',
                  position: 'sticky',
                  top: '84px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '12px',
                    borderBottom: '1px solid var(--line)',
                    paddingBottom: '10px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Shield size={16} color="#16A34A" />
                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: 'var(--navy)' }}>
                      Compliance Audit Report
                    </h3>
                  </div>
                  <button
                    onClick={() => setSelectedReport(null)}
                    style={{ background: 'none', border: 'none', color: 'var(--muted)', fontSize: '16px' }}
                  >
                    <X size={16} />
                  </button>
                </div>

                {selectedReport.imageThumbnail && (
                  <div style={{ textAlign: 'center', marginBottom: '12px' }}>
                    <img
                      src={selectedReport.imageThumbnail}
                      alt={selectedReport.productName}
                      style={{
                        width: '100%',
                        maxHeight: '150px',
                        objectFit: 'contain',
                        backgroundColor: 'var(--surface2)',
                        borderRadius: '8px',
                        border: '1px solid var(--line)',
                      }}
                    />
                  </div>
                )}

                <div style={{ marginBottom: '12px' }}>
                  <h4 style={{ margin: '0 0 2px 0', fontSize: '16px', fontWeight: 800, color: 'var(--navy)' }}>
                    {selectedReport.productName}
                  </h4>
                  <div style={{ fontSize: '12px', color: 'var(--muted)' }}>
                    {selectedReport.brand || selectedReport.fullData?.brand} • {selectedReport.timestamp}
                  </div>
                  <div style={{ fontSize: '10.5px', color: '#16A34A', marginTop: '3px', fontFamily: 'monospace' }}>
                    Audit ID: {selectedReport.geo?.evidenceHash || selectedReport.id}
                  </div>
                </div>

                {/* Extracted Key Metadata */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '6px',
                    marginBottom: '12px',
                    fontSize: '11.5px',
                  }}
                >
                  <div style={{ padding: '7px 9px', backgroundColor: 'var(--surface2)', borderRadius: '6px' }}>
                    <span style={{ color: 'var(--muted)' }}>Net Qty: </span>
                    <strong>{selectedReport.fullData?.netWeight || 'Not detected'}</strong>
                  </div>
                  <div style={{ padding: '7px 9px', backgroundColor: 'var(--surface2)', borderRadius: '6px' }}>
                    <span style={{ color: 'var(--muted)' }}>MRP: </span>
                    <strong>{selectedReport.fullData?.mrp || 'Not detected'}</strong>
                  </div>
                  <div style={{ padding: '7px 9px', backgroundColor: 'var(--surface2)', borderRadius: '6px' }}>
                    <span style={{ color: 'var(--muted)' }}>FSSAI: </span>
                    <strong>{selectedReport.fullData?.fssaiLicense || 'Not detected'}</strong>
                  </div>
                  <div style={{ padding: '7px 9px', backgroundColor: 'var(--surface2)', borderRadius: '6px' }}>
                    <span style={{ color: 'var(--muted)' }}>Expiry: </span>
                    <strong>{selectedReport.fullData?.expiryDate || 'Not detected'}</strong>
                  </div>
                </div>

                {/* Verdict Banner */}
                {selectedReport.fullData?.verdict && (
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: '8px',
                      backgroundColor: selectedReport.fullData.verdict.bgColor,
                      border: `1px solid ${selectedReport.fullData.verdict.borderColor}`,
                      marginBottom: '12px',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '12px',
                        fontWeight: 800,
                        color: selectedReport.fullData.verdict.color,
                        marginBottom: '2px',
                      }}
                    >
                      {selectedReport.fullData.verdict.title}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text)' }}>
                      {selectedReport.fullData.verdict.subtext}
                    </div>
                  </div>
                )}

                {/* Regulatory Checklist */}
                {selectedReport.fullData?.declarations && (
                  <div style={{ marginBottom: '12px' }}>
                    <div
                      style={{
                        fontSize: '11px',
                        fontWeight: 800,
                        color: 'var(--navy)',
                        textTransform: 'uppercase',
                        marginBottom: '6px',
                      }}
                    >
                      Regulatory Verification Checklist:
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', maxHeight: '220px', overflowY: 'auto' }}>
                      {selectedReport.fullData.declarations.map((d: any, idx: number) => (
                        <div
                          key={idx}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            backgroundColor: 'var(--surface2)',
                            padding: '6px 9px',
                            borderRadius: '6px',
                            fontSize: '11.5px',
                            gap: '8px',
                          }}
                        >
                          <span style={{ color: 'var(--text)' }}>{d.name}</span>
                          <span
                            style={{
                              fontSize: '10px',
                              fontWeight: 800,
                              color:
                                d.status === 'PASS' || d.status === 'Verified'
                                  ? '#16A34A'
                                  : d.status === 'REVIEW' || d.status === 'Unclear' || d.status === 'Exempt'
                                    ? '#D97706'
                                    : '#DC2626',
                            }}
                          >
                            {d.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Official Disclaimer */}
                <div
                  style={{
                    padding: '9px 10px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--surface2)',
                    fontSize: '10.5px',
                    color: 'var(--muted)',
                    display: 'flex',
                    gap: '6px',
                    alignItems: 'flex-start',
                    marginBottom: '12px',
                  }}
                >
                  <Info size={14} style={{ shrink: 0, marginTop: '1px' }} />
                  <span>
                    Disclaimer: Generated via AI label extraction and rule-based verification under FSSAI (2020) & Legal Metrology (2011). Unscanned label panels may appear as not detected. Informational audit aid only.
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => window.print()}
                    style={{
                      flex: 1,
                      padding: '9px',
                      backgroundColor: '#16A34A',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '12px',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '5px',
                    }}
                  >
                    <Printer size={13} /> Print / PDF
                  </button>
                  <button
                    onClick={() => navigate('/scanner')}
                    style={{
                      flex: 1,
                      padding: '9px',
                      backgroundColor: 'var(--surface2)',
                      color: 'var(--navy)',
                      border: '1px solid var(--line)',
                      borderRadius: '8px',
                      fontSize: '12px',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '5px',
                    }}
                  >
                    <ExternalLink size={13} /> New Scan
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
