import React, { useState, useRef, useEffect } from 'react';
import {
  Camera,
  Upload,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  XCircle,
  MapPin,
  Shield,
  RotateCw,
  Wifi,
  WifiOff,
  ShoppingBag,
  Store,
  Factory,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  Trash2,
  MinusCircle,
} from 'lucide-react';
import {
  analyzeProductPackaging,
  validatePackagingImage,
  type AnalysisResponse,
} from '../services/analyzer';
import {
  saveInspectionRecord,
  getStoredInspections,
  getPendingSyncCount,
  syncOfflineScans,
  exportInspectionsToCSV,
  getInspectorProfile,
  queueOfflineImageScan,
  requestUserLocationWithPermission,
  clearAllInspections,
  type StoredScanRecord,
} from '../services/storage';
import AIChatAssistant from '../components/AIChatAssistant';

export type UserRole = 'consumer' | 'retailer' | 'inspector' | 'manufacturer';
export type Language = 'English' | 'Hindi' | 'Hinglish';

const STATUS_BADGE_MAP: Record<string, { bg: string; border: string; text: string; label: string }> = {
  GREEN: { bg: 'rgba(22, 163, 74, 0.10)', border: '#16A34A', text: '#16A34A', label: 'VERIFIED' },
  YELLOW: { bg: 'rgba(245, 158, 11, 0.12)', border: '#F59E0B', text: '#D97706', label: 'NEEDS REVIEW' },
  RED: { bg: 'rgba(220, 38, 38, 0.10)', border: '#DC2626', text: '#DC2626', label: 'NON-COMPLIANT' },
  GREY: { bg: 'rgba(100, 116, 139, 0.10)', border: '#94A3B8', text: '#64748B', label: 'EXEMPT / N/A' },
};

