import express from 'express';
import cors from 'cors';
import { GoogleGenAI, createPartFromBase64 } from '@google/genai';
import dotenv from 'dotenv';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const serverDirectory = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(serverDirectory, '.env') });

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(',') : true }));
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Rate Limiter with periodic memory cleanup
const requestLog = new Map();
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 25;

setInterval(() => {
  const now = Date.now();
  for (const [key, times] of requestLog.entries()) {
    const valid = times.filter((t) => now - t < RATE_WINDOW_MS);
    if (valid.length === 0) requestLog.delete(key);
    else requestLog.set(key, valid);
  }
}, RATE_WINDOW_MS).unref();

function rateLimit(req, res, next) {
  const now = Date.now();
  const key = req.ip || 'unknown';
  const recent = (requestLog.get(key) || []).filter((time) => now - time < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) {
    return res.status(429).json({ error: 'Too many analysis requests. Please try again in a minute.' });
  }
  recent.push(now);
  requestLog.set(key, recent);
  return next();
}

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const PORT = Number(process.env.PORT) || 4000;

const ai = GEMINI_API_KEY ? new GoogleGenAI({ apiKey: GEMINI_API_KEY }) : null;

// In-memory store for /api/history, /api/reports/:id, and /api/analytics
const scanHistoryStore = new Map();

// Strict AI Extraction Schema (AI ONLY extracts facts — never decides legal pass/fail)
const EXTRACTION_JSON_SCHEMA = {
  type: 'object',
  properties: {
    isPackagedProduct: { type: 'boolean' },
    isFoodProduct: { type: 'boolean' },
    isBlurryOrUnreadable: { type: 'boolean' },
    rejectionReason: { type: 'string' },
    productName: { type: 'string' },
    productConfidence: { type: 'number' },
    identificationStatus: { type: 'string' },
    ocrText: { type: 'string' },
    category: { type: 'string' },
    brand: { type: 'string' },
    manufacturer: { type: 'string' },
    fssaiLicense: { type: 'string' },
    batchNumber: { type: 'string' },
    netWeight: { type: 'string' },
    mrp: { type: 'string' },
    manufacturingDate: { type: 'string' },
    expiryDate: { type: 'string' },
    consumerCare: { type: 'string' },
    countryOfOrigin: { type: 'string' },
    vegNonVegMark: { type: 'string' },
    allergenInfo: { type: 'string' },
    isSingleIngredient: { type: 'boolean' },
    containsCommonAllergens: { type: 'boolean' },
    isDiabeticSafe: { type: 'boolean' },
    isGlutenFree: { type: 'boolean' },
    harmfulItems: {
      type: 'array',
      maxItems: 5,
      items: {
        type: 'object',
        properties: {
          ingredient: { type: 'string' },
          level: { type: 'string' },
          color: { type: 'string' },
          problem: { type: 'string' },
        },
        required: ['ingredient', 'level', 'color', 'problem'],
      },
    },
    healthyAlternatives: {
      type: 'array',
      maxItems: 2,
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          brand: { type: 'string' },
          whyBetter: { type: 'string' },
          calories: { type: 'string' },
          tag: { type: 'string' },
        },
        required: ['name', 'brand', 'whyBetter', 'calories', 'tag'],
      },
    },
    ingredients: {
      type: 'array',
      maxItems: 12,
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          percentage: { type: 'string' },
          type: { type: 'string' },
          safety: { type: 'string' },
        },
        required: ['name', 'percentage', 'type', 'safety'],
      },
    },
    nutritionTable: {
      type: 'array',
      maxItems: 12,
      items: {
        type: 'object',
        properties: {
          parameter: { type: 'string' },
          value: { type: 'string' },
          perServe: { type: 'string' },
          status: { type: 'string' },
        },
        required: ['parameter', 'value', 'perServe', 'status'],
      },
    },
    barcode: { type: 'string' },
    qrCode: { type: 'string' },
    agmarkMark: { type: 'string' },
    bisIsiMark: { type: 'string' },
  },
  required: [
    'isPackagedProduct',
    'isFoodProduct',
    'isBlurryOrUnreadable',
    'rejectionReason',
    'productName',
    'productConfidence',
    'identificationStatus',
    'ocrText',
    'category',
    'brand',
    'manufacturer',
    'fssaiLicense',
    'batchNumber',
    'netWeight',
    'mrp',
    'manufacturingDate',
    'expiryDate',
    'consumerCare',
    'countryOfOrigin',
    'vegNonVegMark',
    'allergenInfo',
    'isSingleIngredient',
    'containsCommonAllergens',
    'isDiabeticSafe',
    'isGlutenFree',
    'harmfulItems',
    'healthyAlternatives',
    'ingredients',
    'nutritionTable',
    'barcode',
    'qrCode',
    'agmarkMark',
    'bisIsiMark',
  ],
};

