// PackCheck AI - Real Backend AI Vision + Deterministic Regulatory Compliance Client
import { buildRegulationChecks, type ProductAnalysisData } from '../data/regulations';
import type { ComplianceEvaluation, GeoTag, ScanReport } from '../types';

export interface AnalysisResponse extends ProductAnalysisData {
  id?: string;
  isPackagedProduct?: boolean;
  isFoodPackaging: boolean;
  productName: string;
  detectedConfidence: number;
  rawOcrText?: string;
  engineUsed: 'GEMINI_AI' | 'BACKEND_COMPLIANCE_ENGINE';
  analysisTimestamp: string;
  compliance?: ComplianceEvaluation;
  manufacturingDate?: string;
  qrCode?: string;
  agmarkMark?: string;
  bisIsiMark?: string;
  allergenInfo?: string;
  geoTag?: GeoTag | null;
  error?: string;
  errorCode?: string;
}

export type LoadingProgressCallback = (step: string, progress: number) => void;

export interface ImageValidationResult {
  valid: boolean;
  code?: string;
  error?: string;
  isFoodProduct?: boolean;
  category?: string;
  productName?: string;
}

const API_BASE = (import.meta as any).env?.VITE_API_BASE_URL || '/api';

// Compress & optimize image on canvas while preserving full RGB color (needed for Veg/Non-Veg dot detection)
export async function optimizePackagingImage(imageUri: string, maxDim = 1600, quality = 0.88): Promise<string> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return imageUri;
  if (!imageUri.startsWith('data:image/')) return imageUri;

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        let w = img.width;
        let h = img.height;
        if (w <= maxDim && h <= maxDim && imageUri.length < 1_800_000) {
          return resolve(imageUri);
        }
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(imageUri);

        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch {
        resolve(imageUri);
      }
    };
    img.onerror = () => resolve(imageUri);
    img.src = imageUri;
  });
}

// Fast local pre-flight check (avoids duplicate Gemini roundtrip; /api/analyze performs full vision validation)
export async function validatePackagingImage(
  imagePreview: string,
  _fileName = '',
  _language = 'English'
): Promise<ImageValidationResult> {
  if (!imagePreview || imagePreview.length < 500) {
    return {
      valid: false,
      code: 'EMPTY_IMAGE',
      error: 'No valid image provided. Please upload or capture a packaged product photo.',
    };
  }

  return {
    valid: true,
    isFoodProduct: true,
    category: 'Packaged Commodity',
    productName: 'Pending Vision Extraction',
  };
}

// Fetch helper with timeout + automatic retry for Render cold-start wake-up
async function fetchWithRetry(
  url: string,
  options: RequestInit,
  retries = 1,
  timeoutMs = 65_000,
  onRetry?: () => void
): Promise<Response> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(timer);

      // Retry once if Render free-tier gateway is waking up (502/503/504)
      if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt < retries) {
        onRetry?.();
        await new Promise((r) => setTimeout(r, 2500));
        continue;
      }
      return res;
    } catch (err) {
      clearTimeout(timer);
      if (attempt < retries) {
        onRetry?.();
        await new Promise((r) => setTimeout(r, 2500));
        continue;
      }
      throw err;
    }
  }
  throw new Error('Unable to reach compliance server.');
}

// Map backend ScanReport into legacy + upgraded AnalysisResponse shape
function mapBackendReportToAnalysisResponse(report: ScanReport): AnalysisResponse {
  const mappedDeclarations = (report.declarations || []).map((d) => ({
    name: d.name,
    status:
      d.status === 'Verified'
        ? 'PASS'
        : d.status === 'Unclear' || d.status === 'Exempt'
          ? 'REVIEW'
          : 'FAIL',
    details: d.details,
  }));

  const isVegDetected =
    !String(report.vegNonVegMark || '').toLowerCase().includes('non-veg') &&
    !String(report.vegNonVegMark || '').toLowerCase().includes('non veg');

  const responseObj: AnalysisResponse = {
    id: report.id,
    isPackagedProduct: report.isPackagedProduct !== false,
    isFoodPackaging: Boolean(report.isFoodPackaging),
    productName: report.productName || 'Not detected',
    brand: report.brand || 'Not detected',
    category: report.category || 'Packaged Commodity',
    detectedConfidence: report.productConfidence ?? 0,
    rawOcrText: report.ocrText || '',
    engineUsed: 'BACKEND_COMPLIANCE_ENGINE',
    analysisTimestamp: report.scannedAt || new Date().toISOString(),
    score: report.score ?? report.compliance?.complianceScore ?? 0,
    isDiabeticSafe: Boolean(report.isDiabeticSafe),
    isGlutenFree: Boolean(report.isGlutenFree),
    fssaiLicense: report.fssaiLicense || 'Not detected',
    batchNumber: report.batchNumber || 'Not detected',
    netWeight: report.netWeight || 'Not detected',
    mrp: report.mrp || 'Not detected',
    mfgDate: report.manufacturingDate || 'Not detected',
    manufacturingDate: report.manufacturingDate || 'Not detected',
    expiryDate: report.expiryDate || 'Not detected',
    consumerCare: report.consumerCare || 'Not detected',
    manufacturerAddress: report.manufacturer || 'Not detected',
    countryOfOrigin: report.countryOfOrigin || 'Not detected',
    barcode: report.barcode || 'Not detected',
    qrCode: report.qrCode || 'Not detected',
    agmarkMark: report.agmarkMark || 'Not detected',
    bisIsiMark: report.bisIsiMark || 'Not detected',
    allergenInfo: report.allergenInfo || 'Not detected',
    isVeg: isVegDetected,
    verdict: report.verdict,
    compliance: report.compliance,
    harmfulItems: report.harmfulItems || [],
    healthyAlternatives: report.healthyAlternatives || [],
    ingredients: report.ingredients || [],
    nutritionTable: report.nutritionTable || [],
    declarations: mappedDeclarations,
    geoTag: report.geoTag || null,
  };

  try {
    const checks = buildRegulationChecks(responseObj);
    if (checks && checks.length > 0) {
      (responseObj as any).regulationChecks = checks;
    }
  } catch {
    // Keep deterministic backend compliance checks intact
  }

  return responseObj;
}

