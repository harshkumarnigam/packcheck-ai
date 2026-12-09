// Shared TypeScript types used across the PackCheck AI frontend.

export type Status = 'PASS' | 'WARNING' | 'FAIL';
export type ComplianceColorStatus = 'GREEN' | 'YELLOW' | 'RED' | 'GREY';

export interface Field {
  name: string;
  value: string;
  status: Status;
  confidence: number | null;
  action: string;
}

export interface Violation {
  title: string;
  severity: string;
  detected: string;
  required: string;
  recommendation: string;
  reference: string;
}

export interface AnalysisSummary {
  pass: number;
  warning: number;
  fail: number;
}

export interface Analysis {
  productName: string;
  score: number;
  status: string;
  fields: Field[];
  violations: Violation[];
  summary: AnalysisSummary;
  notes: string;
}

export interface RegulatoryRuleCheck {
  ruleId: string;
  regulation: string;
  name: string;
  status: ComplianceColorStatus;
  verdict: string;
  details: string;
  evidence: string;
}

export interface ComplianceSummary {
  totalApplicable: number;
  verified: number;
  needsReview: number;
  nonCompliant: number;
  exempt: number;
}

export interface ComplianceEvaluation {
  overallStatus: 'GREEN' | 'YELLOW' | 'RED';
  complianceScore: number;
  summary: ComplianceSummary;
  fssaiChecks: RegulatoryRuleCheck[];
  legalMetrologyChecks: RegulatoryRuleCheck[];
  legacyDeclarations: LegacyDeclaration[];
}

export interface LegacyDeclaration {
  name: string;
  status: 'Verified' | 'Unclear' | 'Missing' | 'Exempt' | string;
  details: string;
}

export interface HarmfulItem {
  ingredient: string;
  level: string;
  color: string;
  problem: string;
}

export interface HealthyAlternative {
  name: string;
  brand: string;
  whyBetter: string;
  calories: string;
  tag: string;
}

export interface IngredientItem {
  name: string;
  percentage: string;
  type: string;
  safety: string;
}

export interface NutritionItem {
  parameter: string;
  value: string;
  perServe: string;
  status: string;
}

export interface VerdictInfo {
  title: string;
  subtext: string;
  color: string;
  bgColor: string;
  borderColor: string;
}

export interface GeoTag {
  lat: number;
  lng: number;
  label?: string;
}

export interface ScanReport {
  id: string;
  scannedAt: string;
  language?: string;
  imagePreview?: string;
  geoTag?: GeoTag | null;
  isPackagedProduct: boolean;
  isFoodPackaging: boolean;
  isBlurryOrUnreadable?: boolean;
  rejectionReason?: string;
  productName: string;
  productConfidence: number;
  identificationStatus: 'IDENTIFIED' | 'UNSURE';
  ocrText: string;
  category: string;
  brand: string;
  manufacturer: string;
  fssaiLicense: string;
  batchNumber: string;
  netWeight: string;
  mrp: string;
  manufacturingDate: string;
  expiryDate: string;
  consumerCare: string;
  countryOfOrigin: string;
  vegNonVegMark: string;
  allergenInfo: string;
  score: number;
  isDiabeticSafe: boolean;
  isGlutenFree: boolean;
  verdict: VerdictInfo;
  compliance: ComplianceEvaluation;
  harmfulItems: HarmfulItem[];
  healthyAlternatives: HealthyAlternative[];
  ingredients: IngredientItem[];
  nutritionTable: NutritionItem[];
  declarations: LegacyDeclaration[];
  barcode: string;
  qrCode: string;
  agmarkMark: string;
  bisIsiMark: string;
}

export interface AnalyticsResponse {
  isDemoData: boolean;
  totalScans: number;
  compliant: number;
  needsReview: number;
  nonCompliant: number;
  commonMissingDeclarations: { name: string; count: number }[];
  categoryBreakdown: { category: string; count: number }[];
}
