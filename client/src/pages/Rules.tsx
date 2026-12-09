import { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  FileText,
  Info,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';

interface RuleDetail {
  id: string;
  category: 'Legal Metrology' | 'FSSAI' | 'AGMARK' | 'BIS / ISI' | 'HFSS Traffic Light' | 'Barcode GS1';
  title: string;
  shortDesc: string;
  actSection: string;
  mandatoryRequirement: string;
  specifications: string[];
  examples: {
    compliant: string;
    nonCompliant: string;
  };
  penaltyInfo: string;
}

const RULES_DATA: RuleDetail[] = [
  {
    id: 'lm-name',
    category: 'Legal Metrology',
    title: 'Product Name / Identity & Nature',
    shortDesc: 'Verify generic or common name declaring the true nature of the packaged commodity.',
    actSection: 'Rule 6(1)(a) - Legal Metrology (Packaged Commodities) Rules, 2011',
    mandatoryRequirement:
      'Every package must bear the generic or common name of the commodity on the Principal Display Panel (PDP). Fanciful or brand names alone are non-compliant.',
    specifications: [
      'Must clearly state the true commercial nature of the product (e.g., "Extruded Corn Snack" or "Toilet Soap").',
      'Letter height must adhere to the minimum PDP area proportion requirements (minimum 2mm to 4mm).',
      'Must not mislead the consumer regarding actual ingredients or composition.',
    ],
    examples: {
      compliant: 'Nacho Cheese Flavored Tortilla Chips (Generic commodity clearly declared)',
      nonCompliant: 'Crunchy Bites (No generic commodity description printed on front)',
    },
    penaltyInfo: 'Section 36(1) of Legal Metrology Act - Compounded penalty up to ₹25,000 for first offence.',
  },
  {
    id: 'lm-qty',
    category: 'Legal Metrology',
    title: 'Net Quantity in Metric SI Units',
    shortDesc: 'Verify net weight, volume, or count declared in standard metric SI units.',
    actSection: 'Rule 6(1)(b) & Rule 7 - Legal Metrology (Packaged Commodities) Rules, 2011',
    mandatoryRequirement:
      'The net quantity in terms of standard unit of weight (g, kg) or volume (ml, l) must be declared conspicuously on the principal display panel.',
    specifications: [
      'Must strictly use SI symbols: "g" or "kg" for solid commodities, "ml" or "l" for liquids.',
      'Symbols like "Gms", "gm", "KG", "ML" are non-standard metric symbols.',
      'Minimum font height ranges from 2mm (<50g) to 4mm (200g - 1kg) and 6mm (>1kg).',
    ],
    examples: {
      compliant: 'Net Qty: 500 g (or 1 kg / 750 ml)',
      nonCompliant: 'Net Wt.: 500 Gms / 500 gm (Non-standard metric abbreviation)',
    },
    penaltyInfo: 'Misleading quantity declaration invites product seizure and penalty under Rule 7.',
  },
  {
    id: 'lm-mrp',
    category: 'Legal Metrology',
    title: 'Maximum Retail Price (MRP & Unit Price)',
    shortDesc: 'Verify retail price formatted in ₹ inclusive of all taxes, plus unit sale price.',
    actSection: 'Rule 6(1)(e) - Legal Metrology (Packaged Commodities) Rules, 2011',
    mandatoryRequirement:
      'Retail sale price shall be printed in Indian Rupees (₹ or Rs.) clearly inclusive of all taxes. Unit Sale Price is required alongside MRP.',
    specifications: [
      'Must clearly state: "MRP ₹ xx.xx (incl. of all taxes)" or "MRP Rs. xx.xx (incl. of all taxes)".',
      'Unit Sale Price (e.g. ₹ 0.40 / g or ₹ 25.00 / 100g) required on standard retail packs.',
      'Stickers, smudging, or alteration over printed prices is strictly prohibited under Rule 6(2).',
    ],
    examples: {
      compliant: 'MRP ₹ 95.00 (Incl. of all taxes) | Unit Sale Price: ₹ 0.19 / g',
      nonCompliant: 'Price: 95/- (Missing ₹/Rs. currency symbol and "incl. of all taxes" text)',
    },
    penaltyInfo: 'Strict liability under LM Act with fines up to ₹50,000 for subsequent offences.',
  },
  {
    id: 'lm-contact',
    category: 'Legal Metrology',
    title: 'Consumer Care & Grievance Contact',
    shortDesc: 'Verify designated contact person, phone helpline, email, and full postal address.',
    actSection: 'Rule 6(2) - Legal Metrology (Packaged Commodities) Rules, 2011',
    mandatoryRequirement:
      'Every package shall bear the name, address, telephone number, and e-mail address of the person or office who can be contacted by the consumer in case of complaints.',
    specifications: [
      'Designated contact title (e.g. Consumer Care Manager) must be explicitly stated.',
      'Toll-Free or landline telephone number must be printed in legible font.',
      'Active official email ID for consumer grievance redressal is compulsory.',
    ],
    examples: {
      compliant: 'Consumer Care: Manager, Address as above, Tel: 1800-10-222, Email: care@brand.com',
      nonCompliant: 'For feedback visit website www.brand.com (Missing email/toll-free phone)',
    },
    penaltyInfo: 'Deficiency in consumer grievance redressal violates Section 36 of LM Act.',
  },
  {
    id: 'fssai-license',
    category: 'FSSAI',
    title: 'FSSAI 14-Digit License Number & Logo',
    shortDesc: 'Verify mandatory 14-digit FSSAI license number and regulatory logo on food packages.',
    actSection: 'Regulation 5(7) - FSSAI (Labelling and Display) Regulations, 2020',
    mandatoryRequirement:
      'The FSSAI logo and 14-digit license number of the manufacturing, packaging, and marketing entities must be displayed on the label in contrasting color.',
    specifications: [
      'Must follow the official FSSAI logo geometry and typeface.',
      'First digit indicates registration/license tier (1 = Central License, 2 = State).',
      'Exemptions apply to single-ingredient fresh agricultural produce or very small packages.',
    ],
    examples: {
      compliant: 'FSSAI Logo | Lic. No. 10014011002014 (14-digit number)',
      nonCompliant: 'FSSAI Lic Applied For / Missing 14-digit number on packaged food',
    },
    penaltyInfo: 'Unlicensed food distribution invites Section 63 penalties under FSS Act, 2006.',
  },
  {
    id: 'fssai-veg',
    category: 'FSSAI',
    title: 'Veg / Non-Veg Green/Brown Symbol',
    shortDesc: 'Verify green circle in green square for veg food and brown triangle for non-veg.',
    actSection: 'Regulation 5(4) - FSSAI (Labelling and Display) Regulations, 2020',
    mandatoryRequirement:
      'Every package of vegetarian food shall bear a green color filled circle inside a green square border. Non-vegetarian food shall bear a brown filled triangle inside a brown square.',
    specifications: [
      'Must be placed prominently near the product name or brand logo on PDP.',
      'Minimum dimension of square border: 6mm for packages up to 100cm² PDP.',
      'Exemptions apply to bottled water, single-ingredient salt, sugar, and tea/coffee.',
    ],
    examples: {
      compliant: 'Green square border containing filled green circle on contrasting background',
      nonCompliant: 'Black & white symbol or ambiguous icon without green square border',
    },
    penaltyInfo: 'Misleading vegetarian declaration invites prosecution for misbranded food under Section 52.',
  },
  {
    id: 'agmark-grading',
    category: 'AGMARK',
    title: 'AGMARK Grade Certification (Ghee, Oils, Honey)',
    shortDesc: 'Verify AGMARK grade replica (Special / Standard) for agricultural and dairy products.',
    actSection: 'Agricultural Produce (Grading and Marking) Act, 1937 & Ghee Grading Rules',
    mandatoryRequirement:
      'Commercial desi ghee, blended vegetable oils, and graded agricultural commodities display official AGMARK replica with serial number.',
    specifications: [
      'Must specify grade designation: "Special Grade" or "Standard Grade".',
      'Ghee must meet Baudouin test and Reichert-Meissl value standards.',
      'Must display official AGMARK emblem with unique batch lot serial.',
    ],
    examples: {
      compliant: 'AGMARK "Special Grade" Ghee - Certificate of Agmark Grading No. AG-7489',
      nonCompliant: 'Blended Edible Vegetable Oil sold without mandatory AGMARK certification',
    },
    penaltyInfo: 'Unauthorized or missing AGMARK mark on notified items is an offence under the 1937 Act.',
  },
  {
    id: 'bis-water',
    category: 'BIS / ISI',
    title: 'BIS Certification IS 14543 (Packaged Water)',
    shortDesc: 'Verify mandatory ISI mark and CM/L license number on packaged drinking water.',
    actSection: 'Bureau of Indian Standards (BIS) Act, 2016 & IS 14543 Mandatory Order',
    mandatoryRequirement:
      'No person shall manufacture, sell, or distribute packaged drinking water without the standard ISI mark under certification of BIS.',
    specifications: [
      'Must prominently display official ISI mark with standard number "IS:14543".',
      'Must bear the valid 7-digit Certification Marks License (CM/L) number.',
      'Must declare treatment technology: Ozonation / Reverse Osmosis / Mineral Infusion.',
    ],
    examples: {
      compliant: 'IS:14543 ISI Mark | CM/L-0002159 | Packaged Drinking Water',
      nonCompliant: 'Packaged Drinking Water sold without BIS ISI logo and CM/L license code',
    },
    penaltyInfo: 'Sale of non-ISI packaged drinking water is prohibited under FSSAI Section 31(2).',
  },
  {
    id: 'hfss-limits',
    category: 'HFSS Traffic Light',
    title: 'HFSS High Sugar, Sodium & Saturated Fat Advisory',
    shortDesc: 'Verify nutritional disclosures against ICMR-NIN dietary thresholds.',
    actSection: 'FSSAI Labelling & Display Regulations 2020 & ICMR-NIN Dietary Guidelines',
    mandatoryRequirement:
      'Nutritional information per 100g/100ml and % RDA contribution per serve must be declared clearly on pre-packaged foods.',
    specifications: [
      'Total Sugars: >10g / 100g triggers High Sugar advisory review.',
      'Saturated Fat: >5g / 100g triggers Saturated Fat advisory review.',
      'Sodium: >250mg / 100g triggers High Sodium advisory review.',
    ],
    examples: {
      compliant: 'Roasted Foxnuts: 1.2g Saturated Fat, 110mg Sodium per 100g',
      nonCompliant: 'Missing nutrition table or % RDA values on packaged snacks',
    },
    penaltyInfo: 'Misleading nutritional claims violate Consumer Protection Act 2019 & FSSAI rules.',
  },
  {
    id: 'barcode-gs1',
    category: 'Barcode GS1',
    title: 'EAN-13 Retail Barcode & Origin Prefix (890)',
    shortDesc: 'Verify standard 13-digit EAN barcode with GS1 India prefix 890 for retail traceability.',
    actSection: 'GS1 Global Standards & Legal Metrology Retail Traceability Advisory',
    mandatoryRequirement:
      'Retail packaged goods intended for modern trade carry a scan-compatible EAN-13 or QR code encoding GTIN and batch traceability.',
    specifications: [
      '13-digit standard EAN: Prefix "890" denotes product allocated by GS1 India.',
      'Must maintain clean quiet zones (margins) on left and right for optical scanners.',
      'Human-readable numerical digits must be printed beneath the bar lines.',
    ],
    examples: {
      compliant: 'EAN-13: 8901030865421 (GS1 India registered with clear scan contrast)',
      nonCompliant: 'Truncated or smudged barcode unreadable by checkout scanners',
    },
    penaltyInfo: 'Defective barcodes that cause billing mismatches violate Weights & Measures provisions.',
  },
];

export default function Rules() {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedRule, setSelectedRule] = useState<RuleDetail | null>(null);

  const categories = [
    { id: 'all', label: 'All Regulations', count: RULES_DATA.length },
    { id: 'Legal Metrology', label: 'Legal Metrology 2011', count: 4 },
    { id: 'FSSAI', label: 'FSSAI 2020', count: 2 },
    { id: 'AGMARK', label: 'AGMARK', count: 1 },
    { id: 'BIS / ISI', label: 'BIS / ISI', count: 1 },
    { id: 'HFSS Traffic Light', label: 'Nutrition / HFSS', count: 1 },
    { id: 'Barcode GS1', label: 'Barcode GS1', count: 1 },
  ];

  const filteredRules = RULES_DATA.filter((r) => {
    const matchesCategory = selectedCategory === 'all' || r.category === selectedCategory;
    const matchesSearch =
      r.title.toLowerCase().includes(search.toLowerCase()) ||
      r.category.toLowerCase().includes(search.toLowerCase()) ||
      r.shortDesc.toLowerCase().includes(search.toLowerCase()) ||
      r.actSection.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <main className="page" style={{ padding: '24px 20px 80px', maxWidth: '1280px', margin: '0 auto' }}>
      {/* Top Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '22px',
          flexWrap: 'wrap',
          gap: '14px',
          borderBottom: '1px solid var(--line)',
          paddingBottom: '18px',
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
            Regulatory Knowledge Base
          </span>
          <h1 style={{ fontSize: '28px', fontWeight: 800, color: 'var(--navy)', margin: '4px 0 2px 0' }}>
            Indian Packaging Compliance Rulebook
          </h1>
          <p style={{ margin: 0, fontSize: '13px', color: 'var(--muted)' }}>
            Interactive reference guide covering Legal Metrology (2011), FSSAI (2020), AGMARK, BIS, and ICMR-NIN guidelines.
          </p>
        </div>

        {/* Search Input */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: 'var(--surface)',
            border: '1px solid var(--line)',
            borderRadius: '10px',
            padding: '8px 14px',
            width: '100%',
            maxWidth: '300px',
          }}
        >
          <Search size={15} color="var(--muted)" />
          <input
            type="text"
            placeholder="Search rules (MRP, FSSAI, Ghee, Sugar)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text)',
              fontSize: '13px',
              outline: 'none',
              width: '100%',
            }}
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              style={{ background: 'none', border: 'none', color: 'var(--muted)', fontSize: '12px' }}
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Pills */}
      <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '12px', marginBottom: '20px' }}>
        {categories.map((cat) => {
          const isActive = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              style={{
                padding: '7px 14px',
                borderRadius: '999px',
                fontSize: '12px',
                fontWeight: 700,
                border: `1px solid ${isActive ? '#16A34A' : 'var(--line)'}`,
                backgroundColor: isActive ? 'rgba(22, 163, 74, 0.10)' : 'var(--surface)',
                color: isActive ? '#16A34A' : 'var(--muted)',
                whiteSpace: 'nowrap',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <span>{cat.label}</span>
              <span
                style={{
                  fontSize: '10.5px',
                  padding: '1px 6px',
                  borderRadius: '999px',
                  backgroundColor: isActive ? '#16A34A' : 'var(--surface2)',
                  color: isActive ? '#FFFFFF' : 'var(--muted)',
                }}
              >
                {cat.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Rules Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
        {filteredRules.map((rule) => (
          <div
            key={rule.id}
            onClick={() => setSelectedRule(rule)}
            style={{
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--line)',
              borderRadius: '14px',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              cursor: 'pointer',
              boxShadow: 'var(--shadow)',
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span
                  style={{
                    fontSize: '10.5px',
                    fontWeight: 800,
                    padding: '3px 8px',
                    borderRadius: '6px',
                    backgroundColor: 'rgba(22, 163, 74, 0.10)',
                    color: '#16A34A',
                    textTransform: 'uppercase',
                  }}
                >
                  {rule.category}
                </span>
                <Info size={14} color="var(--muted)" />
              </div>

              <h3 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--navy)', margin: '0 0 6px 0' }}>
                {rule.title}
              </h3>

              <div style={{ fontSize: '11.5px', color: '#16A34A', fontWeight: 600, marginBottom: '10px' }}>
                {rule.actSection}
              </div>

              <p style={{ fontSize: '12.5px', color: 'var(--muted)', lineHeight: 1.5, margin: '0 0 14px 0' }}>
                {rule.shortDesc}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '14px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '6px',
                    fontSize: '11.5px',
                    backgroundColor: 'rgba(22, 163, 74, 0.08)',
                    border: '1px solid rgba(22, 163, 74, 0.25)',
                    padding: '6px 8px',
                    borderRadius: '8px',
                  }}
                >
                  <CheckCircle2 size={13} color="#16A34A" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span style={{ color: 'var(--text)' }}>{rule.examples.compliant}</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '6px',
                    fontSize: '11.5px',
                    backgroundColor: 'rgba(220, 38, 38, 0.06)',
                    border: '1px solid rgba(220, 38, 38, 0.2)',
                    padding: '6px 8px',
                    borderRadius: '8px',
                  }}
                >
                  <ShieldAlert size={13} color="#DC2626" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span style={{ color: 'var(--text)' }}>{rule.examples.nonCompliant}</span>
                </div>
              </div>
            </div>

            <div
              style={{
                borderTop: '1px solid var(--line)',
                paddingTop: '10px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '11.5px',
              }}
            >
              <span style={{ color: '#D97706', fontWeight: 600 }}>{rule.penaltyInfo.split('-')[0]}</span>
              <span style={{ color: '#16A34A', fontWeight: 700 }}>View Details →</span>
            </div>
          </div>
        ))}
      </div>

      {/* Interactive Legal Detail Modal */}
      {selectedRule && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(16, 24, 32, 0.7)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 999,
            padding: '16px',
          }}
          onClick={() => setSelectedRule(null)}
        >
          <div
            style={{
              maxWidth: '620px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              backgroundColor: 'var(--surface)',
              border: '1px solid #16A34A',
              borderRadius: '16px',
              padding: '24px',
              color: 'var(--text)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                marginBottom: '14px',
                borderBottom: '1px solid var(--line)',
                paddingBottom: '12px',
              }}
            >
              <div>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 800,
                    padding: '3px 8px',
                    borderRadius: '6px',
                    backgroundColor: 'rgba(22, 163, 74, 0.10)',
                    color: '#16A34A',
                  }}
                >
                  {selectedRule.category}
                </span>
                <h2 style={{ fontSize: '21px', fontWeight: 800, margin: '6px 0 2px 0', color: 'var(--navy)' }}>
                  {selectedRule.title}
                </h2>
                <div style={{ fontSize: '12px', color: '#16A34A', fontWeight: 600 }}>{selectedRule.actSection}</div>
              </div>
              <button
                onClick={() => setSelectedRule(null)}
                style={{
                  background: 'var(--surface2)',
                  border: '1px solid var(--line)',
                  borderRadius: '8px',
                  width: '32px',
                  height: '32px',
                  display: 'grid',
                  placeItems: 'center',
                  color: 'var(--muted)',
                }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12px',
                  fontWeight: 800,
                  color: 'var(--navy)',
                  marginBottom: '6px',
                }}
              >
                <BookOpen size={14} color="#16A34A" /> Statutory Legal Mandate
              </div>
              <p
                style={{
                  margin: 0,
                  fontSize: '13px',
                  color: 'var(--text)',
                  lineHeight: 1.6,
                  backgroundColor: 'var(--surface2)',
                  padding: '12px',
                  borderRadius: '8px',
                }}
              >
                {selectedRule.mandatoryRequirement}
              </p>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12px',
                  fontWeight: 800,
                  color: 'var(--navy)',
                  marginBottom: '6px',
                }}
              >
                <FileText size={14} color="#16A34A" /> Verification Checklist:
              </div>
              <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '12.5px', color: 'var(--muted)', lineHeight: 1.6 }}>
                {selectedRule.specifications.map((spec, idx) => (
                  <li key={idx} style={{ marginBottom: '4px' }}>
                    {spec}
                  </li>
                ))}
              </ul>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px' }}>
              <div
                style={{
                  padding: '10px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(22, 163, 74, 0.08)',
                  border: '1px solid rgba(22, 163, 74, 0.25)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    color: '#16A34A',
                    fontWeight: 800,
                    fontSize: '11.5px',
                    marginBottom: '4px',
                  }}
                >
                  <CheckCircle2 size={13} /> Compliant Format
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--text)' }}>{selectedRule.examples.compliant}</div>
              </div>

              <div
                style={{
                  padding: '10px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(220, 38, 38, 0.06)',
                  border: '1px solid rgba(220, 38, 38, 0.25)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    color: '#DC2626',
                    fontWeight: 800,
                    fontSize: '11.5px',
                    marginBottom: '4px',
                  }}
                >
                  <ShieldAlert size={13} /> Non-Compliant Example
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--text)' }}>{selectedRule.examples.nonCompliant}</div>
              </div>
            </div>

            <div
              style={{
                padding: '10px 14px',
                borderRadius: '8px',
                backgroundColor: 'var(--surface2)',
                borderLeft: '4px solid #F59E0B',
                fontSize: '11.5px',
                color: 'var(--muted)',
                marginBottom: '14px',
              }}
            >
              <span style={{ color: '#D97706', fontWeight: 800 }}>Statutory Penalty Reference: </span>
              {selectedRule.penaltyInfo}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setSelectedRule(null)}
                style={{
                  padding: '8px 18px',
                  backgroundColor: '#101820',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '12.5px',
                  fontWeight: 700,
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