// Master Packaging Analysis Orchestrator (Calls Real Backend /api/analyze with Auto-Retry)
export async function analyzeProductPackaging(
  imagePreview: string,
  fileName: string,
  _customApiKey?: string,
  onProgress?: LoadingProgressCallback,
  language = 'English',
  geoTag?: GeoTag | null
): Promise<AnalysisResponse> {
  if (!imagePreview || imagePreview.length < 500) {
    return {
      isPackagedProduct: false,
      isFoodPackaging: false,
      productName: 'Empty Image',
      brand: 'Not detected',
      category: 'Invalid',
      detectedConfidence: 0,
      score: 0,
      engineUsed: 'BACKEND_COMPLIANCE_ENGINE',
      analysisTimestamp: new Date().toISOString(),
      error: 'No image data found. Please upload or capture a clear product photo.',
      errorCode: 'EMPTY_IMAGE',
      isDiabeticSafe: false,
      isGlutenFree: false,
      verdict: {
        title: 'EMPTY IMAGE',
        subtext: 'Please upload or capture a product packaging photo.',
        color: '#DC2626',
        bgColor: 'rgba(220, 38, 38, 0.1)',
        borderColor: '#DC2626',
      },
      harmfulItems: [],
      healthyAlternatives: [],
      ingredients: [],
      nutritionTable: [],
      declarations: [],
    };
  }

  onProgress?.('🖼️ Optimizing packaging image for OCR & Vision...', 20);
  const optimizedImage = await optimizePackagingImage(imagePreview, 1600, 0.88);

  onProgress?.('🔍 Extracting label declarations via Gemini Vision...', 48);

  let response: Response;
  try {
    response = await fetchWithRetry(
      `${API_BASE}/analyze`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: optimizedImage,
          fileName: fileName || 'package.jpg',
          language,
          geoTag: geoTag || null,
        }),
      },
      1,
      65_000,
      () => onProgress?.('⏳ Waking up compliance engine, retrying scan...', 60)
    );
  } catch (networkErr: any) {
    const errorMsg =
      networkErr?.name === 'AbortError'
        ? 'Analysis timed out while waking up the server. Please click Analyze Product again.'
        : 'Network error connecting to compliance server. Please check your internet and retry.';

    return {
      isPackagedProduct: false,
      isFoodPackaging: false,
      productName: 'Connection Timeout',
      brand: 'Not detected',
      category: 'Network Error',
      detectedConfidence: 0,
      score: 0,
      engineUsed: 'BACKEND_COMPLIANCE_ENGINE',
      analysisTimestamp: new Date().toISOString(),
      error: errorMsg,
      errorCode: 'NETWORK_TIMEOUT',
      isDiabeticSafe: false,
      isGlutenFree: false,
      verdict: {
        title: 'CONNECTION TIMEOUT',
        subtext: errorMsg,
        color: '#F59E0B',
        bgColor: 'rgba(245, 158, 11, 0.12)',
        borderColor: '#F59E0B',
      },
      harmfulItems: [],
      healthyAlternatives: [],
      ingredients: [],
      nutritionTable: [],
      declarations: [],
    };
  }

  onProgress?.('⚖️ Running FSSAI & Legal Metrology rule verification...', 82);

  const data = await response.json().catch(() => null);

  if (!response.ok || !data) {
    const errorMsg =
      data?.error ||
      (response.status === 422
        ? 'No valid packaged product detected or image is too blurry. Please upload a clear packaged product label.'
        : 'Server analysis failed. Please check your connection and try again.');

    return {
      isPackagedProduct: false,
      isFoodPackaging: false,
      productName: 'Unable to verify product',
      brand: 'Not detected',
      category: 'Rejected Image',
      detectedConfidence: 0,
      score: 0,
      engineUsed: 'BACKEND_COMPLIANCE_ENGINE',
      analysisTimestamp: new Date().toISOString(),
      error: errorMsg,
      errorCode: data?.code || 'REJECTED_IMAGE',
      isDiabeticSafe: false,
      isGlutenFree: false,
      verdict: {
        title: 'IMAGE REJECTED',
        subtext: errorMsg,
        color: '#DC2626',
        bgColor: 'rgba(220, 38, 38, 0.1)',
        borderColor: '#DC2626',
      },
      harmfulItems: [],
      healthyAlternatives: [],
      ingredients: [],
      nutritionTable: [],
      declarations: [],
    };
  }

  const mapped = mapBackendReportToAnalysisResponse(data as ScanReport);
  onProgress?.('✅ Compliance audit ready', 100);
  return mapped;
}
