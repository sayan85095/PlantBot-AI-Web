import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  UploadCloud, 
  Image as ImageIcon, 
  X, 
  Scan, 
  Bot, 
  CheckCircle2, 
  AlertTriangle, 
  Sparkles, 
  ArrowRight, 
  RefreshCw,
  ShieldCheck,
  BookmarkPlus,
  MessageSquare,
  Download,
  FileText,
  Camera,
  Video,
  PlayCircle,
  ThumbsUp,
  ThumbsDown,
  MapPin,
  BellRing,
  Clock,
  ExternalLink
} from 'lucide-react';
import api from '../services/api';
import { generateDiagnosticPDF } from '../services/pdfService';
import LeafHeatmapOverlay from '../components/LeafHeatmapOverlay';

const DetectionPage = () => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('symptoms');
  const [affectedAreaPct, setAffectedAreaPct] = useState(0);
  const [feedbackState, setFeedbackState] = useState(null); // 'correct' | 'incorrect' | null
  const [feedbackStatus, setFeedbackStatus] = useState('');
  const [reminderStatus, setReminderStatus] = useState('');
  const [settingReminder, setSettingReminder] = useState(false);
  
  // Webcam states
  const [isWebcamActive, setIsWebcamActive] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);

  const navigate = useNavigate();
  const { t } = useTranslation();

  // Preset Sample Leaves for instant 1-click testing
  const sampleLeaves = [
    {
      name: 'Tomato Late Blight',
      crop: 'Tomato Leaf',
      url: 'https://images.unsplash.com/photo-1591857177580-dc82b9ac4e1e?auto=format&fit=crop&w=600&q=80'
    },
    {
      name: 'Potato Early Blight',
      crop: 'Potato Leaf',
      url: 'https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?auto=format&fit=crop&w=600&q=80'
    },
    {
      name: 'Apple Scab',
      crop: 'Apple Leaf',
      url: 'https://images.unsplash.com/photo-1592150621744-aca64f48394a?auto=format&fit=crop&w=600&q=80'
    },
    {
      name: 'Corn Rust',
      crop: 'Corn Leaf',
      url: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=600&q=80'
    },
    {
      name: 'Healthy Leaf Sample',
      crop: 'Green Leaf',
      url: 'https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=600&q=80'
    }
  ];

  const handleFileSelect = (file) => {
    if (!file) return;
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setError(t('detection.unsupportedFile'));
      return;
    }
    setError('');
    stopWebcam();
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setResult(null);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  // Attach MediaStream after <video> mounts when webcam turns active
  useEffect(() => {
    if (isWebcamActive && videoRef.current && streamRef.current) {
      const videoEl = videoRef.current;
      videoEl.srcObject = streamRef.current;
      videoEl.play().catch((playErr) => console.warn('Video autoplay warning:', playErr));
    }
  }, [isWebcamActive]);

  // Stop webcam tracks if user leaves the page
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  // Start Webcam Stream
  const startWebcam = async () => {
    setError('');
    setSelectedFile(null);
    setPreviewUrl('');
    setResult(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Camera API unavailable. Please open on http://localhost:5174 or HTTPS.');
      return;
    }

    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }
        });
      } catch (constraintErr) {
        // Fallback for laptop/desktop webcams that reject facingMode/resolution constraints
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
      }
      streamRef.current = stream;
      setIsWebcamActive(true);
    } catch (err) {
      console.error(err);
      if (err.name === 'NotAllowedError') {
        setError('Camera permission denied. Allow camera access from the browser address bar.');
      } else if (err.name === 'NotFoundError') {
        setError('No camera device found on this computer.');
      } else if (err.name === 'NotReadableError') {
        setError('Camera is busy in another app (Zoom/Teams/Camera). Close it and try again.');
      } else {
        setError(t('detection.webcamError'));
      }
    }
  };

  // Stop Webcam Stream
  const stopWebcam = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsWebcamActive(false);
  };

  // Capture photo from Webcam video stream
  const captureWebcamPhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], `webcam_leaf_${Date.now()}.jpg`, { type: 'image/jpeg' });
        handleFileSelect(file);
      }
    }, 'image/jpeg', 0.95);
  };

  // Handle clicking sample preset leaf image
  const handleSelectSampleLeaf = async (sample) => {
    setError('');
    setLoading(true);
    stopWebcam();
    setResult(null);

    try {
      const response = await fetch(sample.url);
      const blob = await response.blob();
      const file = new File([blob], `${sample.name.replace(/\s+/g, '_')}.jpg`, { type: 'image/jpeg' });
      
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));

      // Auto trigger prediction
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/predict', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setResult(res.data);
    } catch (err) {
      console.error(err);
      setError(t('detection.failedSampleImage'));
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveImage = () => {
    stopWebcam();
    setSelectedFile(null);
    setPreviewUrl('');
    setResult(null);
    setError('');
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return;
    setLoading(true);
    setError('');

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const res = await api.post('/predict', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setResult(res.data);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || t('detection.analysisFailed'));
    } finally {
      setLoading(false);
    }
  };

  const askGemmaAboutDisease = () => {
    if (result) {
      navigate('/chat', {
        state: {
          initialMessage: `I scanned a ${result.plant} leaf and detected ${result.disease} with ${result.confidence}% confidence. What further care instructions can you provide?`
        }
      });
    } else {
      navigate('/chat');
    }
  };

  const handleDownloadPDF = async () => {
    if (!result) return;
    const base = (api.defaults.baseURL || '').replace(/\/$/, '');
    const imageUrl = result.image_path ? `${base}${result.image_path}` : null;
    try {
      await generateDiagnosticPDF(result, {
        imageUrl,
        scanDate: result.created_at,
        scanId: result.id,
      });
    } catch (e) {
      console.error('Failed to generate PDF', e);
    }
  };

  return (
    <div className="min-h-screen py-12 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        {/* Page Header */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider border border-emerald-500/20">
            <Scan className="w-4 h-4" /> {t('detection.liveWebcam')}
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            {t('detection.pageTitle')}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t('detection.pageSubtitle')}
          </p>
        </div>

        {/* SAMPLE LEAVES (1-CLICK DEMO CARDS) */}
        {!result && !previewUrl && !isWebcamActive && (
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-500" /> {t('detection.sampleLeaves')}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {sampleLeaves.map((sample, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSelectSampleLeaf(sample)}
                  className="group p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 hover:border-emerald-500 text-left transition-all hover:scale-[1.02]"
                >
                  <div className="h-24 w-full rounded-xl overflow-hidden mb-2 bg-slate-900">
                    <img 
                      src={sample.url} 
                      alt={sample.name} 
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = 'https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=600&q=80';
                      }}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                    />
                  </div>
                  <p className="font-bold text-xs text-slate-900 dark:text-white truncate">{sample.name}</p>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">{sample.crop}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* UPLOAD / WEBCAM & ANALYSIS SECTION */}
        <div className="max-w-3xl mx-auto">
          {!result ? (
            <div className="space-y-6">
              
              {/* LIVE WEBCAM FEED CONTAINER */}
              {isWebcamActive ? (
                <div className="relative rounded-3xl bg-slate-900 overflow-hidden shadow-2xl p-4 space-y-4">
                  <div className="relative h-80 sm:h-96 w-full rounded-2xl overflow-hidden bg-slate-950 flex items-center justify-center">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                    <canvas ref={canvasRef} className="hidden" />

                    {/* Camera Overlay Frame */}
                    <div className="absolute inset-8 border-2 border-dashed border-emerald-400/70 rounded-2xl pointer-events-none flex items-center justify-center">
                      <span className="bg-slate-950/80 text-emerald-400 text-xs font-bold px-3 py-1 rounded-full border border-emerald-500/30">
                        {t('detection.centerLeafInFrame')}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 pt-2">
                    <button
                      onClick={stopWebcam}
                      className="px-5 py-3 rounded-xl border border-slate-700 text-slate-300 font-bold text-sm hover:bg-slate-800 transition-colors"
                    >
                      {t('detection.cancelWebcam')}
                    </button>
                    <button
                      onClick={captureWebcamPhoto}
                      className="flex-1 flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-base shadow-lg shadow-emerald-600/30 transition-all"
                    >
                      <Camera className="w-5 h-5" /> {t('detection.captureAnalyze')}
                    </button>
                  </div>
                </div>
              ) : !previewUrl ? (
                /* Drag and Drop Card + Webcam Button */
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`relative cursor-pointer p-10 sm:p-14 rounded-3xl border-2 border-dashed text-center transition-all duration-300 ${
                    isDragging
                      ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20 scale-[1.01]'
                      : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-500'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleFileSelect(e.target.files[0]);
                      }
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                  <div className="relative z-10 space-y-4">
                    <div className="w-20 h-20 rounded-3xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-md">
                      <UploadCloud className="w-10 h-10" />
                    </div>
                    <div>
                      <p className="text-lg font-bold text-slate-900 dark:text-white">
                        {t('detection.dragDrop')}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {t('detection.supportedFormats')}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                        className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:hover:bg-slate-100 dark:text-slate-900 font-bold text-sm shadow cursor-pointer transition-colors"
                      >
                        {t('detection.browseFile')}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); startWebcam(); }}
                        className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow shadow-emerald-600/20 cursor-pointer transition-colors"
                      >
                        <Video className="w-4 h-4" /> {t('detection.openWebcam')}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                /* Image Preview Card */
                <div className="relative rounded-3xl bg-slate-900 overflow-hidden shadow-2xl p-4 space-y-4">
                  <div className="relative h-80 sm:h-96 w-full rounded-2xl overflow-hidden flex items-center justify-center bg-slate-950">
                    <img
                      src={previewUrl}
                      alt="Selected plant leaf"
                      className="w-full h-full object-contain"
                    />

                    <button
                      onClick={handleRemoveImage}
                      disabled={loading}
                      className="absolute top-4 right-4 p-2.5 rounded-full bg-slate-950/80 text-white hover:bg-rose-600 transition-colors shadow-lg"
                      title={t('detection.removeImage')}
                    >
                      <X className="w-5 h-5" />
                    </button>

                    {loading && (
                      <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[2px] flex flex-col items-center justify-center text-white space-y-4">
                        <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_20px_#10b981] animate-scan-line" />
                        <div className="w-14 h-14 rounded-2xl bg-emerald-600/90 flex items-center justify-center animate-bounce shadow-xl">
                          <Scan className="w-8 h-8 text-white" />
                        </div>
                        <div className="text-center space-y-1">
                          <p className="font-extrabold text-lg text-emerald-400">{t('detection.analyzing')}</p>
                          <p className="text-xs text-slate-300">{t('detection.analysisInfo')}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-4 pt-2">
                    <button
                      onClick={handleRemoveImage}
                      disabled={loading}
                      className="px-5 py-3 rounded-xl border border-slate-700 text-slate-300 font-bold text-sm hover:bg-slate-800 transition-colors"
                    >
                      {t('detection.changePhoto')}
                    </button>
                    <button
                      onClick={handleAnalyze}
                      disabled={loading}
                      className="flex-1 flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-base shadow-lg shadow-emerald-600/30 transition-all"
                    >
                      {loading ? (
                        <>
                          <RefreshCw className="w-5 h-5 animate-spin" /> {t('detection.processingPipeline')}
                        </>
                      ) : (
                        <>
                          <Scan className="w-5 h-5" /> {t('detection.analyzeLeaf')}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Error Alert */}
              {error && (
                <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm flex items-center gap-3 font-semibold">
                  <AlertTriangle className="w-5 h-5 text-rose-500 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

            </div>
          ) : (
            /* RESULTS DISPLAY CARD */
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4 }}
              className="space-y-8"
            >
              {/* TensorFlow Classifier Card */}
              <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                      <Scan className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t('detection.computerVisionResult')}</h2>
                      <p className="text-xs text-slate-500">{t('detection.computerVisionEngine')}</p>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
                    result.status === 'Healthy' 
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300' 
                      : 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300 border border-rose-300'
                  }`}>
                    {result.status === 'Healthy' ? t('detection.statusHealthy') : t('detection.statusDiseased')}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('detection.plantLabel')}</span>
                    <p className="text-lg font-black text-slate-900 dark:text-white mt-1">{result.plant}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 col-span-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('detection.diseaseLabel')}</span>
                    <p className="text-lg font-black text-emerald-600 dark:text-emerald-400 mt-1">{result.disease}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('detection.confidenceLabel')}</span>
                    <p className="text-lg font-black text-slate-900 dark:text-white mt-1">{result.confidence}%</p>
                  </div>
                </div>

                {/* Disease Severity Meter & Urgency Badge */}
                {(() => {
                  const isHealthy = result.status === 'Healthy';
                  const severeKeywords = /late blight|blast|hlb|greening|canker|black rot/i;
                  const severityPct = isHealthy
                    ? 8
                    : Math.min(
                        98,
                        Math.max(
                          28,
                          affectedAreaPct > 0
                            ? Math.round(affectedAreaPct * 1.45)
                            : severeKeywords.test(result.disease || '')
                              ? 78
                              : 48
                        )
                      );
                  const level = isHealthy
                    ? { label: 'Healthy', color: 'bg-emerald-500', text: 'text-emerald-700 dark:text-emerald-300', badge: 'bg-emerald-100 dark:bg-emerald-950/70 border-emerald-300 dark:border-emerald-800', urgency: 'Routine monitoring every 7 days' }
                    : severityPct >= 65
                      ? { label: 'Severe', color: 'bg-rose-500', text: 'text-rose-700 dark:text-rose-300', badge: 'bg-rose-100 dark:bg-rose-950/70 border-rose-300 dark:border-rose-800', urgency: 'Action needed within 24 hours!' }
                      : severityPct >= 38
                        ? { label: 'Moderate', color: 'bg-amber-500', text: 'text-amber-700 dark:text-amber-300', badge: 'bg-amber-100 dark:bg-amber-950/70 border-amber-300 dark:border-amber-800', urgency: 'Action needed within 2–3 days' }
                        : { label: 'Mild', color: 'bg-yellow-400', text: 'text-yellow-700 dark:text-yellow-300', badge: 'bg-yellow-100 dark:bg-yellow-950/70 border-yellow-300 dark:border-yellow-800', urgency: 'Monitor closely & start prevention' };

                  return (
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Severity Level:</span>
                          <span className={`px-2.5 py-0.5 rounded-full border text-xs font-black ${level.badge} ${level.text}`}>
                            {level.label} ({severityPct}%)
                          </span>
                        </div>
                        <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${level.text}`}>
                          <Clock className="w-3.5 h-3.5" />
                          {level.urgency}
                        </span>
                      </div>
                      <div className="w-full h-3 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${level.color}`}
                          style={{ width: `${severityPct}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase">
                        <span>Mild</span>
                        <span>Moderate</span>
                        <span>Severe</span>
                      </div>
                    </div>
                  );
                })()}

                {/* Affected Area Heatmap Overlay */}
                {previewUrl && (
                  <LeafHeatmapOverlay
                    imageUrl={previewUrl}
                    isHealthy={result.status === 'Healthy'}
                    onStats={setAffectedAreaPct}
                  />
                )}

                {/* Diagnosis Feedback (👍 / 👎) + Spray Reminder + Nearby Agro-Stores */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60 space-y-2">
                    <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                      Was this diagnosis accurate?
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          if (!result.id) return;
                          try {
                            await api.post(`/predictions/${result.id}/feedback`, { feedback: 'correct' });
                            setFeedbackState('correct');
                            setFeedbackStatus('Thanks! Marked as accurate.');
                          } catch {
                            setFeedbackStatus('Could not save feedback.');
                          }
                        }}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          feedbackState === 'correct'
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" /> Accurate
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!result.id) return;
                          try {
                            await api.post(`/predictions/${result.id}/feedback`, { feedback: 'incorrect' });
                            setFeedbackState('incorrect');
                            setFeedbackStatus('Thanks! Recorded for model improvement.');
                          } catch {
                            setFeedbackStatus('Could not save feedback.');
                          }
                        }}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          feedbackState === 'incorrect'
                            ? 'bg-rose-600 border-rose-600 text-white'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-rose-400'
                        }`}
                      >
                        <ThumbsDown className="w-3.5 h-3.5" /> Incorrect
                      </button>
                    </div>
                    {feedbackStatus && <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">{feedbackStatus}</p>}
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60 space-y-2">
                    <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                      Quick Actions & Nearby Help
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={settingReminder}
                        onClick={async () => {
                          setSettingReminder(true);
                          setReminderStatus('');
                          try {
                            const suggestedTitle = result.status === 'Healthy'
                              ? 'Routine Leaf Health Check'
                              : `Follow-up Treatment (${result.disease})`;
                            await api.post('/reminders', {
                              prediction_id: result.id || null,
                              plant: result.plant,
                              disease: result.disease,
                              title: suggestedTitle,
                              interval_days: result.status === 'Healthy' ? 7 : 3,
                              send_confirmation_email: true,
                            });
                            setReminderStatus('Reminder set! Email alert sent via Gmail API.');
                          } catch {
                            setReminderStatus('Please sign in to save reminders.');
                          } finally {
                            setSettingReminder(false);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold cursor-pointer disabled:opacity-60"
                      >
                        <BellRing className="w-3.5 h-3.5" />
                        {settingReminder ? 'Saving...' : result.status === 'Healthy' ? '7-Day Check Reminder' : '3-Day Spray Reminder'}
                      </button>
                      <a
                        href={`https://www.google.com/maps/search/Krishi+Vigyan+Kendra+near+me`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 text-xs font-bold"
                      >
                        <MapPin className="w-3.5 h-3.5 text-emerald-500" /> Krishi Kendra <ExternalLink className="w-3 h-3" />
                      </a>
                      <a
                        href={`https://www.google.com/maps/search/${encodeURIComponent('agriculture fertilizer pesticide store near me')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 text-xs font-bold"
                      >
                        <MapPin className="w-3.5 h-3.5 text-sky-500" /> Agro-Stores <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    {reminderStatus && <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400">{reminderStatus}</p>}
                  </div>
                </div>
              </div>

              {/* Gemma 3 AI Analysis Breakdown Card */}
              {result.ai_analysis && (
                <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl space-y-6">
                  <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
                        <Bot className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t('detection.aiAnalysis')}</h2>
                        <p className="text-xs text-slate-500">{t('detection.aiAdvice')}</p>
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-medium bg-purple-50/50 dark:bg-purple-950/20 p-4 rounded-2xl border border-purple-100 dark:border-purple-900">
                    {result.ai_analysis.description}
                  </p>

                  {/* Tabs navigation */}
                  <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                    {[
                      { id: 'symptoms', label: t('library.symptoms') },
                      { id: 'causes', label: t('library.primaryCauses') },
                      { id: 'treatment', label: t('library.treatment') },
                      { id: 'prevention', label: t('library.prevention') },
                      { id: 'care_tips', label: t('detection.careTips') },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all ${
                          activeTab === tab.id
                            ? 'bg-emerald-600 text-white shadow'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Active Tab Content */}
                  <div className="pt-2">
                    <ul className="space-y-3">
                      {(Array.isArray(result.ai_analysis[activeTab])
                        ? result.ai_analysis[activeTab]
                        : result.ai_analysis[activeTab]
                        ? [result.ai_analysis[activeTab]]
                        : []
                      ).map((item, idx) => (
                        <li key={idx} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
                          <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
                          <span className="leading-snug">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                </div>
              )}

              {/* ACTION BUTTONS WITH PDF DOWNLOAD */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <button
                  onClick={handleRemoveImage}
                  className="flex items-center gap-2 px-6 py-3 rounded-2xl border border-slate-300 dark:border-slate-700 font-bold text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <RefreshCw className="w-4 h-4" /> {t('detection.scanAnotherLeaf')}
                </button>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={handleDownloadPDF}
                    className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-md shadow-emerald-600/25 transition-all hover:scale-[1.02]"
                  >
                    <Download className="w-4 h-4" /> {t('detection.downloadPDF')}
                  </button>

                  <button
                    onClick={askGemmaAboutDisease}
                    className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-sm shadow-md shadow-purple-600/25 transition-all"
                  >
                    <MessageSquare className="w-4 h-4" /> {t('detection.askGemma')}
                  </button>
                </div>
              </div>

            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DetectionPage;