export default function Scanner() {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingStep, setLoadingStep] = useState<string>('Validating packaging image...');
  const [loadingProgress, setLoadingProgress] = useState<number>(0);
  const [result, setResult] = useState<AnalysisResponse | null>(null);
  const [rejectionError, setRejectionError] = useState<string | null>(null);
  const [offlineQueuedNotice, setOfflineQueuedNotice] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'compliance' | 'details' | 'ingredients' | 'nutrition' | 'harmful'>('compliance');
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [scanHistory, setScanHistory] = useState<StoredScanRecord[]>([]);
  const [showOcrPreview, setShowOcrPreview] = useState<boolean>(false);

  // User Preferences & Explicit Geo-Tagging
  const [role, setRole] = useState<UserRole>('consumer');
  const [language, setLanguage] = useState<Language>(() => {
    return (localStorage.getItem('packcheck_language') as Language) || 'English';
  });
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [pendingSyncs, setPendingSyncs] = useState<number>(0);
  const [syncing, setSyncing] = useState<boolean>(false);

  // Explicit user-permission Geo-tag state (Off by default until user opts in)
  const [geoEnabled, setGeoEnabled] = useState<boolean>(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number; district: string } | null>(null);
  const [geoStatusMsg, setGeoStatusMsg] = useState<string>('Location off (tap to enable with permission)');
  const [inspector] = useState(getInspectorProfile());

  // Grievance Modal
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);
  const [reportReason, setReportReason] = useState<string>('Missing Mandatory FSSAI / Legal Metrology Declaration');
  const [userComment, setUserComment] = useState<string>('');
  const [reportSuccess, setReportSuccess] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    setScanHistory(getStoredInspections());
    setPendingSyncs(getPendingSyncCount());

    const handleOnline = async () => {
      setIsOnline(true);
      const { syncedCount } = await syncOfflineScans();
      if (syncedCount > 0) {
        setPendingSyncs(getPendingSyncCount());
        setScanHistory(getStoredInspections());
      }
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const demo = localStorage.getItem('packcheck_demo_sample');
    if (demo) {
      try {
        const parsed = JSON.parse(demo);
        setResult({
          ...parsed,
          isPackagedProduct: true,
          isFoodPackaging: true,
          detectedConfidence: parsed.score || 90,
          engineUsed: 'BACKEND_COMPLIANCE_ENGINE',
          analysisTimestamp: new Date().toISOString(),
        });
        localStorage.removeItem('packcheck_demo_sample');
      } catch {
        // ignore invalid demo cache
      }
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleToggleGeoTag = async () => {
    if (geoEnabled) {
      setGeoEnabled(false);
      setCoords(null);
      setGeoStatusMsg('Location tagging disabled');
      return;
    }

    setGeoStatusMsg('Requesting GPS permission...');
    const res = await requestUserLocationWithPermission();
    if (res.granted) {
      setGeoEnabled(true);
      setCoords({
        lat: res.lat,
        lng: res.lng,
        district: `GPS Verified (±${res.accuracyMeters || 25}m)`,
      });
      setGeoStatusMsg(`Tagged: ${res.lat.toFixed(4)}°N, ${res.lng.toFixed(4)}°E`);
    } else {
      setGeoEnabled(false);
      setCoords(null);
      setGeoStatusMsg(res.error || 'Location permission denied');
    }
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    const { syncedCount, failedCount } = await syncOfflineScans();
    setPendingSyncs(getPendingSyncCount());
    setScanHistory(getStoredInspections());
    setSyncing(false);
    alert(
      failedCount > 0
        ? `Synced ${syncedCount} scan(s). ${failedCount} scan(s) could not be verified (invalid/blurry image).`
        : `Sync Complete: ${syncedCount} offline scan(s) analyzed and saved.`
    );
  };

  const startCamera = async () => {
    setIsCameraActive(true);
    setImagePreview(null);
    setResult(null);
    setRejectionError(null);
    setOfflineQueuedNotice(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1600 } },
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch {
      setRejectionError('Camera access denied or unavailable on this device.');
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  useEffect(() => () => stopCamera(), []);

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 1280;
    canvas.height = videoRef.current.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const dataUri = canvas.toDataURL('image/jpeg', 0.86);
      setImagePreview(dataUri);
      setUploadedFileName(`camera_scan_${Date.now()}.jpg`);
      setResult(null);
      setRejectionError(null);
      stopCamera();
    }
  };

  // Rotate preview image 90 degrees clockwise
  const rotateImage90 = () => {
    if (!imagePreview) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.height;
      canvas.height = img.width;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((90 * Math.PI) / 180);
      ctx.drawImage(img, -img.width / 2, -img.height / 2);
      setImagePreview(canvas.toDataURL('image/jpeg', 0.86));
      setResult(null);
      setRejectionError(null);
    };
    img.src = imagePreview;
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    stopCamera();
    setResult(null);
    setRejectionError(null);
    setOfflineQueuedNotice(null);

    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setRejectionError('Unsupported file format. Please upload a JPG, PNG, or WEBP packaging image.');
      return;
    }

    if (file.size === 0) {
      setRejectionError('The selected file is empty (0 bytes). Please choose a valid image.');
      return;
    }

    if (file.size > 12 * 1024 * 1024) {
      setRejectionError('File is too large (over 12 MB). Please select an image under 12 MB.');
      return;
    }

    setUploadedFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_DIM = 1600;
        let width = img.width;
        let height = img.height;
        if (width > MAX_DIM || height > MAX_DIM) {
          if (width > height) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          } else {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.86);
        setImagePreview(compressed);
      };
      img.onerror = () => setRejectionError('Corrupted or unreadable image file.');
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleClear = () => {
    stopCamera();
    setImagePreview(null);
    setUploadedFileName('');
    setResult(null);
    setRejectionError(null);
    setOfflineQueuedNotice(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Execute Pre-flight Validation + AI Extraction + Regulatory Compliance Analysis
  const triggerAnalysis = async () => {
    if (!imagePreview) {
      setRejectionError('Please upload or capture a packaged product photo first.');
      return;
    }

    setResult(null);
    setRejectionError(null);
    setOfflineQueuedNotice(null);

    // Offline-First Workflow: queue locally when internet is unavailable
    if (!isOnline) {
      queueOfflineImageScan(imagePreview, uploadedFileName || 'offline_scan.jpg', language, coords);
      setPendingSyncs(getPendingSyncCount());
      setOfflineQueuedNotice(
        'Saved to Offline Sync Queue. Your scan will automatically analyze and sync when internet returns.'
      );
      return;
    }

    setLoading(true);
    setLoadingProgress(15);
    setLoadingStep('Validating image clarity & packaged product...');

    try {
      // Step 1: Pre-flight Image Gatekeeper
      const validation = await validatePackagingImage(imagePreview, uploadedFileName, language);
      if (!validation.valid) {
        setRejectionError(
          validation.error || 'Invalid or blurry image. Please upload a clear photo of a packaged product.'
        );
        setLoading(false);
        return;
      }

      setLoadingProgress(40);
      setLoadingStep('Extracting packaging declarations & running FSSAI/LM rules...');

      // Step 2: Full Extraction & Deterministic Compliance Verification
      const report = await analyzeProductPackaging(
        imagePreview,
        uploadedFileName,
        undefined,
        (step, pct) => {
          setLoadingStep(step);
          setLoadingProgress(pct);
        },
        language,
        coords ? { lat: coords.lat, lng: coords.lng } : null
      );

      if (report.error || report.isPackagedProduct === false) {
        setRejectionError(
          report.error || 'Unable to verify packaged product declarations. Please capture a clearer label photo.'
        );
        return;
      }

      setResult(report);
      saveInspectionRecord(report, imagePreview, coords);
      setScanHistory(getStoredInspections());
      setPendingSyncs(getPendingSyncCount());
    } catch (err: any) {
      setRejectionError(err?.message || 'Network or server error during analysis. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const submitFSSAIReport = (e: React.FormEvent) => {
    e.preventDefault();
    setReportSuccess(true);
    setTimeout(() => {
      setReportSuccess(false);
      setIsReportModalOpen(false);
      setUserComment('');
      alert('Grievance summary prepared for FSSAI INGRAM / National Consumer Helpline.');
    }, 900);
  };

  const fssaiChecks = result?.compliance?.fssaiChecks || [];
  const lmChecks = result?.compliance?.legalMetrologyChecks || [];
  const allRuleChecks = [...fssaiChecks, ...lmChecks];

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg)', color: 'var(--text)', padding: '20px 16px 64px' }}>
      {/* Top Header Bar */}
      <div
        style={{
          maxWidth: '1320px',
          margin: '0 auto 16px auto',
          borderBottom: '1px solid var(--line)',
          paddingBottom: '14px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '22px', fontWeight: 800, margin: 0, color: 'var(--navy)' }}>
              Smart Packaging <span style={{ color: '#16A34A' }}>Scanner</span>
            </h1>
            <span
              style={{
                fontSize: '11px',
                backgroundColor: 'rgba(22, 163, 74, 0.12)',
                color: '#16A34A',
                padding: '3px 9px',
                borderRadius: '999px',
                fontWeight: 700,
              }}
            >
              FSSAI 2020 + Legal Metrology 2011
            </span>
          </div>
          <p style={{ margin: '4px 0 0 0', fontSize: '12.5px', color: 'var(--muted)' }}>
            Upload or capture any packaged product label (Food, Beverages, Cosmetics, Household Commodities)
          </p>
        </div>

        {/* Status Indicators & Language Bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: isOnline ? 'rgba(22, 163, 74, 0.10)' : 'rgba(245, 158, 11, 0.15)',
              border: `1px solid ${isOnline ? '#16A34A' : '#F59E0B'}`,
              padding: '5px 10px',
              borderRadius: '999px',
              fontSize: '11.5px',
              fontWeight: 700,
              color: isOnline ? '#16A34A' : '#D97706',
            }}
          >
            {isOnline ? <Wifi size={13} /> : <WifiOff size={13} />}
            <span>{isOnline ? 'Online Ready' : 'Offline Queue Mode'}</span>
          </div>

          {pendingSyncs > 0 && (
            <button
              onClick={handleSyncNow}
              disabled={syncing || !isOnline}
              style={{
                backgroundColor: '#F59E0B',
                color: '#101820',
                border: 'none',
                padding: '5px 11px',
                borderRadius: '999px',
                fontSize: '11.5px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <RefreshCw size={12} className={syncing ? 'spin' : ''} />
              {syncing ? 'Syncing...' : `Sync ${pendingSyncs} Queued`}
            </button>
          )}

          {/* Language Selector */}
          <div
            style={{
              display: 'flex',
              backgroundColor: 'var(--surface)',
              borderRadius: '8px',
              padding: '2px',
              border: '1px solid var(--line)',
            }}
          >
            {(['English', 'Hindi', 'Hinglish'] as Language[]).map((lang) => (
              <button
                key={lang}
                onClick={() => setLanguage(lang)}
                style={{
                  background: language === lang ? '#16A34A' : 'transparent',
                  color: language === lang ? '#FFFFFF' : 'var(--muted)',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '4px 9px',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {lang === 'Hindi' ? 'हिंदी' : lang}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Role Perspectives Toolbar */}
      <div
        style={{
          maxWidth: '1320px',
          margin: '0 auto 16px auto',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          overflowX: 'auto',
          paddingBottom: '4px',
        }}
      >
        <span style={{ fontSize: '11px', color: 'var(--muted)', fontWeight: 700, textTransform: 'uppercase' }}>
          VIEW MODE:
        </span>
        {[
          { id: 'consumer', label: 'Consumer Safety', icon: ShoppingBag },
          { id: 'retailer', label: 'Retailer (MRP & Expiry)', icon: Store },
          { id: 'inspector', label: 'Compliance Inspector', icon: Shield },
          { id: 'manufacturer', label: 'Brand Pre-Market QC', icon: Factory },
        ].map((item) => {
          const Icon = item.icon;
          const active = role === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setRole(item.id as UserRole)}
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                border: `1px solid ${active ? '#16A34A' : 'var(--line)'}`,
                backgroundColor: active ? 'rgba(22, 163, 74, 0.10)' : 'var(--surface)',
                color: active ? '#16A34A' : 'var(--muted)',
                fontSize: '12px',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <Icon size={13} /> {item.label}
            </button>
          );
        })}
      </div>

      {/* Main Responsive Two-Column Workspace */}
      <div
        className="scanner-workspace"
        style={{
          maxWidth: '1320px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'minmax(320px, 430px) 1fr',
          gap: '20px',
          alignItems: 'start',
        }}
      >
        {/* Left Column: Upload, Live Camera, Rotate & Geo-Tag */}
        <div
          className="scanner-panel"
          style={{
            backgroundColor: 'var(--surface)',
            border: '1px solid var(--line)',
            borderRadius: '16px',
            padding: '18px',
            boxShadow: 'var(--shadow)',
          }}
        >
          <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
            <button
              onClick={() => fileInputRef.current?.click()}
              style={{
                flex: 1,
                padding: '10px',
                backgroundColor: 'var(--surface2)',
                color: 'var(--navy)',
                border: '1px solid var(--line)',
                borderRadius: '10px',
                fontWeight: 700,
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <Upload size={16} color="#16A34A" /> Browse Image
            </button>
            <button
              onClick={isCameraActive ? stopCamera : startCamera}
              style={{
                flex: 1,
                padding: '10px',
                backgroundColor: isCameraActive ? '#DC2626' : '#101820',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '10px',
                fontWeight: 700,
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <Camera size={16} /> {isCameraActive ? 'Stop Camera' : 'Live Camera'}
            </button>
          </div>

          <input
            type="file"
            ref={fileInputRef}
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileUpload}
            style={{ display: 'none' }}
          />

          {/* Camera Viewfinder */}
          {isCameraActive && (
            <div
              style={{
                position: 'relative',
                width: '100%',
                height: '280px',
                backgroundColor: '#101820',
                borderRadius: '12px',
                overflow: 'hidden',
                marginBottom: '14px',
              }}
            >
              <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              <div
                style={{
                  position: 'absolute',
                  inset: '16px',
                  border: '2px dashed rgba(22, 163, 74, 0.8)',
                  borderRadius: '10px',
                  pointerEvents: 'none',
                }}
              />
              <button
                onClick={capturePhoto}
                style={{
                  position: 'absolute',
                  bottom: '12px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  padding: '9px 24px',
                  backgroundColor: '#16A34A',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  border: 'none',
                  borderRadius: '999px',
                  boxShadow: '0 4px 12px rgba(22, 163, 74, 0.4)',
                }}
              >
                Capture Label
              </button>
            </div>
          )}

          {/* Drag-and-Drop Zone */}
          {!isCameraActive && !imagePreview && (
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const droppedFile = e.dataTransfer.files?.[0];
                if (droppedFile && fileInputRef.current) {
                  const dt = new DataTransfer();
                  dt.items.add(droppedFile);
                  fileInputRef.current.files = dt.files;
                  handleFileUpload({ target: fileInputRef.current } as any);
                }
              }}
              style={{
                border: '2px dashed #16A34A',
                borderRadius: '14px',
                padding: '38px 16px',
                textAlign: 'center',
                cursor: 'pointer',
                backgroundColor: 'rgba(22, 163, 74, 0.03)',
                marginBottom: '14px',
              }}
            >
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  backgroundColor: 'rgba(22, 163, 74, 0.12)',
                  color: '#16A34A',
                  display: 'grid',
                  placeItems: 'center',
                  margin: '0 auto 10px auto',
                }}
              >
                <Upload size={22} />
              </div>
              <p style={{ margin: 0, fontWeight: 700, fontSize: '14.5px', color: 'var(--navy)' }}>
                Drag & drop or click to upload packaging photo
              </p>
              <p style={{ margin: '5px 0 0 0', fontSize: '12px', color: 'var(--muted)' }}>
                Supports JPG, PNG, WEBP (up to 12 MB). Works on food, cosmetics & household packs.
              </p>
            </div>
          )}

          {/* Image Preview + Rotate / Retake / Remove Controls */}
          {imagePreview && !isCameraActive && (
            <div style={{ marginBottom: '14px' }}>
              <div
                style={{
                  position: 'relative',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  backgroundColor: 'var(--surface2)',
                  border: '1px solid var(--line)',
                }}
              >
                <img
                  src={imagePreview}
                  alt="Uploaded Packaging Preview"
                  style={{ width: '100%', maxHeight: '260px', objectFit: 'contain', display: 'block' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '6px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={rotateImage90}
                  style={{
                    flex: 1,
                    padding: '7px',
                    backgroundColor: 'var(--surface2)',
                    color: 'var(--text)',
                    border: '1px solid var(--line)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '4px',
                  }}
                >
                  <RotateCw size={13} /> Rotate 90°
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    flex: 1,
                    padding: '7px',
                    backgroundColor: 'var(--surface2)',
                    color: 'var(--text)',
                    border: '1px solid var(--line)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: 600,
                  }}
                >
                  Retake
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  style={{
                    padding: '7px 10px',
                    backgroundColor: 'rgba(220, 38, 38, 0.08)',
                    color: '#DC2626',
                    border: '1px solid rgba(220, 38, 38, 0.25)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <Trash2 size={13} /> Remove
                </button>
              </div>

              <button
                onClick={triggerAnalysis}
                disabled={loading}
                style={{
                  width: '100%',
                  marginTop: '12px',
                  padding: '13px',
                  backgroundColor: loading ? '#64748B' : '#16A34A',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  border: 'none',
                  borderRadius: '10px',
                  fontSize: '14px',
                  boxShadow: '0 4px 14px rgba(22, 163, 74, 0.25)',
                }}
              >
                {loading ? 'Analyzing Packaging...' : 'Analyze Product'}
              </button>
            </div>
          )}

          {/* Optional Opt-In Geo-Tag Box */}
          <div
            style={{
              marginTop: '14px',
              padding: '12px',
              backgroundColor: 'var(--surface2)',
              border: '1px solid var(--line)',
              borderRadius: '10px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--navy)', fontWeight: 700 }}>
                <MapPin size={14} color="#16A34A" /> Optional Geo-Tagging
              </div>
              <button
                type="button"
                onClick={handleToggleGeoTag}
                style={{
                  padding: '4px 10px',
                  borderRadius: '999px',
                  border: '1px solid var(--line)',
                  backgroundColor: geoEnabled ? '#16A34A' : 'var(--surface)',
                  color: geoEnabled ? '#FFFFFF' : 'var(--text)',
                  fontSize: '11px',
                  fontWeight: 700,
                }}
              >
                {geoEnabled ? 'Enabled' : 'Enable GPS'}
              </button>
            </div>
            <div style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '4px' }}>{geoStatusMsg}</div>
          </div>
        </div>

        {/* Right Column: Validation Feedback, Extraction & Rule Verification */}
        <div
          className="scanner-panel"
          style={{
            backgroundColor: 'var(--surface)',
            border: '1px solid var(--line)',
            borderRadius: '16px',
            padding: '22px',
            boxShadow: 'var(--shadow)',
          }}
        >
          {/* Progress State */}
          {loading && (
            <div style={{ textAlign: 'center', padding: '64px 20px' }}>
              <RefreshCw size={36} color="#16A34A" className="spin" style={{ marginBottom: '12px' }} />
              <h3 style={{ fontSize: '17px', fontWeight: 800, color: 'var(--navy)', margin: '0 0 10px 0' }}>
                {loadingStep}
              </h3>
              <div
                style={{
                  height: '8px',
                  maxWidth: '320px',
                  margin: '0 auto 14px auto',
                  backgroundColor: 'var(--surface2)',
                  borderRadius: '999px',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${loadingProgress}%`,
                    backgroundColor: '#16A34A',
                    transition: 'width 0.3s ease',
                  }}
                />
              </div>
              <p style={{ fontSize: '12.5px', color: 'var(--muted)', margin: 0 }}>
                Running optical extraction separately from FSSAI & Legal Metrology rule checks...
              </p>
            </div>
          )}

          {/* Offline Queue Notice */}
          {!loading && offlineQueuedNotice && (
            <div
              style={{
                padding: '20px',
                borderRadius: '12px',
                backgroundColor: 'rgba(245, 158, 11, 0.12)',
                border: '1px solid #F59E0B',
                color: '#B45309',
                fontSize: '13.5px',
                fontWeight: 600,
              }}
            >
              {offlineQueuedNotice}
            </div>
          )}

          {/* Image Validation / Non-Product Rejection Message */}
          {!loading && rejectionError && (
            <div
              style={{
                textAlign: 'center',
                padding: '44px 20px',
                backgroundColor: 'rgba(220, 38, 38, 0.06)',
                border: '1.5px dashed #DC2626',
                borderRadius: '14px',
              }}
            >
              <XCircle size={40} color="#DC2626" style={{ marginBottom: '10px' }} />
              <h2 style={{ fontSize: '19px', fontWeight: 800, color: '#DC2626', margin: '0 0 8px 0' }}>
                Image Validation Failed
              </h2>
              <p style={{ fontSize: '14px', color: 'var(--text)', maxWidth: '460px', margin: '0 auto 16px auto' }}>
                {rejectionError}
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                style={{
                  padding: '9px 18px',
                  backgroundColor: '#101820',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '12.5px',
                  fontWeight: 700,
                }}
              >
                Upload a Clearer Packaging Image
              </button>
            </div>
          )}

          {/* Verified Analysis & Deterministic Compliance Report */}
          {!loading && result && (
            <div>
              {/* Header & Deterministic Compliance Score */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '14px',
                  padding: '16px',
                  backgroundColor: 'var(--surface2)',
                  borderRadius: '12px',
                  border: '1px solid var(--line)',
                  marginBottom: '16px',
                }}
              >
                <div>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      color: '#16A34A',
                      textTransform: 'uppercase',
                      letterSpacing: '0.6px',
                    }}
                  >
                    {result.category} • {result.isFoodPackaging ? 'FSSAI + Legal Metrology' : 'Legal Metrology'}
                  </span>
                  <h2 style={{ fontSize: '21px', fontWeight: 800, color: 'var(--navy)', margin: '4px 0' }}>
                    {result.productName}
                  </h2>
                  <div style={{ fontSize: '12.5px', color: 'var(--muted)' }}>
                    Brand: <strong>{result.brand}</strong> • Extraction Confidence: <strong>{result.detectedConfidence}%</strong>
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div
                    style={{
                      fontSize: '32px',
                      fontWeight: 800,
                      color: result.score >= 80 ? '#16A34A' : result.score >= 50 ? '#F59E0B' : '#DC2626',
                      lineHeight: 1,
                    }}
                  >
                    {result.score}
                    <span style={{ fontSize: '14px', color: 'var(--muted)' }}>/100</span>
                  </div>
                  <div
                    style={{
                      marginTop: '6px',
                      display: 'inline-block',
                      padding: '3px 10px',
                      borderRadius: '999px',
                      fontSize: '11px',
                      fontWeight: 700,
                      backgroundColor: result.verdict?.bgColor,
                      color: result.verdict?.color,
                    }}
                  >
                    {result.verdict?.title}
                  </div>
                </div>
              </div>

              {/* Status Legend */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '14px', fontSize: '11px' }}>
                <span style={{ padding: '3px 8px', borderRadius: '6px', backgroundColor: 'rgba(22,163,74,0.1)', color: '#16A34A', fontWeight: 700 }}>
                  GREEN: Present & Verified
                </span>
                <span style={{ padding: '3px 8px', borderRadius: '6px', backgroundColor: 'rgba(245,158,11,0.12)', color: '#D97706', fontWeight: 700 }}>
                  YELLOW: Unclear / Review
                </span>
                <span style={{ padding: '3px 8px', borderRadius: '6px', backgroundColor: 'rgba(220,38,38,0.1)', color: '#DC2626', fontWeight: 700 }}>
                  RED: Missing / Non-Compliant
                </span>
                <span style={{ padding: '3px 8px', borderRadius: '6px', backgroundColor: 'rgba(100,116,139,0.12)', color: '#64748B', fontWeight: 700 }}>
                  GREY: Exempt / N/A
                </span>
              </div>

              {/* Navigation Tabs */}
              <div
                style={{
                  display: 'flex',
                  gap: '6px',
                  marginBottom: '16px',
                  backgroundColor: 'var(--surface2)',
                  padding: '4px',
                  borderRadius: '10px',
                  overflowX: 'auto',
                }}
              >
                {[
                  { id: 'compliance', label: `Compliance Checks (${allRuleChecks.length})` },
                  { id: 'details', label: 'Extracted Declarations' },
                  { id: 'ingredients', label: 'Ingredients' },
                  { id: 'nutrition', label: 'Nutrition' },
                  { id: 'harmful', label: 'Health Flags' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    style={{
                      flex: 1,
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: 'none',
                      fontWeight: 700,
                      fontSize: '12px',
                      whiteSpace: 'nowrap',
                      backgroundColor: activeTab === tab.id ? '#16A34A' : 'transparent',
                      color: activeTab === tab.id ? '#FFFFFF' : 'var(--muted)',
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* TAB 1: Deterministic Regulatory Rule Checks */}
              {activeTab === 'compliance' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {allRuleChecks.map((rule) => {
                    const st = STATUS_BADGE_MAP[rule.status] || STATUS_BADGE_MAP.GREY;
                    return (
                      <div
                        key={rule.ruleId}
                        style={{
                          padding: '12px 14px',
                          borderRadius: '10px',
                          backgroundColor: st.bg,
                          border: `1px solid ${st.border}`,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                          <strong style={{ fontSize: '13.5px', color: 'var(--navy)' }}>{rule.name}</strong>
                          <span
                            style={{
                              fontSize: '10.5px',
                              fontWeight: 800,
                              padding: '2px 8px',
                              borderRadius: '999px',
                              backgroundColor: st.border,
                              color: '#FFFFFF',
                            }}
                          >
                            {st.label}
                          </span>
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '2px', fontFamily: 'monospace' }}>
                          {rule.regulation}
                        </div>
                        <p style={{ margin: '6px 0 4px 0', fontSize: '12.5px', color: 'var(--text)' }}>{rule.details}</p>
                        <div style={{ fontSize: '11.5px', color: 'var(--muted)' }}>
                          <strong>Evidence:</strong> {rule.evidence}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* TAB 2: Extracted Packaging Fields */}
              {activeTab === 'details' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
                  {[
                    { label: 'Product Name', val: result.productName },
                    { label: 'Brand', val: result.brand },
                    { label: 'Manufacturer / Packer', val: result.manufacturerAddress },
                    { label: 'Net Quantity', val: result.netWeight },
                    { label: 'MRP', val: result.mrp },
                    { label: 'Mfg / Packing Date', val: result.manufacturingDate || result.mfgDate },
                    { label: 'Best Before / Expiry', val: result.expiryDate },
                    { label: 'FSSAI License No.', val: result.fssaiLicense },
                    { label: 'Batch / Lot No.', val: result.batchNumber },
                    { label: 'Consumer Care', val: result.consumerCare },
                    { label: 'Country of Origin', val: result.countryOfOrigin },
                    { label: 'Barcode / QR', val: `${result.barcode || 'Not detected'} / ${result.qrCode || 'Not detected'}` },
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '10px',
                        backgroundColor: 'var(--surface2)',
                        border: '1px solid var(--line)',
                      }}
                    >
                      <div style={{ fontSize: '11px', color: 'var(--muted)', fontWeight: 600 }}>{item.label}</div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--navy)', marginTop: '2px' }}>
                        {item.val || 'Not detected'}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* TAB 3: Ingredients */}
              {activeTab === 'ingredients' && (
                <div>
                  {result.ingredients && result.ingredients.length > 0 ? (
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                      <thead>
                        <tr style={{ backgroundColor: 'var(--surface2)', textAlign: 'left' }}>
                          <th style={{ padding: '9px' }}>Ingredient</th>
                          <th style={{ padding: '9px' }}>QID %</th>
                          <th style={{ padding: '9px' }}>Category</th>
                          <th style={{ padding: '9px' }}>Note</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.ingredients.map((ing, i) => (
                          <tr key={i} style={{ borderBottom: '1px solid var(--line)' }}>
                            <td style={{ padding: '9px', fontWeight: 600 }}>{ing.name}</td>
                            <td style={{ padding: '9px' }}>{ing.percentage || '—'}</td>
                            <td style={{ padding: '9px', color: 'var(--muted)' }}>{ing.type || 'Ingredient'}</td>
                            <td style={{ padding: '9px', fontWeight: 600 }}>{ing.safety}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p style={{ fontSize: '13px', color: 'var(--muted)' }}>
                      No ingredient list detected on the scanned label panel.
                    </p>
                  )}
                </div>
              )}

              {/* TAB 4: Nutrition */}
              {activeTab === 'nutrition' && (
                <div>
                  {result.nutritionTable && result.nutritionTable.length > 0 ? (
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                      <thead>
                        <tr style={{ backgroundColor: 'var(--surface2)', textAlign: 'left' }}>
                          <th style={{ padding: '9px' }}>Nutrient</th>
                          <th style={{ padding: '9px' }}>Per 100g / 100ml</th>
                          <th style={{ padding: '9px' }}>Per Serve</th>
                          <th style={{ padding: '9px' }}>Assessment</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.nutritionTable.map((nut, i) => (
                          <tr key={i} style={{ borderBottom: '1px solid var(--line)' }}>
                            <td style={{ padding: '9px', fontWeight: 600 }}>{nut.parameter}</td>
                            <td style={{ padding: '9px', fontWeight: 700, color: '#16A34A' }}>{nut.value}</td>
                            <td style={{ padding: '9px' }}>{nut.perServe || '—'}</td>
                            <td style={{ padding: '9px' }}>{nut.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p style={{ fontSize: '13px', color: 'var(--muted)' }}>
                      No nutritional information panel detected on the visible surface.
                    </p>
                  )}
                </div>
              )}

              {/* TAB 5: Health Flags */}
              {activeTab === 'harmful' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {result.harmfulItems && result.harmfulItems.length > 0 ? (
                    result.harmfulItems.map((item, idx) => (
                      <div
                        key={idx}
                        style={{
                          backgroundColor: 'rgba(245, 158, 11, 0.08)',
                          border: '1px solid rgba(245, 158, 11, 0.35)',
                          borderRadius: '10px',
                          padding: '10px 14px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong style={{ fontSize: '13px', color: 'var(--navy)' }}>{item.ingredient}</strong>
                          <span
                            style={{
                              backgroundColor: '#F59E0B',
                              color: '#101820',
                              fontSize: '10px',
                              padding: '2px 8px',
                              borderRadius: '999px',
                              fontWeight: 800,
                            }}
                          >
                            {item.level}
                          </span>
                        </div>
                        <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: 'var(--text)' }}>{item.problem}</p>
                      </div>
                    ))
                  ) : (
                    <div
                      style={{
                        padding: '16px',
                        borderRadius: '10px',
                        backgroundColor: 'rgba(22, 163, 74, 0.08)',
                        color: '#16A34A',
                        fontSize: '13px',
                        fontWeight: 600,
                      }}
                    >
                      No high-sugar, high-sodium, or additive flags detected from visible ingredients.
                    </div>
                  )}
                </div>
              )}

              {/* Raw OCR Text Accordion */}
              {result.rawOcrText && (
                <div
                  style={{
                    marginTop: '16px',
                    backgroundColor: 'var(--surface2)',
                    border: '1px solid var(--line)',
                    borderRadius: '10px',
                    overflow: 'hidden',
                  }}
                >
                  <button
                    onClick={() => setShowOcrPreview(!showOcrPreview)}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      backgroundColor: 'transparent',
                      border: 'none',
                      color: 'var(--navy)',
                      fontSize: '12px',
                      fontWeight: 700,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Eye size={14} color="#16A34A" /> Verbatim Extracted Label Text
                    </span>
                    {showOcrPreview ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                  {showOcrPreview && (
                    <pre
                      style={{
                        margin: 0,
                        padding: '12px',
                        fontSize: '11.5px',
                        color: 'var(--text)',
                        backgroundColor: 'var(--surface)',
                        maxHeight: '150px',
                        overflowY: 'auto',
                        whiteSpace: 'pre-wrap',
                        fontFamily: 'monospace',
                      }}
                    >
                      {result.rawOcrText}
                    </pre>
                  )}
                </div>
              )}

              {/* PDF Export & Grievance Actions */}
              <div style={{ marginTop: '16px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  onClick={() => window.print()}
                  style={{
                    flex: 1,
                    padding: '11px',
                    backgroundColor: '#101820',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '10px',
                    fontWeight: 700,
                    fontSize: '12.5px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                  }}
                >
                  <Download size={15} /> Export Compliance PDF
                </button>

                <button
                  onClick={() => setIsReportModalOpen(true)}
                  style={{
                    padding: '11px 16px',
                    backgroundColor: 'rgba(220, 38, 38, 0.1)',
                    color: '#DC2626',
                    border: '1px solid rgba(220, 38, 38, 0.3)',
                    borderRadius: '10px',
                    fontWeight: 700,
                    fontSize: '12.5px',
                  }}
                >
                  Prepare Grievance Note
                </button>
              </div>

              <AIChatAssistant productData={result} language={language} />
            </div>
          )}

          {/* Empty State */}
          {!loading && !result && !rejectionError && !offlineQueuedNotice && (
            <div style={{ textAlign: 'center', padding: '72px 20px', color: 'var(--muted)' }}>
              <Shield size={42} color="#16A34A" style={{ marginBottom: '12px' }} />
              <h3 style={{ fontSize: '17px', fontWeight: 800, color: 'var(--navy)', margin: '0 0 6px 0' }}>
                Ready for Packaging Verification
              </h3>
              <p style={{ margin: '0 auto', maxWidth: '440px', fontSize: '13px' }}>
                Upload a clear front or back label photo of any packaged product to extract declarations and verify FSSAI & Legal Metrology compliance.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Grievance Modal */}
      {isReportModalOpen && result && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(16, 24, 32, 0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '16px',
          }}
        >
          <div
            style={{
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--line)',
              borderRadius: '16px',
              maxWidth: '500px',
              width: '100%',
              padding: '22px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: '#DC2626' }}>
                Consumer / Compliance Grievance Summary
              </h3>
              <button
                onClick={() => setIsReportModalOpen(false)}
                style={{ background: 'none', border: 'none', color: 'var(--muted)', fontSize: '18px' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={submitFSSAIReport}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px' }}>
                  Issue Category:
                </label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px',
                    backgroundColor: 'var(--surface2)',
                    color: 'var(--text)',
                    border: '1px solid var(--line)',
                    borderRadius: '8px',
                  }}
                >
                  <option value="Missing Mandatory FSSAI / Legal Metrology Declaration">
                    Missing Mandatory FSSAI / Legal Metrology Declaration
                  </option>
                  <option value="Missing or Tampered MRP / Net Quantity">
                    Missing or Tampered MRP / Net Quantity
                  </option>
                  <option value="Missing Best Before / Expiry Date">Missing Best Before / Expiry Date</option>
                  <option value="Misleading Nutritional or Ingredient Claim">
                    Misleading Nutritional or Ingredient Claim
                  </option>
                </select>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px' }}>
                  Additional Notes:
                </label>
                <textarea
                  rows={3}
                  value={userComment}
                  onChange={(e) => setUserComment(e.target.value)}
                  placeholder="Describe the missing or unclear declaration..."
                  style={{
                    width: '100%',
                    padding: '10px',
                    backgroundColor: 'var(--surface2)',
                    color: 'var(--text)',
                    border: '1px solid var(--line)',
                    borderRadius: '8px',
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setIsReportModalOpen(false)}
                  style={{
                    flex: 1,
                    padding: '10px',
                    backgroundColor: 'var(--surface2)',
                    color: 'var(--text)',
                    border: '1px solid var(--line)',
                    borderRadius: '8px',
                    fontWeight: 700,
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reportSuccess}
                  style={{
                    flex: 2,
                    padding: '10px',
                    backgroundColor: '#DC2626',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 700,
                  }}
                >
                  {reportSuccess ? 'Generating...' : 'Generate Grievance Summary'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Recent Scan History */}
      <div style={{ maxWidth: '1320px', margin: '36px auto 0 auto', borderTop: '1px solid var(--line)', paddingTop: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h2 style={{ fontSize: '17px', fontWeight: 800, color: 'var(--navy)', margin: 0 }}>
              Recent Scan History ({scanHistory.length})
            </h2>
            <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: 'var(--muted)' }}>
              Stored locally with tamper-evident hash and offline sync status
            </p>
          </div>

          {scanHistory.length > 0 && (
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => exportInspectionsToCSV(scanHistory)}
                style={{
                  padding: '6px 12px',
                  backgroundColor: 'var(--surface)',
                  color: '#16A34A',
                  border: '1px solid var(--line)',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 700,
                }}
              >
                Export CSV
              </button>
              <button
                onClick={() => {
                  if (confirm('Clear all local scan history?')) {
                    clearAllInspections();
                    setScanHistory([]);
                    setPendingSyncs(0);
                  }
                }}
                style={{
                  padding: '6px 12px',
                  backgroundColor: 'rgba(220, 38, 38, 0.08)',
                  color: '#DC2626',
                  border: '1px solid rgba(220, 38, 38, 0.25)',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 700,
                }}
              >
                Clear History
              </button>
            </div>
          )}
        </div>

        {scanHistory.length === 0 ? (
          <div
            style={{
              backgroundColor: 'var(--surface)',
              border: '1px dashed var(--line)',
              borderRadius: '12px',
              padding: '24px',
              textAlign: 'center',
              color: 'var(--muted)',
              fontSize: '13px',
            }}
          >
            No scans recorded yet. Upload a packaged product image above to begin.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: '12px' }}>
            {scanHistory.map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  setImagePreview(item.imageThumbnail);
                  setResult(item.fullData);
                  setRejectionError(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                style={{
                  backgroundColor: 'var(--surface)',
                  border: '1px solid var(--line)',
                  borderRadius: '12px',
                  padding: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  cursor: 'pointer',
                }}
              >
                <img
                  src={item.imageThumbnail}
                  alt={item.productName}
                  style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '8px', backgroundColor: 'var(--surface2)' }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h4
                    style={{
                      margin: '0 0 2px 0',
                      fontSize: '13px',
                      fontWeight: 700,
                      color: 'var(--navy)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {item.productName}
                  </h4>
                  <div style={{ fontSize: '11px', color: 'var(--muted)' }}>{item.timestamp}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 800,
                        color: item.score >= 80 ? '#16A34A' : item.score >= 50 ? '#D97706' : '#DC2626',
                      }}
                    >
                      {item.score}/100
                    </span>
                    <span
                      style={{
                        fontSize: '10px',
                        backgroundColor: item.syncStatus === 'SYNCED' ? 'rgba(22, 163, 74, 0.1)' : 'rgba(245, 158, 11, 0.15)',
                        color: item.syncStatus === 'SYNCED' ? '#16A34A' : '#D97706',
                        padding: '1px 6px',
                        borderRadius: '4px',
                        fontWeight: 700,
                      }}
                    >
                      {item.syncStatus}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