const EXTRACTION_PROMPT = `You are PackCheck AI, a forensic OCR and packaging extraction engine for ALL Indian packaged products (packaged food, beverages, nutraceuticals, cosmetics, personal care, and household packaged commodities).

First read all visible label text as OCR into ocrText, then extract structured packaging fields strictly from visible pixels. Return ONLY valid JSON.

CRITICAL RULES:
1. VALIDATION:
   - Set isPackagedProduct=true if the image shows ANY commercial packaged item, bottle, pouch, wrapper, box, tin, jar, sachet, or product label (front, back, or side view).
   - Set isPackagedProduct=false ONLY if the image is clearly NOT a packaged product (e.g., selfie, human face, event poster/flyer, laptop screen, furniture, raw unpackaged fruit/vegetable, or blank screen), and explain clearly in rejectionReason.
   - Set isBlurryOrUnreadable=true ONLY if the image is completely out of focus, pitch black, or zero words can be read. If front-of-pack brand/product text is readable, set isBlurryOrUnreadable=false even if back-panel details are not visible.
   - Set isFoodProduct=true for food, beverages, spices, snacks, dairy, oils, supplements; set isFoodProduct=false for cosmetics, soaps, detergents, electronics, or non-food packaged commodities.
2. ZERO FABRICATION:
   - Never invent, guess, or autocomplete unreadable or unphotographed values (such as FSSAI numbers, MRP, dates, or ingredients printed on the back side).
   - Use exact string "Not detected" when a field is not visible in this image.
   - Use "Unclear" if text is partially cut off, glinting, or smudged.
3. IDENTIFICATION:
   - Set identificationStatus="IDENTIFIED" and productConfidence (0-100) ONLY when visible label text supports the product name.
   - If unclear, set productName="Not detected", identificationStatus="UNSURE", and productConfidence below 60.
4. NUTRITION & HEALTH (for food products):
   - Extract visible ingredients and nutrition table values accurately.
   - Flag high sugar, high sodium, trans fat, palm oil, or harmful additives in harmfulItems.
   - Suggest 2 healthier Indian market alternatives if food product; return empty array [] if non-food.
5. MARKS & DECLARATIONS:
   - Look specifically for FSSAI 14-digit license number, Veg/Non-Veg symbol, AGMARK, BIS/ISI mark, barcode numbers, QR code presence, Mfg/Pkd date, Best Before/Expiry date, Net Weight/Volume, MRP (with ₹), Manufacturer/Packer/Importer address, Consumer Care contact, and Country of Origin.`;

function parseImagePayload(image) {
  const match = String(image).match(/^data:([^;]+);base64,(.+)$/);
  if (match) {
    return { mimeType: match[1], data: match[2] };
  }
  return { mimeType: 'image/jpeg', data: String(image) };
}

function isMissing(val) {
  if (!val) return true;
  const cleaned = String(val).trim().toLowerCase();
  return ['', 'not detected', 'n/a', 'none', 'null', 'undefined', 'unknown'].includes(cleaned);
}

function isUnclear(val) {
  if (!val) return false;
  return String(val).trim().toLowerCase().includes('unclear');
}

