import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import {
  Camera,
  Upload,
  X,
  CheckCircle2,
  AlertTriangle,
  Search,
  Eye,
  ChevronRight,
  Leaf,
  ScanLine,
  Info,
  Clock,
  Microscope,
  Lightbulb,
  ShieldCheck,
  History,
  Loader2,
  Sparkles,
  Bug,
  AlertCircle,
  Trash2,
  Calendar,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { displayDiagnosis, validDiagnosisResult } from '../utils/diagnosisResult';
import apiClient from '../services/apiClient';
import { createAiDiagnosis, getAiDiagnoses, checkAiHealth, deleteAiDiagnosis } from '../services/aiDiagnosisService';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { checkImageFile, createDiagnosisPreview } from '../utils/diagnosisImage';
import { CROP_OPTIONS, cropCodeToLabel, cropLabelToCode } from '../utils/cropTypes';
import { loadAllPages, OPTIONS_PAGE_SIZE } from '../utils/loadAllPages';
import CultivationPagination from '../components/cultivation/CultivationPagination';
import SearchSelect from '../components/ui/SearchSelect';

// ─── Helpers ─────────────────────────────────────────────────────────────────

const HISTORY_LIMIT = 10;
const FIRST_HISTORY = { status: 'loading', page: 1, total: 0 };

function readHistory(response, page) {
  const { items, pagination } = response?.data ?? {};
  if (response?.success !== true || !Array.isArray(items) || items.length > HISTORY_LIMIT ||
      items.some(item => typeof item?._id !== 'string' || !item._id.trim()) ||
      new Set(items.map(item => item._id)).size !== items.length) {
    throw new Error('Invalid history response');
  }
  if (pagination !== undefined && (
    pagination?.page !== page || pagination.limit !== HISTORY_LIMIT ||
    !Number.isInteger(pagination.total) || pagination.total < 0 ||
    Math.min(Math.max(pagination.total - (page - 1) * HISTORY_LIMIT, 0), HISTORY_LIMIT) !== items.length ||
    pagination.totalPages !== Math.ceil(pagination.total / HISTORY_LIMIT)
  )) {
    throw new Error('Invalid history pagination');
  }
  return { items: items.map(displayDiagnosis), page, total: pagination?.total ?? items.length };
}

function historyErrorMessage(error) {
  if (error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT') {
    return 'Tải lịch sử chẩn đoán quá lâu. Vui lòng kiểm tra kết nối và thử lại.';
  }
  if (error?.code === 'ERR_NETWORK' || !navigator.onLine) {
    return 'Không có kết nối mạng. Vui lòng thử lại khi có mạng.';
  }
  return 'Không thể tải lịch sử chẩn đoán. Vui lòng thử lại.';
}

function formatDate(isoString) {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

function formatBytes(bytes) {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function SeverityBadge({ severity }) {
  const map = {
    high: { label: 'Cao', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
    medium: { label: 'Trung bình', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
    low: { label: 'Thấp', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  };
  const config = map[severity] || { label: severity || '—', cls: 'bg-slate-50 text-slate-600 border-slate-200' };
  return (
    <span className={`px-2.5 py-1 text-[11px] font-bold border rounded-md ${config.cls}`}>
      {config.label}
    </span>
  );
}

function ConfidenceBar({ value }) {
  const color = value >= 75 ? 'bg-emerald-500' : value >= 50 ? 'bg-amber-500' : 'bg-rose-400';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color} transition-all duration-500`} style={{ width: `${value}%` }} />
      </div>
      <span className="text-xs font-bold text-slate-700 w-8 text-right">{value}%</span>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AIDiagnosisPage() {
  const isOnline = useNetworkStatus();
  // ── Form state
  const [selectedAreaId, setSelectedAreaId] = useState('');
  const [selectedCrop, setSelectedCrop] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviewUrls, setImagePreviewUrls] = useState([]);
  const [imageError, setImageError] = useState('');
  const [isCheckingImages, setIsCheckingImages] = useState(false);
  const fileInputRef = useRef(null);
  const imageValidationRef = useRef(null);
  const acceptedImagesRef = useRef({ files: [], urls: [] });

  // ── Data state
  const [areas, setAreas] = useState([]);
  const [areasStatus, setAreasStatus] = useState('loading');
  const [historyState, setHistoryState] = useState(FIRST_HISTORY);
  const historyRef = useRef(FIRST_HISTORY); // latest history state, for callbacks that outlive a render
  const historyLock = useRef(null);
  const historyLoading = historyState.status === 'loading';
  const history = historyState.items ?? [];

  // ── Diagnosis state
  const [diagnosisResult, setDiagnosisResult] = useState(null);
  const [diagnosisSource, setDiagnosisSource] = useState(null);
  const [diagnosisImages, setDiagnosisImages] = useState([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzingTooLong, setAnalyzingTooLong] = useState(false);
  const [analyzeError, setAnalyzeError] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const slowTimerRef = useRef(null);

  // ── Modal Chi Tiết
  const [selectedDiagnosis, setSelectedDiagnosis] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // ─── Health Check ──────────────────────────────────────────────────────────

  const [aiHealth, setAiHealth] = useState(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  const { user, token, sessionRevision } = useAuth();
  const sessionKey = JSON.stringify([user?._id ?? user?.id, token, sessionRevision]);
  const sessionRef = useRef(sessionKey);
  sessionRef.current = sessionKey;
  const mountedRef = useRef(false);
  const sequences = useRef({ analyze: 0, archive: 0, history: 0, areas: 0, health: 0, image: 0 });
  const analyzeLock = useRef(null), archiveLock = useRef(null), retryAbort = useRef(null);
  const selectedDiagnosisRef = useRef(selectedDiagnosis);
  selectedDiagnosisRef.current = selectedDiagnosis;
  const begin = kind => ({ kind, sequence: ++sequences.current[kind], session: sessionRef.current });
  const current = request => mountedRef.current && request.session === sessionRef.current && sequences.current[request.kind] === request.sequence;
  const invalidate = () => {
    Object.keys(sequences.current).forEach(kind => sequences.current[kind]++);
    clearTimeout(slowTimerRef.current); slowTimerRef.current = null;
    retryAbort.current?.abort(); retryAbort.current = null;
    imageValidationRef.current?.abort(); imageValidationRef.current = null;
    analyzeLock.current = null; archiveLock.current = null;
    historyLock.current = null;
    acceptedImagesRef.current.urls.forEach(url => URL.revokeObjectURL(url));
    acceptedImagesRef.current = { files: [], urls: [] };
  };
  const showHistory = next => { historyRef.current = next; setHistoryState(next); };
  useLayoutEffect(() => {
    mountedRef.current = true;
    invalidate();
    setSelectedAreaId(''); setSelectedCrop(''); setSymptoms('');
    setImageFiles([]); setImagePreviewUrls([]); setImageError(''); setIsCheckingImages(false);
    setDiagnosisResult(null); setDiagnosisSource(null); setDiagnosisImages([]);
    setIsAnalyzing(false); setAnalyzingTooLong(false); setAnalyzeError(''); setFormErrors({});
    showHistory(FIRST_HISTORY);
    setAreas([]); setAiHealth(null); setAreasStatus('loading'); setCheckingHealth(false);
    setSelectedDiagnosis(null); setIsModalOpen(false); setIsDeleting(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    return () => { mountedRef.current = false; invalidate(); };
  }, [sessionKey]);

  const fetchHealth = async () => {
    const request = begin('health');
    setCheckingHealth(true);
    try { const res = await checkAiHealth(); if (current(request)) setAiHealth(res.data || { available: false }); }
    catch { if (current(request)) setAiHealth({ available: false }); }
    finally { if (current(request)) setCheckingHealth(false); }
  };
  const fetchHistory = async (target = historyRef.current.page) => {
    if (historyLock.current || !mountedRef.current || !token) return;
    const request = begin('history');
    historyLock.current = request;
    showHistory({ status: 'loading', page: target, total: historyRef.current.total });
    try {
      for (let page = target; ;) {
        const res = await getAiDiagnoses(page > 1 ? { limit: HISTORY_LIMIT, page } : { limit: HISTORY_LIMIT });
        if (!current(request)) return;
        const result = readHistory(res, page);
        const lastPage = Math.max(1, Math.ceil(result.total / HISTORY_LIMIT));
        if (page <= lastPage) { showHistory({ status: 'ready', ...result }); return; }
        page = lastPage; // the records of this page are gone
      }
    } catch (error) {
      if (current(request)) showHistory({ ...historyRef.current, status: 'error', message: historyErrorMessage(error) });
    } finally {
      if (historyLock.current === request) historyLock.current = null;
    }
  };
  const reloadHistory = page => {
    // A read started before a successful write may return an outdated list.
    historyLock.current = null;
    return fetchHistory(page);
  };
  const addToHistory = diagnosis => {
    const { status, page, items, total } = historyRef.current;
    if (historyLock.current || (status === 'ready' && page > 1)) return reloadHistory(1);
    if (status !== 'ready') return;
    const others = items.filter(item => item._id !== diagnosis._id);
    showHistory({ status, page, items: [diagnosis, ...others].slice(0, HISTORY_LIMIT), total: total + (others.length === items.length ? 1 : 0) });
  };
  const removeFromHistory = id => {
    const { status, page, items, total } = historyRef.current;
    // Beyond one page, the next record has to be read from the server to fill the gap.
    if (historyLock.current || (status === 'ready' && total > HISTORY_LIMIT)) return reloadHistory(page);
    if (status !== 'ready') return;
    const others = items.filter(item => item._id !== id);
    showHistory({ status, page, items: others, total: others.length });
  };
  const fetchAreas = async () => {
    const request = begin('areas');
    setAreasStatus('loading');
    try {
      const all = await loadAllPages(
        async page => (await apiClient.get('/cultivation-areas', { params: { page, limit: OPTIONS_PAGE_SIZE } })).data?.data,
        () => current(request)
      );
      if (all && current(request)) { setAreas(all); setAreasStatus('ready'); }
    } catch { if (current(request)) setAreasStatus('error'); }
  };
  useEffect(() => {
    if (!token) return;
    fetchHealth(); fetchHistory(1); fetchAreas();
    // The session key is the lifetime of every request started by this effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionKey]);

  const openModal = diagnosis => { setSelectedDiagnosis(displayDiagnosis(diagnosis)); setIsModalOpen(true); };
  const closeModal = () => { setIsModalOpen(false); setSelectedDiagnosis(null); };
  const handleDelete = async id => {
    if (archiveLock.current || !mountedRef.current || !id) return;
    if (!window.confirm('Bạn có chắc muốn xóa lịch sử chẩn đoán này không?')) return;
    const request = { ...begin('archive'), id };
    archiveLock.current = request;
    const isCurrentArchive = () => current(request) && archiveLock.current === request && archiveLock.current.id === id;
    setIsDeleting(true);
    try {
      await deleteAiDiagnosis(id);
      if (!isCurrentArchive()) return;
      removeFromHistory(id);
      if (selectedDiagnosisRef.current?._id === id) closeModal();
    } catch {
      if (isCurrentArchive()) alert('Không thể xóa chẩn đoán. Vui lòng thử lại sau.');
    } finally {
      if (isCurrentArchive()) { archiveLock.current = null; setIsDeleting(false); }
    }
  };

  // ─── File handling ────────────────────────────────────────────────────────

  const cancelImageCheck = () => {
    sequences.current.image++;
    imageValidationRef.current?.abort();
    imageValidationRef.current = null;
    setIsCheckingImages(false);
  };

  const handleFilesSelect = async (filesArray) => {
    if (isAnalyzing || !filesArray?.length) return;
    cancelImageCheck();
    setImageError('');
    if (acceptedImagesRef.current.files.length + filesArray.length > 3) {
      setImageError('Bạn chỉ có thể tải tối đa 3 ảnh cho một lần chẩn đoán.');
      return;
    }
    const request = begin('image');
    const controller = new AbortController();
    imageValidationRef.current = controller;
    const urls = [];
    let accepted = false;
    setIsCheckingImages(true);
    try {
      filesArray.forEach(checkImageFile);
      for (const file of filesArray) urls.push(await createDiagnosisPreview(file, controller.signal));
      if (!current(request) || controller.signal.aborted) return;
      const next = {
        files: [...acceptedImagesRef.current.files, ...filesArray],
        urls: [...acceptedImagesRef.current.urls, ...urls],
      };
      acceptedImagesRef.current = next;
      setImageFiles(next.files);
      setImagePreviewUrls(next.urls);
      setFormErrors((prev) => ({ ...prev, image: '' }));
      accepted = true;
    } catch (error) {
      if (current(request) && !controller.signal.aborted) setImageError(error.message);
    } finally {
      if (!accepted) {
        urls.forEach((url) => URL.revokeObjectURL(url));
      }
      if (current(request) && imageValidationRef.current === controller) {
        imageValidationRef.current = null;
        setIsCheckingImages(false);
      }
    }
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    handleFilesSelect(files);
    e.target.value = ''; // reset input
  };

  const handleDropZoneClick = () => {
    if (!isAnalyzing && imageFiles.length < 3) fileInputRef.current?.click();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer?.files || []);
    handleFilesSelect(files);
  };

  const handleDragOver = (e) => e.preventDefault();

  const handleRemoveImage = (index) => {
    sequences.current.analyze++; analyzeLock.current = null;
    retryAbort.current?.abort(); clearTimeout(slowTimerRef.current); slowTimerRef.current = null;
    setIsAnalyzing(false); setAnalyzingTooLong(false); setDiagnosisResult(null); setDiagnosisSource(null); setDiagnosisImages([]);
    cancelImageCheck();
    setImageError('');
    const current = acceptedImagesRef.current;
    URL.revokeObjectURL(current.urls[index]);
    const next = { files: current.files.filter((_, i) => i !== index), urls: current.urls.filter((_, i) => i !== index) };
    acceptedImagesRef.current = next;
    setImageFiles(next.files);
    setImagePreviewUrls(next.urls);
  };

  // The crop follows the chosen area; it can still be changed afterwards.
  const handleAreaChange = (e) => {
    const area = areas.find(a => String(a.id || a._id) === e.target.value);
    const crop = cropLabelToCode(area?.cropType);
    setSelectedAreaId(e.target.value);
    if (crop) {
      setSelectedCrop(crop);
      setFormErrors((prev) => ({ ...prev, crop: '' }));
    }
  };

  // ─── Submit form ──────────────────────────────────────────────────────────

  const validate = () => {
    const errs = {};
    if (imageFiles.length === 0) errs.image = 'Vui lòng chọn ảnh cây trồng để phân tích.';
    if (!selectedCrop) errs.crop = 'Vui lòng chọn loại cây trồng.';
    return errs;
  };

  const handleSubmit = async () => {
    if (!mountedRef.current || analyzeLock.current || imageValidationRef.current || isCheckingImages || imageError || isAnalyzing) return;
    setAnalyzeError('');
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }
    setFormErrors({});
    const request = begin('analyze');
    analyzeLock.current = request;
    const isCurrentSubmit = () => current(request) && analyzeLock.current === request;
    const retryController = new AbortController(); retryAbort.current = retryController;

    const formData = new FormData();
    imageFiles.forEach((file) => formData.append('images', file));
    formData.append('cropType', selectedCrop);
    if (selectedAreaId) formData.append('cultivationAreaId', selectedAreaId);
    if (symptoms.trim()) formData.append('symptomDescription', symptoms.trim());

    setIsAnalyzing(true);
    setAnalyzingTooLong(false);
    setDiagnosisResult(null);
    setDiagnosisSource(null);
    setDiagnosisImages([]);

    // Sau 10 giây hiển thị cảnh báo hơi lâu
    const slowTimer = setTimeout(() => { if (isCurrentSubmit()) setAnalyzingTooLong(true); }, 10000);
    slowTimerRef.current = slowTimer;

    try {
      const res = await createAiDiagnosis(formData, { isCurrent: isCurrentSubmit, signal: retryController.signal });
      if (!isCurrentSubmit()) return;
      // createAiDiagnosis giờ trả axios response trực tiếp
      // Backend dùng successResponse({ data: diagnosis }) nên
      // axios trả res.data = { success, message, data: diagnosis }
      const rawDiagnosis = res?.data?.data ?? res?.data ?? res;
      const diagnosis = displayDiagnosis(rawDiagnosis);

      if (rawDiagnosis?.source === 'ai-vision' && validDiagnosisResult(rawDiagnosis.result)) {
        setDiagnosisResult(diagnosis.result);
        setDiagnosisSource(diagnosis.source || 'ai-vision');
        setDiagnosisImages(diagnosis.images || (diagnosis.image ? [diagnosis.image] : []));
        addToHistory(diagnosis);
      } else {
        setAnalyzeError('Kết quả trả về không hợp lệ. Vui lòng thử lại.');
      }
    } catch (err) {
      if (!isCurrentSubmit()) return;
      // Ưu tiên đọc code chuẩn hóa từ backend
      const code = err?.response?.data?.code || '';
      const backendMessage = err?.response?.data?.message || '';
      const status = err?.response?.status;

      console.error('[Diagnosis] Analyze error code:', code, 'status:', status);

      // Bảng message thân thiện theo code
      const codeMessages = {
        INVALID_IMAGE: backendMessage || 'Ảnh không hợp lệ hoặc không đọc được. Vui lòng kiểm tra ảnh và thử lại.',
        IMAGE_BUSY: backendMessage || 'Hệ thống đang xử lý nhiều ảnh. Vui lòng thử lại sau ít phút.',
        NO_API_KEY: 'Dịch vụ AI chưa được cấu hình. Vui lòng liên hệ quản trị viên.',
        AI_RATE_LIMIT: '⏳ Dịch vụ AI đang đạt giới hạn sử dụng. Vui lòng thử lại sau vài phút.',
        AI_UNAVAILABLE: '🔄 Dịch vụ AI hiện đang quá tải, vui lòng thử lại sau.',
        AI_TIMEOUT: '⏰ Dịch vụ AI phản hồi quá lâu. Vui lòng thử lại sau.',
        AI_INVALID_RESPONSE: 'Dữ liệu AI không hợp lệ. Vui lòng thử lại.',
        INVALID_INPUT: 'Dữ liệu gửi lên không hợp lệ. Vui lòng kiểm tra lại.',
        FORBIDDEN: backendMessage || 'Bạn không có quyền thực hiện hành động này.',
      };

      let msg = codeMessages[code] || '';

      if (!msg) {
        // Fallback theo HTTP status nếu không có code
        if (status === 400) msg = 'Ảnh hoặc dữ liệu gửi lên không hợp lệ.';
        else if (status === 403) msg = 'Bạn không có quyền thực hiện hành động này.';
        else if (status === 429) msg = '⏳ Dịch vụ AI đang đạt giới hạn sử dụng. Vui lòng thử lại sau vài phút.';
        else if (status === 503) msg = '🔄 Dịch vụ AI hiện đang quá tải, vui lòng thử lại sau.';
        else if (backendMessage) msg = backendMessage;
        else msg = 'Lỗi hệ thống. Vui lòng thử lại sau.';
      }

      setAnalyzeError(msg);
    } finally {
      clearTimeout(slowTimer);
      if (isCurrentSubmit()) {
        slowTimerRef.current = null; analyzeLock.current = null; retryAbort.current = null;
        setIsAnalyzing(false); setAnalyzingTooLong(false);
      }
    }
  };



  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6 pb-10 max-w-7xl mx-auto">

      {/* ── HEADER ──────────────────────────────────────────────────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white/50 p-1">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center shrink-0 shadow-sm border border-emerald-200/50">
            <Microscope size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-700 tracking-wider">
                CHẨN ĐOÁN
              </span>
              <h1 className="text-xl font-bold text-slate-800 tracking-tight">
                Chẩn đoán tình trạng cây trồng
              </h1>
            </div>
            <p className="text-sm text-slate-600 max-w-xl mb-2">
              Tải ảnh lá, thân hoặc quả để hệ thống AI hỗ trợ nhận diện dấu hiệu sâu bệnh và gợi ý xử lý ban đầu.
            </p>
            {/* AI Health Status */}
            <div className="flex items-center gap-2 mt-1">
              {checkingHealth ? (
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 bg-slate-100 px-2 py-1 rounded-md">
                  <Loader2 size={12} className="animate-spin" /> Đang kiểm tra AI...
                </div>
              ) : aiHealth?.available ? (
                <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 font-medium bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-md">
                  <Sparkles size={12} /> AI Vision sẵn sàng
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-[11px] text-amber-700 font-medium bg-amber-50 border border-amber-200 px-2 py-1 rounded-md max-w-md">
                  <AlertTriangle size={12} className="shrink-0" /> AI Vision đang quá tải, bạn vẫn có thể gửi ảnh nhưng có thể cần thử lại sau.
                </div>
              )}
              <button
                onClick={fetchHealth}
                disabled={checkingHealth}
                title="Kiểm tra lại trạng thái AI"
                className="p-1 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-md transition-colors disabled:opacity-50"
              >
                <Clock size={13} />
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden lg:flex items-center gap-2 mr-2">
            <div className="w-9 h-9 rounded-full bg-emerald-50 border border-emerald-200/60 flex items-center justify-center">
              <Leaf size={16} className="text-emerald-500" />
            </div>
            <div className="w-9 h-9 rounded-full bg-teal-50 border border-teal-200/60 flex items-center justify-center">
              <Search size={16} className="text-teal-500" />
            </div>
            <div className="w-9 h-9 rounded-full bg-cyan-50 border border-cyan-200/60 flex items-center justify-center">
              <ScanLine size={16} className="text-cyan-500" />
            </div>
          </div>
          <button
            onClick={() => document.getElementById('history-section')?.scrollIntoView({ behavior: 'smooth' })}
            className="flex items-center px-4 py-2 bg-white border border-emerald-300 text-emerald-700 rounded-xl hover:bg-emerald-50 transition-colors text-sm font-medium shadow-sm"
          >
            <History size={16} className="mr-2" />
            Lịch sử chẩn đoán
          </button>
        </div>
      </div>

      {/* ── MAIN 2-COLUMN ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* ── LEFT: Upload + Form ───────────────────────────────────────────── */}
        <div className="lg:col-span-5 space-y-6">

          {/* Card 1: Upload ảnh */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/30">
              <h2 className="text-sm font-bold text-slate-800 flex items-center">
                <Camera size={16} className="mr-2 text-emerald-600" />
                <span className="text-emerald-700 mr-2">1.</span>
                Tải ảnh cây trồng
              </h2>
            </div>
            <div className="p-6 space-y-4">

              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/jpg,image/png,image/webp"
                className="hidden"
                onChange={handleFileChange}
                disabled={isAnalyzing}
              />

              {/* Drop zone (ẩn khi đã chọn đủ 3 ảnh) */}
              {imageFiles.length < 3 && (
                <div
                  onClick={() => isOnline && handleDropZoneClick()}
                  onDrop={(e) => isOnline && handleDrop(e)}
                  onDragOver={handleDragOver}
                  className={`w-full border-2 border-dashed rounded-xl transition-colors ${
                    isOnline
                      ? 'bg-emerald-50/30 hover:bg-emerald-50/60 cursor-pointer'
                      : 'bg-slate-50 cursor-not-allowed opacity-60'
                  } p-5 sm:p-8 text-center group
                    ${formErrors.image ? 'border-rose-300' : (isOnline ? 'border-emerald-300' : 'border-slate-300')}`}
                >
                  <div className="w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-3 bg-emerald-100 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Upload size={20} className="text-emerald-600" />
                  </div>
                  <p className="text-sm font-semibold text-slate-700 mb-1">
                    <span className="hidden sm:inline">Kéo thả ảnh cây trồng vào đây</span>
                    <span className="sm:hidden">Chọn ảnh cây trồng</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    Hỗ trợ JPG, PNG, WEBP — tối đa 5 MiB (5.242.880 byte)
                  </p>
                  {!isOnline && (
                    <p className="text-xs text-rose-500 font-medium mt-2">
                      Đang ngoại tuyến: Không thể tải ảnh.
                    </p>
                  )}
                  <button
                    type="button"
                    disabled={!isOnline}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isOnline) fileInputRef.current?.click();
                    }}
                    className="mt-4 px-6 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors shadow-sm disabled:opacity-50 disabled:bg-slate-400 min-h-[44px]"
                  >
                    Chọn ảnh
                  </button>
                </div>
              )}

              {/* Lỗi file */}
              {isCheckingImages && (
                <div className="flex items-center gap-2 text-xs text-slate-600" role="status">
                  <Loader2 size={14} className="animate-spin" /> Đang kiểm tra ảnh...
                  <button type="button" onClick={cancelImageCheck} className="text-rose-600 underline">Hủy chọn ảnh</button>
                </div>
              )}
              {(imageError || formErrors.image) && (
                <p role="alert" className="flex items-center gap-1.5 text-xs text-rose-600 font-medium">
                  <AlertCircle size={13} />
                  {imageError || formErrors.image}
                </p>
              )}

              {/* Preview ảnh đã chọn */}
              {imageFiles.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {imageFiles.map((file, index) => (
                    <div key={index} className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-slate-50 group">
                      <img
                        src={imagePreviewUrls[index]}
                        alt={`Preview ${index}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        onClick={(e) => { e.stopPropagation(); handleRemoveImage(index); }}
                        disabled={isAnalyzing}
                        className="absolute top-1.5 right-1.5 w-6 h-6 bg-slate-900/60 text-white rounded-full flex items-center justify-center hover:bg-rose-500 transition-colors shadow-sm backdrop-blur-sm z-10"
                      >
                        <X size={13} />
                      </button>
                      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-900/80 to-transparent p-2 text-white flex flex-col justify-end">
                        <span className="text-[10px] font-medium truncate">{file.name}</span>
                        <span className="text-[9px] opacity-80">{formatBytes(file.size)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Thông tin bổ sung */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/30">
              <h2 className="text-sm font-bold text-slate-800 flex items-center">
                <Info size={16} className="mr-2 text-emerald-600" />
                <span className="text-emerald-700 mr-2">2.</span>
                Thông tin bổ sung
              </h2>
            </div>
            <div className="p-6 space-y-4">

              {/* Dropdown Khu canh tác */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Khu canh tác
                </label>
                <SearchSelect
                  value={selectedAreaId}
                  onChange={handleAreaChange}
                  options={areas.map((a) => ({ value: String(a.id || a._id), label: a.name }))}
                  emptyLabel={areasStatus === 'ready' && areas.length === 0
                    ? 'Chưa có khu canh tác'
                    : '— Chọn khu canh tác (không bắt buộc) —'}
                  noun="khu canh tác"
                  status={areasStatus}
                  onRetry={fetchAreas}
                  disabled={isAnalyzing}
                  className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 outline-none transition-all disabled:opacity-60"
                />
              </div>

              {/* Dropdown Loại cây */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Loại cây <span className="text-rose-500">*</span>
                </label>
                <select
                  value={selectedCrop}
                  onChange={(e) => {
                    setSelectedCrop(e.target.value);
                    setFormErrors((prev) => ({ ...prev, crop: '' }));
                  }}
                  disabled={isAnalyzing}
                  className={`w-full px-3 py-2.5 bg-white border rounded-xl text-sm text-slate-700 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 outline-none transition-all disabled:opacity-60
                    ${formErrors.crop ? 'border-rose-300' : 'border-slate-200'}`}
                >
                  <option value="">— Chọn loại cây —</option>
                  {CROP_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
                {formErrors.crop && (
                  <p className="flex items-center gap-1.5 text-xs text-rose-600 mt-1 font-medium">
                    <AlertCircle size={12} /> {formErrors.crop}
                  </p>
                )}
              </div>

              {/* Textarea Triệu chứng */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Mô tả triệu chứng
                </label>
                <textarea
                  value={symptoms}
                  onChange={(e) => {
                    if (e.target.value.length <= 300) setSymptoms(e.target.value);
                  }}
                  disabled={isAnalyzing}
                  rows={4}
                  placeholder="Ví dụ: Lá bị vàng, có đốm nâu, cây phát triển chậm..."
                  className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 placeholder-slate-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 outline-none transition-all resize-none disabled:opacity-60"
                />
                <div className="flex justify-between items-start mt-1">
                  <div className="flex-1">
                    {!symptoms.trim() && (
                      <p className="text-[11px] text-amber-600 font-medium italic">
                        * Bạn nên mô tả thêm triệu chứng để AI chẩn đoán chính xác hơn.
                      </p>
                    )}
                  </div>
                  <div className="text-right text-xs text-slate-400 ml-4 shrink-0">
                    {symptoms.length}/300
                  </div>
                </div>
              </div>

              {/* Error tổng */}
              {analyzeError && (
                <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
                  <AlertCircle size={15} className="text-rose-500 shrink-0 mt-0.5" />
                  <p className="text-sm text-rose-700">{analyzeError}</p>
                </div>
              )}

              {/* Nút phân tích */}
              <button
                onClick={handleSubmit}
                disabled={isAnalyzing || isCheckingImages || Boolean(imageError) || !isOnline}
                className="w-full flex items-center justify-center gap-2 px-5 py-3 bg-emerald-600 text-white rounded-xl text-sm font-semibold hover:bg-emerald-700 transition-colors shadow-sm disabled:opacity-70 disabled:cursor-not-allowed min-h-[48px]"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Đang phân tích...
                  </>
                ) : (
                  <>
                    <ScanLine size={18} />
                    Phân tích bằng AI
                  </>
                )}
              </button>

              {/* Cảnh báo health trước khi phân tích */}
              {aiHealth && !aiHealth.available && (
                <div className="text-center mt-2">
                  <p className="text-[11px] text-amber-600 font-medium italic flex items-center justify-center gap-1">
                    <AlertTriangle size={12} /> AI hiện có thể phản hồi chậm hoặc không khả dụng.
                  </p>
                </div>
              )}

              {/* Gợi ý thêm */}
              <div className="pt-2 text-center">
                <p className="text-xs text-slate-500 italic">
                  Để kết quả chính xác hơn, nên tải 2–3 ảnh rõ: toàn cây, cận cảnh vùng bệnh và mặt dưới lá.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ── RIGHT: Kết quả ────────────────────────────────────────────────── */}
        <div className="lg:col-span-7">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden h-full flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/30 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800 flex items-center">
                <Microscope size={16} className="mr-2 text-emerald-600" />
                Kết quả chẩn đoán
              </h2>
              <div className="flex items-center gap-2">
                {diagnosisImages.length > 1 && (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-medium tracking-wider bg-slate-100 text-slate-500 border border-slate-200/60">
                    Đã phân tích {diagnosisImages.length} ảnh
                  </span>
                )}
                {diagnosisSource && (
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wider
                    ${diagnosisSource === 'ai-vision'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-slate-100 text-slate-600'}`}
                  >
                    {diagnosisSource === 'ai-vision' ? '✦ AI Vision' : '⚡ Dữ liệu chẩn đoán không hợp lệ'}
                  </span>
                )}
              </div>
            </div>

            <div className="p-6 space-y-5 flex-1">

              {/* ── Trạng thái chờ / đang phân tích ───────────────────────── */}
              {!diagnosisResult && !isAnalyzing && (
                <div className="flex flex-col items-center justify-center py-16 text-center text-slate-400">
                  <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-4">
                    <Microscope size={28} className="text-slate-300" />
                  </div>
                  <p className="text-sm font-medium text-slate-500">Chưa có kết quả</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Chọn ảnh và loại cây, sau đó bấm "Phân tích bằng AI"
                  </p>
                </div>
              )}

              {isAnalyzing && (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center mb-4">
                    <Loader2 size={28} className="text-emerald-500 animate-spin" />
                  </div>
                  <p className="text-sm font-semibold text-slate-700">AI đang phân tích ảnh, vui lòng chờ trong giây lát...</p>
                  {!analyzingTooLong ? (
                    <p className="text-xs text-slate-400 mt-1">Gemini Vision đang xem xét hình ảnh cây trồng của bạn</p>
                  ) : (
                    <p className="text-xs text-amber-600 mt-1 max-w-xs leading-relaxed">
                      AI đang xử lý hơi lâu, hệ thống sẽ tự chuyển sang phương án dự phòng nếu cần.
                    </p>
                  )}
                </div>
              )}

              {/* ── Kết quả thật ────────────────────────────────────────────── */}
              {diagnosisResult && !isAnalyzing && (
                <>
                  {/* Cảnh báo fallback */}
                  {diagnosisSource === 'ai-unavailable' && (
                    <div className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3.5 mb-5">
                      <AlertTriangle size={16} className="text-amber-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-amber-800 mb-0.5">
                          Dữ liệu chẩn đoán không hợp lệ
                        </p>
                        <p className="text-xs text-amber-700 leading-relaxed">
                          Dịch vụ chẩn đoán AI đang quá tải hoặc phản hồi chậm. Vui lòng thử lại sau vài phút.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Summary Box */}
                  <div className={`border rounded-xl p-5 ${diagnosisSource === 'ai-unavailable' ? 'bg-slate-50/70 border-slate-200' : 'bg-amber-50/70 border-amber-200/60'}`}>
                    <div className="flex items-start gap-3 mb-4">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${diagnosisSource === 'ai-unavailable' ? 'bg-slate-200' : 'bg-amber-100'}`}>
                        <AlertTriangle size={18} className={diagnosisSource === 'ai-unavailable' ? 'text-slate-500' : 'text-amber-600'} />
                      </div>
                      <div className="flex-1">
                        <p className={`text-sm font-bold mb-0.5 ${diagnosisSource === 'ai-unavailable' ? 'text-slate-800' : 'text-amber-900'}`}>
                          {diagnosisResult.status}
                        </p>
                        <p className={`text-xs ${diagnosisSource === 'ai-unavailable' ? 'text-slate-600' : 'text-amber-700/80'}`}>
                          {diagnosisResult.mainDiagnosis}
                        </p>
                      </div>
                    </div>

                    {diagnosisSource !== 'ai-unavailable' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="bg-white/60 rounded-lg p-3 text-center border border-amber-100/80">
                        <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1">Nguyên nhân</p>
                        <p className="text-xs font-semibold text-amber-800 leading-tight">{diagnosisResult.possibleCause || '—'}</p>
                      </div>
                      <div className="bg-white/60 rounded-lg p-3 text-center border border-amber-100/80">
                        <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1">Mức độ</p>
                        <div className="flex justify-center">
                          <SeverityBadge severity={diagnosisResult.severity} />
                        </div>
                      </div>
                      <div className="bg-white/60 rounded-lg p-3 text-center border border-amber-100/80">
                        <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1">Độ tin cậy</p>
                        <p className="text-lg font-black text-emerald-700">{diagnosisResult.confidence}%</p>
                      </div>
                    </div>
                    )}
                  </div>

                  {/* 3 Khả năng nghi ngờ */}
                  {diagnosisResult.diseaseCandidates?.length > 0 && diagnosisSource !== 'ai-unavailable' && (
                    <div className="bg-slate-50/50 border border-slate-100 rounded-xl p-5">
                      <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center">
                        <Bug size={15} className="mr-2 text-rose-400" />
                        3 khả năng nghi ngờ
                      </h3>
                      <div className="space-y-3">
                        {diagnosisResult.diseaseCandidates.map((c, idx) => (
                          <div key={idx} className="bg-white rounded-lg border border-slate-100 p-3">
                            <div className="flex items-center justify-between mb-1.5">
                              <span className="text-sm font-semibold text-slate-800">{c.name}</span>
                              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">{c.confidence}%</span>
                            </div>
                            <ConfidenceBar value={c.confidence} />
                            {c.reason && (
                              <p className="text-xs text-slate-500 mt-1.5">{c.reason}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Nhận định */}
                  {diagnosisResult.observations?.length > 0 && (
                    <div className="bg-slate-50/50 border border-slate-100 rounded-xl p-5">
                      <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center">
                        <Lightbulb size={15} className="mr-2 text-amber-500" />
                        Nhận định
                      </h3>
                      <ul className="space-y-2.5">
                        {diagnosisResult.observations.map((obs, idx) => (
                          <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                            <div className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-2 shrink-0" />
                            {obs}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Gợi ý xử lý */}
                  {diagnosisResult.recommendations?.length > 0 && (
                    <div className="bg-emerald-50/40 border border-emerald-100 rounded-xl p-5">
                      <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center">
                        <ShieldCheck size={15} className="mr-2 text-emerald-600" />
                        Gợi ý xử lý
                      </h3>
                      <ul className="space-y-2.5">
                        {diagnosisResult.recommendations.map((rec, idx) => (
                          <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                            <CheckCircle2 size={14} className="text-emerald-500 mt-0.5 shrink-0" />
                            {rec}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Phòng ngừa */}
                  {diagnosisResult.preventionTips?.length > 0 && (
                    <div className="bg-sky-50/40 border border-sky-100 rounded-xl p-5">
                      <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center">
                        <Sparkles size={15} className="mr-2 text-sky-500" />
                        Phòng ngừa
                      </h3>
                      <ul className="space-y-2">
                        {diagnosisResult.preventionTips.map((tip, idx) => (
                          <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                            <div className="w-1.5 h-1.5 rounded-full bg-sky-400 mt-2 shrink-0" />
                            {tip}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Khi nào hỏi chuyên gia */}
                  {diagnosisResult.whenToAskExpert && (
                    <div className="bg-violet-50/50 border border-violet-100 rounded-xl px-5 py-3.5 flex items-start gap-3">
                      <AlertCircle size={15} className="text-violet-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-violet-800 mb-0.5">Khi nào cần hỏi chuyên gia?</p>
                        <p className="text-xs text-violet-700">{diagnosisResult.whenToAskExpert}</p>
                      </div>
                    </div>
                  )}

                  {/* Disclaimer */}
                  <div className="bg-sky-50/60 border border-sky-200/60 rounded-xl px-5 py-3.5 flex items-start gap-3">
                    <Info size={16} className="text-sky-600 shrink-0 mt-0.5" />
                    <p className="text-xs text-sky-800 font-medium leading-relaxed">
                      {diagnosisResult.disclaimer || 'Kết quả chỉ mang tính tham khảo, không thay thế tư vấn chuyên gia nông nghiệp.'}
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── LỊCH SỬ CHẨN ĐOÁN ──────────────────────────────────────────────── */}
      <div id="history-section" className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/30 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800 flex items-center">
            <Clock size={16} className="mr-2 text-slate-500" />
            Lịch sử chẩn đoán gần đây
          </h2>
          <button
            onClick={() => fetchHistory()}
            disabled={historyLoading}
            className="text-xs text-emerald-600 hover:text-emerald-800 font-medium flex items-center gap-1"
          >
            {historyLoading ? <Loader2 size={12} className="animate-spin" /> : null}
            {historyState.status === 'error' ? 'Thử lại' : 'Làm mới'}
          </button>
        </div>

        {/* Loading */}
        {historyLoading && (
          <div role="status" className="p-8 space-y-3">
            <span className="sr-only">Đang tải lịch sử chẩn đoán...</span>
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 bg-slate-100 rounded-xl animate-pulse" />
            ))}
          </div>
        )}

        {historyState.status === 'error' && (
          <div role="alert" className="flex flex-col items-center gap-2 px-6 py-12 text-center text-sm text-rose-700">
            <AlertCircle size={20} />
            <p>{historyState.message}</p>
          </div>
        )}

        {/* Empty */}
        {historyState.status === 'ready' && history.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-3">
              <History size={20} className="text-slate-300" />
            </div>
            <p className="text-sm text-slate-500">Chưa có lịch sử chẩn đoán nào.</p>
            <p className="text-xs text-slate-400 mt-1">Thực hiện chẩn đoán đầu tiên để xem lịch sử</p>
          </div>
        )}

        {/* Table */}
        {!historyLoading && history.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Ảnh</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Ngày</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Khu canh tác</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Loại cây</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Kết quả</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Mức độ</th>
                  <th className="text-center px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Tin cậy</th>
                  <th className="text-center px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((item) => (
                  <tr key={item._id} className="hover:bg-emerald-50/30 transition-colors">
                    {/* Thumbnail */}
                    <td className="px-6 py-4">
                      <div className="relative w-10 h-10 rounded-lg overflow-hidden border border-slate-200 shrink-0 bg-slate-50">
                        {item.images?.[0]?.url || item.image?.url ? (
                          <>
                            <img
                              src={item.images?.[0]?.url || item.image.url}
                              alt="Ảnh chẩn đoán"
                              className="w-full h-full object-cover"
                            />
                            {(item.images?.length > 1) && (
                              <div className="absolute inset-0 bg-slate-900/40 flex items-center justify-center">
                                <span className="text-[9px] font-bold text-white shadow-sm">
                                  +{item.images.length - 1}
                                </span>
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-emerald-200 via-green-300 to-lime-200 flex items-center justify-center">
                            <Leaf size={14} className="text-white/80" />
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-700 font-medium whitespace-nowrap">
                      {formatDate(item.createdAt)}
                    </td>
                    <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                      {item.cultivationArea?.name || '—'}
                    </td>
                    <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                      {cropCodeToLabel(item.cropType) || '—'}
                    </td>
                    <td className="px-6 py-4 text-slate-700 font-medium max-w-[180px]">
                      <span className="line-clamp-2">
                        {item.source === 'ai-unavailable' ? (
                          <span className="text-slate-500 italic text-xs">Dữ liệu chẩn đoán không hợp lệ</span>
                        ) : (
                          item.result?.mainDiagnosis || item.mainDiagnosis || '—'
                        )}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {item.source === 'ai-unavailable' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold tracking-wider bg-slate-100 text-slate-500 border border-slate-200">
                          Chưa chẩn đoán
                        </span>
                      ) : (
                        <SeverityBadge severity={item.result?.severity} />
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-sm font-bold text-slate-700">
                        {item.source === 'ai-unavailable' ? '—' : (item.result?.confidence != null ? `${item.result.confidence}%` : '—')}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => openModal(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/60 rounded-lg hover:bg-emerald-100 transition-colors"
                        >
                          <Eye size={13} />
                          Xem chi tiết
                        </button>
                        <button
                          onClick={() => handleDelete(item._id)}
                          disabled={isDeleting}
                          className="inline-flex items-center p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors disabled:opacity-50"
                          title="Xóa lịch sử"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {historyState.status !== 'error' && historyState.total > HISTORY_LIMIT && (
          <div className="px-6 border-t border-slate-100">
            <CultivationPagination
              total={historyState.total}
              page={historyState.page}
              perPage={HISTORY_LIMIT}
              totalPages={Math.ceil(historyState.total / HISTORY_LIMIT)}
              itemLabel="lần chẩn đoán"
              onPageChange={fetchHistory}
              disabled={historyLoading}
            />
          </div>
        )}

        {/* Footer */}
        {!historyLoading && history.length > 0 && (
          <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50/30 flex justify-center">
            <button
              onClick={() => fetchHistory()}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:text-emerald-800 transition-colors"
            >
              Làm mới lịch sử
              <ChevronRight size={15} />
            </button>
          </div>
        )}
      </div>

      {/* ── MODAL CHI TIẾT ───────────────────────────────────────────────────── */}
      {isModalOpen && selectedDiagnosis && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                  <Microscope size={20} className="text-emerald-600" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800">Chi tiết chẩn đoán</h3>
                  <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                    <Calendar size={12} />
                    {formatDate(selectedDiagnosis.createdAt)}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDelete(selectedDiagnosis._id)}
                  disabled={isDeleting}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors"
                >
                  <Trash2 size={14} />
                  Xóa
                </button>
                <button
                  onClick={closeModal}
                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-6 bg-slate-50/30">
              
              {/* Thông tin chung */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white p-3 rounded-xl border border-slate-200/60 shadow-sm">
                  <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Nguồn kết quả</p>
                  <div className="flex items-center gap-1.5">
                    {selectedDiagnosis.source === 'ai-vision' ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-700">
                        ✦ AI Vision
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-600">
                        ⚡ AI không khả dụng
                      </span>
                    )}
                  </div>
                </div>
                <div className="bg-white p-3 rounded-xl border border-slate-200/60 shadow-sm">
                  <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Loại cây</p>
                  <p className="text-sm font-semibold text-slate-700">{cropCodeToLabel(selectedDiagnosis.cropType) || '—'}</p>
                </div>
                <div className="bg-white p-3 rounded-xl border border-slate-200/60 shadow-sm">
                  <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Khu canh tác</p>
                  <p className="text-sm font-semibold text-slate-700">{selectedDiagnosis.cultivationArea?.name || 'Không xác định'}</p>
                </div>
                <div className="bg-white p-3 rounded-xl border border-slate-200/60 shadow-sm">
                  <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Số lượng ảnh</p>
                  <p className="text-sm font-semibold text-slate-700">
                    {selectedDiagnosis.images?.length || (selectedDiagnosis.image ? 1 : 0)} ảnh
                  </p>
                </div>
              </div>

              {/* Hình ảnh */}
              {selectedDiagnosis.images?.length > 0 || selectedDiagnosis.image ? (
                <div>
                  <h4 className="text-xs font-bold text-slate-700 mb-3 flex items-center gap-1.5">
                    <Camera size={14} className="text-slate-400" />
                    Ảnh đã phân tích
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {(selectedDiagnosis.images?.length > 0 ? selectedDiagnosis.images : [selectedDiagnosis.image]).map((img, idx) => (
                      <a key={idx} href={img.url} target="_blank" rel="noopener noreferrer" className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 shadow-sm block group bg-slate-100">
                        <img src={img.url} alt={`Preview ${idx}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                          <Eye size={20} className="text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-md" />
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Chi tiết AI */}
              {selectedDiagnosis.source === 'ai-unavailable' ? (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-5">
                  <div className="flex items-start gap-3">
                    <AlertTriangle size={20} className="text-amber-500 mt-0.5 shrink-0" />
                    <div>
                      <h4 className="text-sm font-bold text-amber-800 mb-1">AI Vision chưa thể chẩn đoán chính xác ảnh này</h4>
                      <p className="text-xs text-amber-700 leading-relaxed">
                        Dữ liệu lịch sử không hợp lệ hoặc không phải kết quả AI thành công. Vui lòng phân tích lại.
                      </p>
                      <ul className="mt-3 space-y-1 text-xs text-amber-700 list-disc list-inside">
                        <li>Hãy thử lại sau ít phút.</li>
                        <li>Đảm bảo ảnh chụp rõ nét, đủ sáng, tập trung vào vùng bệnh.</li>
                        <li>Nên chụp nhiều góc độ (tối đa 3 ảnh).</li>
                      </ul>
                    </div>
                  </div>
                </div>
              ) : selectedDiagnosis.result ? (
                <div className="space-y-4">
                  <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Chẩn đoán chính</p>
                        <h4 className="text-lg font-bold text-emerald-800">
                          {selectedDiagnosis.result.mainDiagnosis || 'Không đủ dữ liệu để kết luận'}
                        </h4>
                      </div>
                      <SeverityBadge severity={selectedDiagnosis.result.severity} />
                    </div>
                    {selectedDiagnosis.result.possibleCause && (
                      <p className="text-sm text-slate-600 border-l-2 border-emerald-200 pl-3">
                        <span className="font-semibold text-slate-700">Nguyên nhân: </span>
                        {selectedDiagnosis.result.possibleCause}
                      </p>
                    )}
                  </div>

                  {selectedDiagnosis.result.diseaseCandidates?.length > 0 && (
                    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                      <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-3">Các khả năng nghi ngờ</p>
                      <div className="space-y-3">
                        {selectedDiagnosis.result.diseaseCandidates.map((cand, idx) => (
                          <div key={idx} className="flex flex-col gap-1">
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-semibold text-slate-700">{cand.name}</span>
                              <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">{cand.confidence}%</span>
                            </div>
                            <span className="text-xs text-slate-500">{cand.reason}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {selectedDiagnosis.result.recommendations?.length > 0 && (
                      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                        <p className="text-[10px] uppercase font-bold text-emerald-600 tracking-wider mb-3 flex items-center gap-1.5">
                          <CheckCircle2 size={14} /> Gợi ý xử lý
                        </p>
                        <ul className="space-y-2">
                          {selectedDiagnosis.result.recommendations.map((rec, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-sm text-slate-600">
                              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-2 shrink-0" />
                              {rec}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {selectedDiagnosis.result.preventionTips?.length > 0 && (
                      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                        <p className="text-[10px] uppercase font-bold text-sky-600 tracking-wider mb-3 flex items-center gap-1.5">
                          <Sparkles size={14} /> Phòng ngừa
                        </p>
                        <ul className="space-y-2">
                          {selectedDiagnosis.result.preventionTips.map((tip, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-sm text-slate-600">
                              <div className="w-1.5 h-1.5 rounded-full bg-sky-400 mt-2 shrink-0" />
                              {tip}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {selectedDiagnosis.result.whenToAskExpert && (
                    <div className="bg-violet-50/50 border border-violet-100 rounded-xl p-4 flex gap-3">
                      <AlertCircle size={18} className="text-violet-500 shrink-0" />
                      <div>
                        <p className="text-xs font-bold text-violet-800 mb-1">Khi nào cần hỏi chuyên gia?</p>
                        <p className="text-xs text-violet-700 leading-relaxed">{selectedDiagnosis.result.whenToAskExpert}</p>
                      </div>
                    </div>
                  )}
                  
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex gap-3">
                    <Info size={16} className="text-slate-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-slate-500 leading-relaxed italic">
                      {selectedDiagnosis.result.disclaimer || 'Kết quả chỉ mang tính tham khảo, không thay thế tư vấn chuyên gia nông nghiệp.'}
                    </p>
                  </div>
                </div>
              ) : null}

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
