import { useState } from 'react';
import { CheckCircle2, Circle, User, ShieldCheck, Cpu, Globe, Target } from 'lucide-react';

const ROADMAP = [
  { title: 'Core architecture and multimodal Gemini Vision ingestion', status: 'completed' },
  { title: 'Separated OCR extraction + deterministic FSSAI & Legal Metrology rule engine', status: 'completed' },
  { title: 'Pre-flight image gatekeeper (blur, non-product & format validation)', status: 'completed' },
  { title: 'Real-time mobile camera scanning & offline-first rural sync queue', status: 'completed' },
  { title: 'Analytics dashboard, multilingual support & PDF compliance dossiers', status: 'completed' },
  { title: 'Direct e-commerce & barcode database cross-verification', status: 'in-progress' },
];

const TEAM = [
  { name: 'Harsh Kumar Nigam', role: 'Team Leader & Full-Stack AI Architect' },
  { name: 'Sangam', role: 'Team Member' },
  { name: 'Adarsh Yadav', role: 'Team Member' },
  { name: 'Prashant', role: 'Team Member' },
  { name: 'Ankur', role: 'Team Member' },
  { name: 'Vivek', role: 'Team Member' },
];

export default function About() {
  const [activePhase, setActivePhase] = useState<number | null>(null);

  return (
    <main className="page about">
      <div className="about-hero">
        <span className="eyebrow">TEAM TECHVORTEX • SMART INDIA HACKATHON 2026</span>
        <h1>Turning packaging labels into transparent, verifiable compliance intelligence.</h1>
        <p>
          PackCheck AI bridges the gap between complex Indian packaging regulations and everyday consumers,
          kirana retailers, food businesses, and compliance officers—combining Gemini Vision OCR with a
          deterministic FSSAI (2020) and Legal Metrology (2011) rule engine.
        </p>
      </div>

      <div className="grid4" style={{ marginTop: '28px' }}>
        <div className="card">
          <div className="feature-icon">
            <Target size={20} />
          </div>
          <h3>Problem Statement</h3>
          <p>
            Millions of packaged goods lack clear MRP, expiry, ingredient, or FSSAI declarations, while manual label auditing is slow and error-prone.
          </p>
        </div>

        <div className="card">
          <div className="feature-icon">
            <ShieldCheck size={20} />
          </div>
          <h3>Key Innovation</h3>
          <p>
            Strict separation of AI label extraction from rule-based legal verification—preventing hallucinated violations and respecting statutory exemptions.
          </p>
        </div>

        <div className="card">
          <div className="feature-icon">
            <Cpu size={20} />
          </div>
          <h3>Technology Stack</h3>
          <p>
            React, TypeScript, Vite, Node.js, Express REST APIs, Google Gemini Vision API, client-side image compression, and offline IndexedDB/LocalStorage sync.
          </p>
        </div>

        <div className="card">
          <div className="feature-icon">
            <Globe size={20} />
          </div>
          <h3>Social & Rural Impact</h3>
          <p>
            Multilingual Hindi/English explanations and offline-first scanning empower rural consumers and small shopkeepers to spot unsafe or non-compliant goods.
          </p>
        </div>
      </div>

      <h2 className="subhead">Development Roadmap</h2>
      <div className="roadmap">
        {ROADMAP.map((item, i) => {
          const isCompleted = item.status === 'completed';
          const isInProgress = item.status === 'in-progress';
          return (
            <div
              className={`road ${activePhase === i ? 'active' : ''}`}
              key={i}
              onClick={() => setActivePhase(i)}
              style={{
                cursor: 'pointer',
                border: activePhase === i ? '1px solid var(--primary)' : '1px solid var(--line)',
                transition: 'all 0.2s ease',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>0{i + 1}</span>
                {isCompleted ? (
                  <CheckCircle2 size={16} color="#16A34A" />
                ) : isInProgress ? (
                  <span style={{ fontSize: '10px', fontWeight: 700, color: '#D97706' }}>● IN PROGRESS</span>
                ) : (
                  <Circle size={14} color="var(--muted)" />
                )}
              </div>
              <b>Phase {i + 1}</b>
              <p>{item.title}</p>
            </div>
          );
        })}
      </div>

      <h2 className="subhead">Team TechVortex</h2>
      <div className="team-grid">
        {TEAM.map((member, i) => (
          <div className="card team" key={i}>
            <div className="avatar big">
              <User />
            </div>
            <h3>{member.name}</h3>
            <p style={{ margin: '4px 0 2px', fontWeight: 600 }}>{member.role}</p>
            <small style={{ color: 'var(--muted)', fontSize: '11px' }}>Team TechVortex</small>
          </div>
        ))}
      </div>
    </main>
  );
}