function parseNetQuantityGramsOrMl(netWeightStr) {
  if (isMissing(netWeightStr)) return null;
  const match = String(netWeightStr)
    .toLowerCase()
    .match(/(\d+(?:\.\d+)?)\s*(g|gm|gms|gram|grams|ml|kg|l|ltr)/);
  if (!match) return null;
  let qty = parseFloat(match[1]);
  if (match[2] === 'kg' || match[2] === 'l' || match[2] === 'ltr') qty *= 1000;
  return qty;
}

/**
 * Deterministic Regulatory Compliance Engine
 * Evaluates FSSAI (Labelling & Display) Regulations, 2020
 * & Legal Metrology (Packaged Commodities) Rules, 2011
 */
function runRegulatoryComplianceEngine(raw) {
  const isFood = Boolean(raw.isFoodProduct);
  const netQty = parseNetQuantityGramsOrMl(raw.netWeight);
  const isSmallPackExempt = netQty !== null && netQty <= 10; // Small pack exemption (<=10g/10ml)

  const fssaiChecks = [];
  const legalMetrologyChecks = [];

  const checkRule = ({
    ruleId,
    regulation,
    name,
    value,
    applicable = true,
    exemptionReason = '',
    validator = null,
  }) => {
    if (!applicable) {
      return {
        ruleId,
        regulation,
        name,
        status: 'GREY',
        verdict: 'Not Applicable / Exempt',
        details: exemptionReason || 'Exempt under applicable regulatory conditions.',
        evidence: isMissing(value) ? 'Exempt' : String(value),
      };
    }

    if (isMissing(value)) {
      return {
        ruleId,
        regulation,
        name,
        status: 'RED',
        verdict: 'Missing Declaration',
        details: `${name} was not found on the scanned packaging surface.`,
        evidence: 'Not detected on visible label',
      };
    }

    if (isUnclear(value)) {
      return {
        ruleId,
        regulation,
        name,
        status: 'YELLOW',
        verdict: 'Unclear / Needs Review',
        details: `${name} appears smudged, partially cut off, or low-contrast.`,
        evidence: String(value),
      };
    }

    if (validator) {
      const res = validator(String(value));
      if (!res.valid) {
        return {
          ruleId,
          regulation,
          name,
          status: 'RED',
          verdict: 'Potential Non-Compliance',
          details: res.reason,
          evidence: String(value),
        };
      }
    }

    return {
      ruleId,
      regulation,
      name,
      status: 'GREEN',
      verdict: 'Present & Verified',
      details: `${name} is clearly declared on the label.`,
      evidence: String(value),
    };
  };

  // 1. FSSAI (Labelling & Display) Regulations, 2020 (Applies ONLY to Food/Beverage/Nutraceuticals)
  if (isFood) {
    fssaiChecks.push(
      checkRule({
        ruleId: 'FSSAI-REG-5(1)',
        regulation: 'FSSAI (Labelling & Display) Regulations, 2020 - Reg 5(1)',
        name: 'Name of the Food',
        value: raw.productName,
      }),
      checkRule({
        ruleId: 'FSSAI-REG-5(2)',
        regulation: 'FSSAI (Labelling & Display) Regulations, 2020 - Reg 5(2)',
        name: 'List of Ingredients',
        value:
          Array.isArray(raw.ingredients) && raw.ingredients.length > 0
            ? raw.ingredients.map((i) => i.name).join(', ')
            : 'Not detected',
        applicable: !isSmallPackExempt && !raw.isSingleIngredient,
        exemptionReason: 'Exempt for single-ingredient foods or packages <= 10g/10ml.',
      }),
      checkRule({
        ruleId: 'FSSAI-REG-5(3)',
        regulation: 'FSSAI (Labelling & Display) Regulations, 2020 - Reg 5(3)',
        name: 'Nutritional Information Panel',
        value:
          Array.isArray(raw.nutritionTable) && raw.nutritionTable.length > 0
            ? `${raw.nutritionTable.length} nutritional parameters declared`
            : 'Not detected',
        applicable: !isSmallPackExempt,
        exemptionReason: 'Exempt for packages <= 10g/10ml or principal display area < 100 sq. cm.',
      }),
      checkRule({
        ruleId: 'FSSAI-REG-5(4)',
        regulation: 'FSSAI (Labelling & Display) Regulations, 2020 - Reg 5(4)',
        name: 'Veg / Non-Veg Symbol Declaration',
        value: raw.vegNonVegMark,
      }),
      checkRule({
        ruleId: 'FSSAI-REG-5(7)',
        regulation: 'FSSAI (Labelling & Display) Regulations, 2020 - Reg 5(7)',
        name: 'FSSAI Logo & 14-Digit License Number',
        value: raw.fssaiLicense,
        validator: (val) => {
          const digits = val.replace(/\D/g, '');
          if (digits.length !== 14) {
            return {
              valid: false,
              reason: `Detected ${digits.length} digits instead of mandatory 14-digit FSSAI license number.`,
            };
          }
          return { valid: true };
        },
      }),
      checkRule({
        ruleId: 'FSSAI-REG-5(14)',
        regulation: 'FSSAI (Labelling & Display) Regulations, 2020 - Reg 5(14)',
        name: 'Allergen Information',
        value: raw.allergenInfo,
        applicable: Boolean(raw.containsCommonAllergens),
        exemptionReason: 'No major statutory allergens identified in visible ingredients.',
      })
    );
  }

  // 2. Legal Metrology (Packaged Commodities) Rules, 2011 (Applies to ALL Pre-Packaged Products)
  legalMetrologyChecks.push(
    checkRule({
      ruleId: 'LM-RULE-6(1)(a)',
      regulation: 'Legal Metrology (Packaged Commodities) Rules, 2011 - Rule 6(1)(a)',
      name: 'Manufacturer / Packer / Importer Name & Address',
      value: raw.manufacturer,
    }),
    checkRule({
      ruleId: 'LM-RULE-6(1)(b)',
      regulation: 'Legal Metrology (Packaged Commodities) Rules, 2011 - Rule 6(1)(b)',
      name: 'Generic / Common Name of Commodity',
      value: raw.productName,
    }),
    checkRule({
      ruleId: 'LM-RULE-6(1)(c)',
      regulation: 'Legal Metrology (Packaged Commodities) Rules, 2011 - Rule 6(1)(c)',
      name: 'Net Quantity (Weight / Volume / Number)',
      value: raw.netWeight,
    }),
    checkRule({
      ruleId: 'LM-RULE-6(1)(d)',
      regulation: 'Legal Metrology (Packaged Commodities) Rules, 2011 - Rule 6(1)(d)',
      name: 'Month & Year of Manufacture / Packing',
      value: raw.manufacturingDate,
      applicable: !isSmallPackExempt,
      exemptionReason: 'Exempt for packages <= 10g or 10ml under Rule 26.',
    }),
    checkRule({
      ruleId: 'LM-RULE-6(1)(da)',
      regulation: 'Legal Metrology (Packaged Commodities) Rules, 2011 - Rule 6(1)(da)',
      name: 'Best Before / Use By / Expiry Date',
      value: raw.expiryDate,
      applicable: isFood || String(raw.category).toLowerCase().includes('cosmetic'),
      exemptionReason: 'Required for food, beverages, and cosmetics/personal care products.',
    }),
    checkRule({
      ruleId: 'LM-RULE-6(1)(e)',
      regulation: 'Legal Metrology (Packaged Commodities) Rules, 2011 - Rule 6(1)(e)',
      name: 'Maximum Retail Price (MRP incl. all taxes)',
      value: raw.mrp,
      validator: (val) => {
        if (!/\d/.test(val)) {
          return { valid: false, reason: 'MRP declaration lacks a readable numeric price.' };
        }
        return { valid: true };
      },
    }),
    checkRule({
      ruleId: 'LM-RULE-6(2)',
      regulation: 'Legal Metrology (Packaged Commodities) Rules, 2011 - Rule 6(2)',
      name: 'Consumer Care Contact Details',
      value: raw.consumerCare,
    }),
    checkRule({
      ruleId: 'LM-RULE-6(10)',
      regulation: 'Legal Metrology (Packaged Commodities) Rules, 2011 - Rule 6(10)',
      name: 'Country of Origin',
      value: raw.countryOfOrigin,
    })
  );

  const allChecks = [...fssaiChecks, ...legalMetrologyChecks];
  const applicableChecks = allChecks.filter((c) => c.status !== 'GREY');

  const greenCount = applicableChecks.filter((c) => c.status === 'GREEN').length;
  const yellowCount = applicableChecks.filter((c) => c.status === 'YELLOW').length;
  const redCount = applicableChecks.filter((c) => c.status === 'RED').length;

  const complianceScore =
    applicableChecks.length > 0
      ? Math.round(((greenCount * 1.0 + yellowCount * 0.5) / applicableChecks.length) * 100)
      : 0;

  let overallStatus = 'GREEN';
  if (redCount > 0) overallStatus = 'RED';
  else if (yellowCount > 0) overallStatus = 'YELLOW';

  // Backward-compatible declarations array for existing frontend components
  const legacyDeclarations = allChecks.map((c) => ({
    name: c.name,
    status:
      c.status === 'GREEN'
        ? 'Verified'
        : c.status === 'YELLOW'
          ? 'Unclear'
          : c.status === 'GREY'
            ? 'Exempt'
            : 'Missing',
    details: `${c.details} [${c.regulation}]`,
  }));

  return {
    overallStatus,
    complianceScore,
    summary: {
      totalApplicable: applicableChecks.length,
      verified: greenCount,
      needsReview: yellowCount,
      nonCompliant: redCount,
      exempt: allChecks.length - applicableChecks.length,
    },
    fssaiChecks,
    legalMetrologyChecks,
    legacyDeclarations,
  };
}

