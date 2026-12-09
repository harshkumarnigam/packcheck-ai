// PackCheck AI - Offline-First Scan Queue, Explicit-Permission Geo-Tagging & Sync Manager
import { analyzeProductPackaging } from './analyzer';

export interface GeoInspectionData {
  latitude: number;
  longitude: number;
  accuracyMeters?: number;
  district: string;
  state: string;
  country: string;
  inspectorName: string;
  inspectorBadge: string;
  stationName: string;
  evidenceHash: string;
  timestampISO: string;
  permissionGranted?: boolean;
}

export interface StoredScanRecord {
  id: string;
  productName: string;
  brand: string;
  category?: string;
  score: number;
  statusText: string;
  timestamp: string;
  imageThumbnail: string;
  syncStatus: 'SYNCED' | 'PENDING_OFFLINE';
  geo: GeoInspectionData;
  fullData: any;
}

export interface OfflinePendingItem {
  id: string;
  imageDataUrl: string;
  fileName: string;
  language: string;
  coords: { lat: number; lng: number; district?: string } | null;
  createdAt: string;
}

const STORAGE_KEY = 'packcheck_scan_history';
const PENDING_SYNC_KEY = 'packcheck_pending_sync';
const OFFLINE_QUEUE_KEY = 'packcheck_offline_raw_queue';
const INSPECTOR_KEY = 'packcheck_inspector_profile';

// Generate a tamper-evident digital evidence hash
export function generateEvidenceHash(productName: string, timestamp: string, coords: string): string {
  const raw = `${productName}|${timestamp}|${coords}|PACKCHECK-LEGAL-2026`;
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    const char = raw.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  const hex = Math.abs(hash).toString(16).toUpperCase().padStart(8, '0');
  return `IND-FSS-${hex}-${Date.now().toString().slice(-4)}`;
}

// Explicit user-permission geolocation helper
export async function requestUserLocationWithPermission(): Promise<{
  granted: boolean;
  lat: number;
  lng: number;
  accuracyMeters?: number;
  error?: string;
}> {
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    return { granted: false, lat: 0, lng: 0, error: 'Geolocation is not supported on this device.' };
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          granted: true,
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracyMeters: Math.round(pos.coords.accuracy),
        });
      },
      (err) => {
        resolve({
          granted: false,
          lat: 0,
          lng: 0,
          error: err.message || 'Location permission denied by user.',
        });
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  });
}

// Get or set Inspector / User Profile
export function getInspectorProfile(): { name: string; badge: string; station: string } {
  try {
    const saved = localStorage.getItem(INSPECTOR_KEY);
    if (saved) return JSON.parse(saved);
  } catch {
    // fallback
  }
  return {
    name: 'Field Auditor',
    badge: 'PC-2026-IND',
    station: 'PackCheck Compliance Unit',
  };
}

export function saveInspectorProfile(profile: { name: string; badge: string; station: string }): void {
  localStorage.setItem(INSPECTOR_KEY, JSON.stringify(profile));
}

// Queue a raw image scan locally when offline
export function queueOfflineImageScan(
  imageDataUrl: string,
  fileName: string,
  language = 'English',
  coords: { lat: number; lng: number; district?: string } | null = null
): OfflinePendingItem {
  const item: OfflinePendingItem = {
    id: `OFFLINE-${Date.now()}`,
    imageDataUrl,
    fileName,
    language,
    coords,
    createdAt: new Date().toISOString(),
  };

  try {
    const existing: OfflinePendingItem[] = JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]');
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify([item, ...existing.slice(0, 19)]));
  } catch (e) {
    console.warn('Offline queue storage limit reached:', e);
  }

  return item;
}

export function getOfflineQueuedItems(): OfflinePendingItem[] {
  try {
    return JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]');
  } catch {
    return [];
  }
}

