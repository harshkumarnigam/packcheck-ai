import {
  ArrowRight,
  ChevronRight,
  CheckSquare,
  UploadCloud,
  FileText as FileTextIcon,
  Scan,
  Shield,
  Zap,
  Scale,
  WifiOff,
  Globe,
  Cpu,
  Camera,
  BarChart3,
  FileCheck2,
  type LucideIcon,
} from 'lucide-react';
import type { NavigateFunction } from 'react-router-dom';

interface HomeProps {
  nav: NavigateFunction;
  loadSample: (index: number) => void;
}

type StepItem = [string, string, string, LucideIcon, string];

const STEPS: StepItem[] = [
  ['01', 'Upload or Capture', 'Snap a packaged product label via camera or drag-and-drop image.', UploadCloud, '/scanner'],
  ['02', 'AI + OCR Extraction', 'Validate image quality and extract visible declarations with evidence.', Scan, '/scanner'],
  ['03', 'Rule-Based Audit', 'Verify FSSAI (2020) & Legal Metrology (2011) rules with exemptions.', Scale, '/rules'],
  ['04', 'Compliance Dossier', 'View Green/Yellow/Red results in English or Hindi & export PDF.', FileTextIcon, '/reports'],
];

export default function Home({ nav, loadSample }: HomeProps) {
  return (
    <main>
      {/* HERO SECTION */}
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="pulse" /> Smart Packaging Intelligence & Compliance Platform
          </div>
          <h1>
            Verify Every <span>Packaged Label</span> with AI & Regulatory Precision
          </h1>
          <p>
            PackCheck AI extracts visible packaging declarations using Gemini Vision and verifies them against
            <strong> FSSAI (2020)</strong> and <strong>Legal Metrology (2011)</strong> rules—without AI guesswork.
          </p>
          <div className="hero-buttons">
            <button className="primary" onClick={() => nav('/scanner')}>
              Start Scanning <ArrowRight size={18} />
            </button>
            <button className="secondary" onClick={() => loadSample(1)}>
              Preview Sample Audit
            </button>
          </div>
          <div className="trust">
            <span>
              <Shield /> Separated AI & Rule Engine
            </span>
            <span>
              <Zap /> All Packaged Categories
            </span>
            <span>
              <WifiOff /> Offline-First Rural Sync
            </span>
            <span>
              <Globe /> Hindi & English Support
            </span>
          </div>
        </div>

        {/* INTERACTIVE HERO PREVIEW CARD */}
        <div
          className="hero-card interactive-card"
          onClick={() => nav('/scanner')}
          title="Click to open Smart Scanner"
          role="button"
          tabIndex={0}
          style={{ cursor: 'pointer' }}
        >
          <div className="scan-top">
            <span>DETERMINISTIC COMPLIANCE ENGINE</span>
            <span className="online">
              <i /> Ready
            </span>
          </div>

          <div className="mock-label">
            <div className="label-header">
              <div className="rice-badge">P</div>
              <div className="label-meta">
                <span className="brand-tag" style={{ fontSize: '11px', fontWeight: 800, color: '#16A34A' }}>
                  PACKAGED COMMODITY
                </span>
                <h4 className="product-title" style={{ margin: '2px 0', fontSize: '20px', color: '#101820' }}>
                  LABEL AUDIT PREVIEW
                </h4>
                <small>FSSAI 2020 + Legal Metrology 2011</small>
              </div>
            </div>

            <div className="scan-ring">
              <Scan size={30} />
            </div>

            <div className="box one">
              MRP & Net Qty <em>VERIFIED</em>
            </div>
            <div className="box two">
              Consumer Care <em>REVIEW</em>
            </div>
            <div className="box three">
              FSSAI 14-Digit <em>VERIFIED</em>
            </div>
          </div>

          <div className="score-mini">
            <div>
              <small>APPLICABLE RULE SCORE</small>
              <strong>
                88<span>/100</span>
              </strong>
            </div>
            <span className="status warning">1 Declaration Needs Review</span>
          </div>
        </div>
      </section>

      {/* QUICK WORKSPACE NAVIGATION */}
      <section className="section" style={{ paddingTop: '0', paddingBottom: '36px' }}>
        <div
          style={{
            backgroundColor: 'var(--surface)',
            border: '1px solid var(--line)',
            borderRadius: '18px',
            padding: '24px',
            boxShadow: 'var(--shadow)',
          }}
        >
          <div style={{ marginBottom: '16px' }}>
            <span className="eyebrow">Platform Modules</span>
            <h3 style={{ margin: '4px 0 0', fontSize: '19px', fontWeight: 800, color: 'var(--navy)' }}>
              Explore PackCheck AI Capabilities
            </h3>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
            {[
              {
                title: 'Smart Scanner',
                desc: 'Camera, upload, image validation & offline queue',
                path: '/scanner',
                Icon: Camera,
              },
              {
                title: 'Analytics Dashboard',
                desc: 'Compliance KPIs, monthly trends & missing fields',
                path: '/dashboard',
                Icon: BarChart3,
              },
              {
                title: 'Compliance Reports',
                desc: 'Scan history, search filters & PDF export',
                path: '/reports',
                Icon: FileCheck2,
              },
              {
                title: 'Regulatory Rulebook',
                desc: 'FSSAI 2020 & Legal Metrology 2011 clauses',
                path: '/rules',
                Icon: Scale,
              },
            ].map(({ title, desc, path, Icon }) => (
              <div
                key={path}
                onClick={() => nav(path)}
                style={{
                  backgroundColor: 'var(--surface2)',
                  border: '1px solid var(--line)',
                  borderRadius: '12px',
                  padding: '16px',
                  cursor: 'pointer',
                }}
              >
                <div className="feature-icon" style={{ marginBottom: '10px' }}>
                  <Icon size={18} />
                </div>
                <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--navy)' }}>{title}</div>
                <div style={{ fontSize: '12px', color: 'var(--muted)', marginTop: '3px' }}>{desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="section solution">
        <div className="center">
          <span className="eyebrow">HOW IT WORKS</span>
          <h2>4-Step Forensic Label Verification</h2>
          <p>AI extracts visible facts; deterministic statutory rules verify legal compliance.</p>
        </div>
        <div className="steps">
          {STEPS.map(([number, title, desc, Icon, path], i) => (
            <div
              className="step"
              key={title}
              onClick={() => nav(path)}
              style={{ cursor: 'pointer' }}
              role="button"
              tabIndex={0}
            >
              <span>{number}</span>
              <Icon size={24} />
              <h3>{title}</h3>
              <p style={{ fontSize: '12.5px', margin: '6px 0 0 0' }}>{desc}</p>
              {i < STEPS.length - 1 && <ChevronRight className="step-arrow" />}
            </div>
          ))}
        </div>
      </section>

      {/* REGULATORY COMPLIANCE & RURAL INDIA IMPACT */}
      <section className="section">
        <div className="section-head">
          <div>
            <span className="eyebrow">REGULATORY & SOCIAL IMPACT</span>
            <h2>Built for Indian Standards & Rural Bharat</h2>
          </div>
          <p>
            Combining deterministic legal rule verification with offline-first mobile workflows for every consumer and shopkeeper.
          </p>
        </div>

        <div className="grid4">
          <div className="card">
            <div className="feature-icon">
              <Scale size={20} />
            </div>
            <h3>FSSAI (2020) Verification</h3>
            <p>
              Checks 14-digit license format, Veg/Non-Veg mark, ingredients, nutrition panel, and allergens with small-pack exemptions.
            </p>
          </div>

          <div className="card">
            <div className="feature-icon">
              <CheckSquare size={20} />
            </div>
            <h3>Legal Metrology (2011)</h3>
            <p>
              Audits MRP (incl. taxes), standard SI Net Quantity, Mfg/Expiry dates, manufacturer address, and consumer care details across all commodities.
            </p>
          </div>

          <div className="card">
            <div className="feature-icon">
              <WifiOff size={20} />
            </div>
            <h3>Impact for Rural India</h3>
            <p>
              Compresses photos for low-bandwidth 2G/4G zones, queues scans offline, and explains risks in simple Hindi & English to prevent counterfeit or expired goods.
            </p>
          </div>

          <div className="card">
            <div className="feature-icon">
              <Cpu size={20} />
            </div>
            <h3>Zero-Hallucination Architecture</h3>
            <p>
              Gemini Vision extracts only verbatim label evidence; a separate TypeScript/Node rule engine evaluates statutory pass, review, or non-compliance.
            </p>
          </div>
        </div>
      </section>

      {/* CTA BANNER */}
      <section className="section demo-section" style={{ paddingTop: '10px' }}>
        <div className="demo-banner">
          <div>
            <span className="eyebrow">READY TO INSPECT</span>
            <h2>Scan any packaged product in seconds.</h2>
            <p>
              Upload a front or back packaging photo to inspect declarations, verify FSSAI & Legal Metrology rules, and download an audit report.
            </p>
          </div>
          <button className="primary" onClick={() => nav('/scanner')}>
            Open Smart Scanner <ArrowRight size={18} />
          </button>
        </div>
      </section>
    </main>
  );
}