function normalizeReport(raw, language = 'English') {
  const compliance = runRegulatoryComplianceEngine(raw);
  const score = compliance.complianceScore;

  const statusConfig = {
    GREEN: {
      title: 'COMPLIANT & VERIFIED ✅',
      subtext: 'All applicable FSSAI and Legal Metrology declarations verified on visible packaging.',
      color: '#16A34A',
      bgColor: 'rgba(22, 163, 74, 0.12)',
      borderColor: '#16A34A',
    },
    YELLOW: {
      title: 'NEEDS REVIEW ⚠️',
      subtext: 'Some declarations are unclear or partially obscured. Scan back/side panels if needed.',
      color: '#F59E0B',
      bgColor: 'rgba(245, 158, 11, 0.14)',
      borderColor: '#F59E0B',
    },
    RED: {
      title: 'MISSING / NON-COMPLIANT DECLARATIONS ❌',
      subtext: `${compliance.summary.nonCompliant} mandatory declaration(s) missing or invalid on scanned panel.`,
      color: '#DC2626',
      bgColor: 'rgba(220, 38, 38, 0.12)',
      borderColor: '#DC2626',
    },
  }[compliance.overallStatus];

  const reportId = `PC-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

  return {
    id: reportId,
    scannedAt: new Date().toISOString(),
    language,
    isPackagedProduct: raw.isPackagedProduct !== false,
    isFoodPackaging: Boolean(raw.isFoodProduct),
    isBlurryOrUnreadable: Boolean(raw.isBlurryOrUnreadable),
    rejectionReason: raw.rejectionReason || '',
    productName: raw.productName || 'Not detected',
    productConfidence: Math.max(0, Math.min(100, Math.round(Number(raw.productConfidence) || 0))),
    identificationStatus: raw.identificationStatus === 'IDENTIFIED' ? 'IDENTIFIED' : 'UNSURE',
    ocrText: raw.ocrText || 'No readable text returned.',
    category: raw.category || (raw.isFoodProduct ? 'Packaged Food' : 'Packaged Commodity'),
    brand: raw.brand || 'Not detected',
    manufacturer: raw.manufacturer || 'Not detected',
    fssaiLicense: raw.fssaiLicense || 'Not detected',
    batchNumber: raw.batchNumber || 'Not detected',
    netWeight: raw.netWeight || 'Not detected',
    mrp: raw.mrp || 'Not detected',
    manufacturingDate: raw.manufacturingDate || 'Not detected',
    expiryDate: raw.expiryDate || 'Not detected',
    consumerCare: raw.consumerCare || 'Not detected',
    countryOfOrigin: raw.countryOfOrigin || 'Not detected',
    vegNonVegMark: raw.vegNonVegMark || 'Not detected',
    allergenInfo: raw.allergenInfo || 'Not detected',
    score,
    isDiabeticSafe: Boolean(raw.isDiabeticSafe),
    isGlutenFree: Boolean(raw.isGlutenFree),
    verdict: statusConfig,
    compliance,
    harmfulItems: Array.isArray(raw.harmfulItems) ? raw.harmfulItems : [],
    healthyAlternatives: Array.isArray(raw.healthyAlternatives) ? raw.healthyAlternatives : [],
    ingredients: Array.isArray(raw.ingredients) ? raw.ingredients : [],
    nutritionTable: Array.isArray(raw.nutritionTable) ? raw.nutritionTable : [],
    declarations: compliance.legacyDeclarations,
    barcode: raw.barcode || 'Not detected',
    qrCode: raw.qrCode || 'Not detected',
    agmarkMark: raw.agmarkMark || 'Not detected',
    bisIsiMark: raw.bisIsiMark || 'Not detected',
  };
}

async function extractWithGemini(base64Data, mimeType, fileName, language = 'English') {
  const fileHint = fileName ? `\nOriginal filename (context only, verify strictly from pixels): ${fileName}` : '';
  const languageHint = `\nRead English, Hindi, or regional text. Return explanations and rejectionReason in ${language}, keeping exact printed label text verbatim.`;

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: [
      createPartFromBase64(base64Data, mimeType),
      `${EXTRACTION_PROMPT}${languageHint}${fileHint}`,
    ],
    config: {
      responseMimeType: 'application/json',
      responseJsonSchema: EXTRACTION_JSON_SCHEMA,
      temperature: 0.1,
      maxOutputTokens: 8192,
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error('Gemini returned an empty response.');
  }

  try {
    return JSON.parse(text);
  } catch (parseError) {
    console.error('Invalid Gemini JSON:', text);
    throw new Error('Gemini returned incomplete JSON. Please try again.');
  }
}

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    geminiConfigured: Boolean(GEMINI_API_KEY),
    model: GEMINI_MODEL,
    engine: 'FSSAI-2020 + Legal-Metrology-2011 Deterministic Rule Engine',
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/validate-image', rateLimit, async (req, res) => {
  try {
    const { image, fileName, language } = req.body;
    if (!image || typeof image !== 'string') {
      return res.status(400).json({ valid: false, code: 'EMPTY_IMAGE', error: 'No image provided.' });
    }
    if (image.length < 2000) {
      return res.status(400).json({ valid: false, code: 'EMPTY_IMAGE', error: 'Image file is empty or corrupted.' });
    }
    if (image.length > 14_000_000) {
      return res.status(413).json({ valid: false, code: 'OVERSIZED_FILE', error: 'Image is too large. Upload an image under 10 MB.' });
    }
    if (!ai) {
      return res.status(503).json({ valid: false, code: 'NO_API_KEY', error: 'GEMINI_API_KEY is not configured on the server.' });
    }

    const { mimeType, data } = parseImagePayload(image);
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedMimes.includes(mimeType)) {
      return res.status(415).json({ valid: false, code: 'UNSUPPORTED_FILE', error: 'Unsupported format. Use JPG, PNG, or WEBP.' });
    }

    const raw = await extractWithGemini(data, mimeType, fileName || '', language || 'English');

    if (!raw.isPackagedProduct) {
      return res.status(422).json({
        valid: false,
        code: 'NON_PACKAGED_PRODUCT',
        error: raw.rejectionReason || 'Non-packaged object detected. Please scan a packaged product label.',
      });
    }

    if (raw.isBlurryOrUnreadable) {
      return res.status(422).json({
        valid: false,
        code: 'BLURRY_IMAGE',
        error: raw.rejectionReason || 'Packaging text is too blurry or unreadable. Please retake the photo.',
      });
    }

    return res.status(200).json({
      valid: true,
      isFoodProduct: Boolean(raw.isFoodProduct),
      category: raw.category,
      productName: raw.productName,
    });
  } catch (error) {
    console.error('Validation error:', error.message);
    return res.status(500).json({ valid: false, code: 'VALIDATION_ERROR', error: error.message });
  }
});

app.post('/api/analyze', rateLimit, async (req, res) => {
  try {
    const { image, fileName, language, geoTag } = req.body;
    if (!image || typeof image !== 'string') {
      return res.status(400).json({ error: 'No image provided' });
    }
    if (image.length < 2000) {
      return res.status(400).json({ error: 'Empty or corrupted image file.' });
    }
    if (image.length > 14_000_000) {
      return res.status(413).json({ error: 'Image is too large. Upload a compressed image under 10 MB.' });
    }
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server. Add it to server/.env and restart.',
      });
    }

    const { mimeType, data } = parseImagePayload(image);
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedMimes.includes(mimeType)) {
      return res.status(415).json({ error: 'Unsupported file format. Please upload JPG, PNG, or WEBP.' });
    }

    const raw = await extractWithGemini(data, mimeType, fileName || '', language || 'English');

    if (!raw.isPackagedProduct) {
      return res.status(422).json({
        error: raw.rejectionReason || 'No packaged product detected. Please upload a clear photo of a packaged product label.',
        code: 'NON_PACKAGED_PRODUCT',
        isPackagedProduct: false,
        isFoodPackaging: false,
      });
    }

    if (raw.isBlurryOrUnreadable) {
      return res.status(422).json({
        error: raw.rejectionReason || 'Packaging text is too blurry or unreadable. Please retake the photo in good lighting.',
        code: 'BLURRY_IMAGE',
        isPackagedProduct: true,
        isBlurryOrUnreadable: true,
      });
    }

    const report = normalizeReport(raw, language || 'English');
    if (geoTag) report.geoTag = geoTag;

    scanHistoryStore.set(report.id, report);

    return res.status(200).json(report);
  } catch (error) {
    console.error('Analysis error:', error.message);

    let message = error.message || 'Analysis failed. Check GEMINI_API_KEY and GEMINI_MODEL on Render.';
    try {
      const parsed = JSON.parse(message);
      message = parsed?.error?.message || message;
    } catch {
      // keep original message
    }

    return res.status(500).json({ error: message });
  }
});

app.get('/api/history', (req, res) => {
  const scans = Array.from(scanHistoryStore.values()).sort(
    (a, b) => new Date(b.scannedAt) - new Date(a.scannedAt)
  );
  res.json({ total: scans.length, scans });
});

app.get('/api/reports/:id', (req, res) => {
  const report = scanHistoryStore.get(req.params.id);
  if (!report) {
    return res.status(404).json({ error: 'Report not found.' });
  }
  res.json(report);
});

app.get('/api/analytics', (req, res) => {
  const scans = Array.from(scanHistoryStore.values());
  const totalScans = scans.length;
  const compliant = scans.filter((s) => s.compliance.overallStatus === 'GREEN').length;
  const needsReview = scans.filter((s) => s.compliance.overallStatus === 'YELLOW').length;
  const nonCompliant = scans.filter((s) => s.compliance.overallStatus === 'RED').length;

  const missingCounts = {};
  const categoryCounts = {};

  scans.forEach((scan) => {
    const cat = scan.category || 'Other';
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;

    [...scan.compliance.fssaiChecks, ...scan.compliance.legalMetrologyChecks]
      .filter((c) => c.status === 'RED')
      .forEach((c) => {
        missingCounts[c.name] = (missingCounts[c.name] || 0) + 1;
      });
  });

  res.json({
    isDemoData: totalScans === 0,
    totalScans,
    compliant,
    needsReview,
    nonCompliant,
    commonMissingDeclarations: Object.entries(missingCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
    categoryBreakdown: Object.entries(categoryCounts).map(([category, count]) => ({ category, count })),
  });
});

app.listen(PORT, () => {
  console.log(`PackCheck AI API running on http://localhost:${PORT}`);
  console.log(`Gemini: ${GEMINI_API_KEY ? 'configured' : 'NOT configured — set GEMINI_API_KEY'}`);
  console.log(`Model: ${GEMINI_MODEL}`);
});