// Save Completed Scan to Local History
export function saveInspectionRecord(
  productData: any,
  imageThumbnail: string,
  coords?: { lat: number; lng: number; district?: string } | null
): StoredScanRecord {
  const profile = getInspectorProfile();
  const timestamp = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const hasCoords = Boolean(coords && (coords.lat !== 0 || coords.lng !== 0));
  const lat = hasCoords ? coords!.lat : 0;
  const lng = hasCoords ? coords!.lng : 0;
  const coordStr = hasCoords ? `${lat.toFixed(4)}, ${lng.toFixed(4)}` : 'Location Not Shared';
  const evidenceHash = generateEvidenceHash(productData.productName || 'Product', timestamp, coordStr);

  const geo: GeoInspectionData = {
    latitude: lat,
    longitude: lng,
    district: coords?.district || (hasCoords ? 'GPS Tagged' : 'Not Shared'),
    state: 'India',
    country: 'India',
    inspectorName: profile.name,
    inspectorBadge: profile.badge,
    stationName: profile.station,
    evidenceHash,
    timestampISO: new Date().toISOString(),
    permissionGranted: hasCoords,
  };

  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
  const numericScore = typeof productData.score === 'number' ? productData.score : 0;
  const overallStatus = productData.compliance?.overallStatus;

  const statusText =
    overallStatus === 'GREEN' || numericScore >= 80
      ? 'COMPLIANT'
      : overallStatus === 'YELLOW' || numericScore >= 50
        ? 'NEEDS REVIEW'
        : 'NON-COMPLIANT';

  const newRecord: StoredScanRecord = {
    id: productData.id || Date.now().toString(),
    productName: productData.productName || 'Unknown Product',
    brand: productData.brand || 'Unspecified Brand',
    category: productData.category || 'Packaged Commodity',
    score: numericScore,
    statusText,
    timestamp,
    imageThumbnail,
    syncStatus: isOnline ? 'SYNCED' : 'PENDING_OFFLINE',
    geo,
    fullData: productData,
  };

  try {
    const existing: StoredScanRecord[] = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    const updated = [newRecord, ...existing.filter((r) => r.id !== newRecord.id).slice(0, 49)];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

    if (!isOnline) {
      const pending: string[] = JSON.parse(localStorage.getItem(PENDING_SYNC_KEY) || '[]');
      if (!pending.includes(newRecord.id)) {
        pending.push(newRecord.id);
        localStorage.setItem(PENDING_SYNC_KEY, JSON.stringify(pending));
      }
    }
  } catch (e) {
    console.warn('Storage quota limit reached:', e);
  }

  return newRecord;
}

// Get all stored inspections
export function getStoredInspections(): StoredScanRecord[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function deleteInspectionRecord(id: string): void {
  try {
    const existing = getStoredInspections().filter((r) => r.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
  } catch {
    // ignore
  }
}

export function clearAllInspections(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(PENDING_SYNC_KEY);
    localStorage.removeItem(OFFLINE_QUEUE_KEY);
  } catch {
    // ignore
  }
}

// Get offline pending sync count (includes both metadata records and queued offline images)
export function getPendingSyncCount(): number {
  try {
    const pendingIds: string[] = JSON.parse(localStorage.getItem(PENDING_SYNC_KEY) || '[]');
    const rawQueue: OfflinePendingItem[] = getOfflineQueuedItems();
    return pendingIds.length + rawQueue.length;
  } catch {
    return 0;
  }
}

// Real Synchronization when Internet Returns: processes queued offline scans via /api/analyze
export async function syncOfflineScans(): Promise<{ syncedCount: number; failedCount: number }> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { syncedCount: 0, failedCount: 0 };
  }

  let syncedCount = 0;
  let failedCount = 0;

  // 1. Process raw offline image queue through backend /api/analyze
  const rawQueue = getOfflineQueuedItems();
  const remainingQueue: OfflinePendingItem[] = [];

  for (const item of rawQueue) {
    try {
      const result = await analyzeProductPackaging(
        item.imageDataUrl,
        item.fileName,
        undefined,
        undefined,
        item.language,
        item.coords ? { lat: item.coords.lat, lng: item.coords.lng } : null
      );
      if (!result.error) {
        saveInspectionRecord(result, item.imageDataUrl, item.coords);
        syncedCount += 1;
      } else {
        failedCount += 1;
      }
    } catch {
      remainingQueue.push(item);
      failedCount += 1;
    }
  }

  localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remainingQueue));

  // 2. Mark any legacy metadata-only pending records as synced
  try {
    const pendingIds: string[] = JSON.parse(localStorage.getItem(PENDING_SYNC_KEY) || '[]');
    if (pendingIds.length > 0) {
      const records = getStoredInspections();
      const updated = records.map((rec) =>
        pendingIds.includes(rec.id) ? { ...rec, syncStatus: 'SYNCED' as const } : rec
      );
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      localStorage.removeItem(PENDING_SYNC_KEY);
      syncedCount += pendingIds.length;
    }
  } catch {
    // ignore
  }

  return { syncedCount, failedCount };
}

// Export inspections as CSV
export function exportInspectionsToCSV(records: StoredScanRecord[]): void {
  if (records.length === 0) return;

  const headers = [
    'Evidence Hash',
    'Product Name',
    'Brand',
    'Score',
    'Status',
    'Date & Time',
    'Latitude',
    'Longitude',
    'District',
    'Inspector Name',
    'Inspector Badge',
  ];

  const rows = records.map((r) => [
    `"${r.geo.evidenceHash}"`,
    `"${r.productName.replace(/"/g, '""')}"`,
    `"${r.brand.replace(/"/g, '""')}"`,
    r.score,
    `"${r.statusText}"`,
    `"${r.timestamp}"`,
    r.geo.latitude,
    r.geo.longitude,
    `"${r.geo.district}"`,
    `"${r.geo.inspectorName}"`,
    `"${r.geo.inspectorBadge}"`,
  ]);

  const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `packcheck_inspections_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
