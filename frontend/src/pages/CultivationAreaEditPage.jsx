import { reportDateInputValidity } from '../utils/dateInput';
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronRight,
  Lightbulb,
  Map,
  Save,
} from 'lucide-react';

import CultivationAreaForm from '../components/cultivation/CultivationAreaForm';
import { imageRequestConfig } from '../utils/imageRequest';
import CultivationImageUpload from '../components/cultivation/CultivationImageUpload';
import CultivationFormSummary from '../components/cultivation/CultivationFormSummary';
import apiClient from '../services/apiClient';
import { useAuth } from '../contexts/AuthContext';
import { authStorage } from '../utils/authStorage';
import { cropCodeToLabel, cropLabelToCode } from '../utils/cropTypes';
import { isAreaSizeTooLarge, AREA_SIZE_TOO_LARGE } from '../utils/formatUtils';
import RecordConflictNotice from '../components/ui/RecordConflictNotice';
import { isRecordConflict, isUnconfirmedSave, reconcileSave, reloadErrorMessage, RECORD_GONE_MESSAGE } from '../utils/recordConflict';

function validate(data) {
  const errs = {};
  if (!data.name || !String(data.name).trim()) errs.name = 'Tên khu canh tác là bắt buộc';
  if (!data.cropType || !String(data.cropType).trim()) {
    errs.cropType = 'Loại cây trồng là bắt buộc';
  } else if (!cropLabelToCode(data.cropType)) {
    errs.cropType = 'Loại cây trồng chưa được hỗ trợ (vui lòng chọn từ danh sách)';
  }

  if (!data.areaSize || Number(data.areaSize) <= 0) errs.areaSize = 'Diện tích phải lớn hơn 0';
  else if (isAreaSizeTooLarge(data.areaSize, data.areaUnit)) errs.areaSize = AREA_SIZE_TOO_LARGE;
  const hasGPS = data.latitude !== '' && data.latitude !== null && data.latitude !== undefined && 
                 data.longitude !== '' && data.longitude !== null && data.longitude !== undefined;

  if (!data.location || !String(data.location).trim()) {
    if (!hasGPS) {
      errs.location = 'Địa điểm là bắt buộc';
    }
  }
  if (!data.currentStage) errs.currentStage = 'Giai đoạn hiện tại là bắt buộc';

  if (data.startDate) {
    const startDateObj = new Date(data.startDate);
    const startYear = startDateObj.getFullYear();
    if (isNaN(startDateObj.getTime()) || startYear < 1970 || startYear > 2100) {
      errs.startDate = 'Năm bắt đầu không hợp lệ (hợp lệ từ 1970 đến 2100)';
    }
  }

  if (data.expectedHarvestDate) {
    const harvestDateObj = new Date(data.expectedHarvestDate);
    const harvestYear = harvestDateObj.getFullYear();
    if (isNaN(harvestDateObj.getTime()) || harvestYear < 1970 || harvestYear > 2100) {
      errs.expectedHarvestDate = 'Năm dự kiến thu hoạch không hợp lệ (hợp lệ từ 1970 đến 2100)';
    }
  }

  if (data.startDate && data.expectedHarvestDate && !errs.startDate && !errs.expectedHarvestDate) {
    if (new Date(data.expectedHarvestDate) < new Date(data.startDate)) {
      errs.expectedHarvestDate = 'Ngày dự kiến thu hoạch không được nhỏ hơn ngày bắt đầu';
    }
  }

  const hasLat = data.latitude !== '' && data.latitude !== null && data.latitude !== undefined;
  const hasLng = data.longitude !== '' && data.longitude !== null && data.longitude !== undefined;
  if ((hasLat && !hasLng) || (!hasLat && hasLng)) {
    if (!hasLat) errs.latitude = 'Tọa độ vĩ độ và kinh độ phải được cung cấp cùng nhau';
    if (!hasLng) errs.longitude = 'Tọa độ vĩ độ và kinh độ phải được cung cấp cùng nhau';
  }
  if (hasLat) {
    const lat = Number(data.latitude);
    if (isNaN(lat) || lat < -90 || lat > 90) errs.latitude = 'Vĩ độ phải từ -90 đến 90';
  }
  if (hasLng) {
    const lng = Number(data.longitude);
    if (isNaN(lng) || lng < -180 || lng > 180) errs.longitude = 'Kinh độ phải từ -180 đến 180';
  }

  return errs;
}

/* ── Tips panel ── */
const TIPS = [
  'Cập nhật thông tin khi khu canh tác thay đổi vụ mùa',
  'Bấm "Dùng vị trí hiện tại" để tự động lấy lại tọa độ chuẩn cho khu vườn',
  'Giai đoạn cây trồng cần được cập nhật theo thực tế sinh trưởng',
  'Lưu ý: Bạn có thể cập nhật lại thông tin bất cứ lúc nào',
];

const areaToForm = (area) => {
  let lat = '';
  let lng = '';
  if (area.latitude != null) lat = area.latitude;
  else if (area.coordinates && area.coordinates.lat != null) lat = area.coordinates.lat;

  if (area.longitude != null) lng = area.longitude;
  else if (area.coordinates && area.coordinates.lng != null) lng = area.coordinates.lng;

  return {
    name: area.name || '',
    cropType: cropCodeToLabel(area.cropType) || '',
    areaSize: area.areaSize || '',
    areaUnit: area.areaUnit || 'ha',
    plantCount: area.plantCount || '',
    location: area.location || '',
    latitude: lat,
    longitude: lng,
    currentStage: area.currentStage || '',
    startDate: area.startDate ? area.startDate.substring(0, 10) : '',
    expectedHarvestDate: area.expectedHarvestDate ? area.expectedHarvestDate.substring(0, 10) : '',
    waterSource: area.waterSource || '',
    farmingMethod: area.farmingMethod || '',
    note: area.note || '',
    imageFile: null,
    removeImage: false,
    version: area.version ?? 0,
  };
};

export default function CultivationAreaEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, token, sessionRevision } = useAuth();
  const currentUserId = user?._id || user?.id;

  const submittingRef = useRef(false);
  const submitSeqRef = useRef(0);
  const fetchDetailSeqRef = useRef(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const [formData, setFormData] = useState(null);
  const [existingImageUrl, setExistingImageUrl] = useState(null);
  
  const [isLoading, setIsLoading] = useState(true);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [apiError, setApiError] = useState(null);
  const [conflict, setConflict] = useState(null);

  // When session/user changes, invalidate pending requests and reset submitting lock
  useEffect(() => {
    submitSeqRef.current++;
    submittingRef.current = false;
    setIsSubmitting(false);
    setApiError(null);
    setConflict(null);
  }, [sessionRevision, token, currentUserId]);

  const fillForm = (area) => {
    setFormData(areaToForm(area));
    if (area.image?.secureUrl) {
      setExistingImageUrl(area.image.secureUrl);
    } else {
      setExistingImageUrl(null);
    }
  };

  /* ── Fetch Data ── */
  useEffect(() => {
    if (!id) return;
    const expectedId = String(id);
    const seq = ++fetchDetailSeqRef.current;
    const reqToken = authStorage.getToken();
    const reqRev = authStorage.getRevision();
    const reqUser = authStorage.getUser();
    const reqUserId = reqUser?._id || reqUser?.id;

    const isCurrentDetailFetch = () => {
      if (!isMountedRef.current) return false;
      if (seq !== fetchDetailSeqRef.current) return false;
      if (String(id) !== expectedId) return false;
      const curToken = authStorage.getToken();
      const curRev = authStorage.getRevision();
      const curUser = authStorage.getUser();
      const curUserId = curUser?._id || curUser?.id;
      return (curToken === reqToken && curRev === reqRev && curUserId === reqUserId);
    };

    const fetchData = async () => {
      setIsLoading(true);
      setApiError(null);
      setConflict(null);
      try {
        const response = await apiClient.get(`/cultivation-areas/${id}`);
        if (!isCurrentDetailFetch()) return;
        const area = response.data?.data;
        if (!area) return;
        
        fillForm(area);

      } catch (error) {
        if (!isCurrentDetailFetch()) return;
        if (error.response?.status === 401) {
          setApiError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
        } else if (error.response?.status === 404) {
          setApiError('Không tìm thấy khu canh tác.');
        } else {
          setApiError('Không thể tải chi tiết khu canh tác. Vui lòng thử lại.');
        }
      } finally {
        if (isCurrentDetailFetch()) {
          setIsLoading(false);
        }
      }
    };
    fetchData();
  }, [id, sessionRevision, token, currentUserId, loadAttempt]);

  /* ── Field change handler ── */
  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear lỗi khi người dùng bắt đầu sửa
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  /* ── Submit ── */
  const trackSubmit = () => {
    const seq = ++submitSeqRef.current;
    const reqToken = authStorage.getToken();
    const reqRev = authStorage.getRevision();
    const reqUser = authStorage.getUser();
    const reqUserId = reqUser?._id || reqUser?.id;
    return () => {
      if (!isMountedRef.current || seq !== submitSeqRef.current) return false;
      const currentUser = authStorage.getUser();
      return authStorage.getToken() === reqToken
        && authStorage.getRevision() === reqRev
        && (currentUser?._id || currentUser?.id) === reqUserId;
    };
  };

  // Replace the edited content with the server copy, only when the user asks for it.
  const handleReloadLatest = async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    const isCurrentSubmit = trackSubmit();
    const detailSeq = fetchDetailSeqRef.current;
    const isCurrentReload = () => isCurrentSubmit() && detailSeq === fetchDetailSeqRef.current;
    setApiError(null);
    const unconfirmed = Boolean(conflict?.unconfirmed);
    setConflict({ state: 'reloading', unconfirmed });
    try {
      const response = await apiClient.get(`/cultivation-areas/${id}`);
      if (!isCurrentReload()) return;
      const latest = response.data?.data;
      if (!latest || String(latest.id) !== String(id)) throw new Error('Invalid area response');
      if (latest.status === 'archived' || latest.archivedAt) {
        setConflict({ state: 'conflict', error: RECORD_GONE_MESSAGE });
        return;
      }
      if (unconfirmed) {
        const result = reconcileSave(formData, areaToForm(latest));
        if (result === 'saved') {
          alert('Cập nhật khu canh tác thành công.');
          navigate(`/cultivation-areas/${id}`);
        } else setConflict({ state: result });
        return;
      }
      fillForm(latest);
      setErrors({});
      setConflict({ state: 'reloaded' });
    } catch (error) {
      if (isCurrentReload()) setConflict({ state: 'conflict', unconfirmed, error: reloadErrorMessage(error) });
    } finally {
      if (isCurrentSubmit()) submittingRef.current = false;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current) return;
    if (!reportDateInputValidity(e.currentTarget)) return;
    setApiError(null);
    setConflict(null);
    const errs = validate(formData);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      // Scroll lên phần lỗi đầu tiên
      const firstErrField = Object.keys(errs)[0];
      document.getElementById(`field-${firstErrField}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    const isCurrentSubmit = trackSubmit();

    try {
      const formPayload = new FormData();
      formPayload.append('name', formData.name);
      formPayload.append('version', formData.version);
      const cropCode = cropLabelToCode(formData.cropType) || formData.cropType.trim();
      formPayload.append('cropType', cropCode);
      formPayload.append('areaSize', formData.areaSize);
      if (formData.areaUnit) formPayload.append('areaUnit', formData.areaUnit);
      
      if (formData.plantCount) {
        formPayload.append('plantCount', formData.plantCount);
      } else {
        formPayload.append('plantCount', '');
      }

      const hasGPS = formData.latitude !== '' && formData.latitude !== null && formData.latitude !== undefined && 
                     formData.longitude !== '' && formData.longitude !== null && formData.longitude !== undefined;

      let finalLocation = formData.location ? String(formData.location).trim() : '';
      if (!finalLocation && hasGPS) {
        finalLocation = `Vị trí GPS: ${formData.latitude}, ${formData.longitude}`;
      }
      formPayload.append('location', finalLocation);

      if (formData.latitude !== '' && formData.latitude !== null && formData.latitude !== undefined) {
        formPayload.append('latitude', Number(formData.latitude));
      } else {
        formPayload.append('latitude', ''); // to clear it
      }
      
      if (formData.longitude !== '' && formData.longitude !== null && formData.longitude !== undefined) {
        formPayload.append('longitude', Number(formData.longitude));
      } else {
        formPayload.append('longitude', ''); // to clear it
      }

      formPayload.append('currentStage', formData.currentStage);
      formPayload.append('startDate', formData.startDate || '');
      formPayload.append('expectedHarvestDate', formData.expectedHarvestDate || '');
      formPayload.append('waterSource', formData.waterSource || '');
      formPayload.append('farmingMethod', formData.farmingMethod || '');
      formPayload.append('note', formData.note || '');
      
      if (formData.imageFile) {
        formPayload.append('image', formData.imageFile);
      } else if (formData.removeImage) {
        formPayload.append('removeImage', 'true');
      }

      await apiClient.put(`/cultivation-areas/${id}`, formPayload, imageRequestConfig(formData.imageFile));

      if (!isCurrentSubmit()) return;

      submittingRef.current = false;
      setIsSubmitting(false);

      alert('Cập nhật khu canh tác thành công.');
      navigate(`/cultivation-areas/${id}`);
    } catch (error) {
      if (!isCurrentSubmit()) return;

      submittingRef.current = false;
      setIsSubmitting(false);
      const unconfirmed = isUnconfirmedSave(error);
      if (unconfirmed || isRecordConflict(error)) {
        setConflict({ state: 'conflict', unconfirmed });
        return;
      }
      console.error(error);
      if (error.response?.status === 401) {
        setApiError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      } else if (error.response?.status === 400) {
        setApiError(error.response.data?.message || 'Dữ liệu không hợp lệ.');
      } else {
        setApiError(error.response?.data?.message || 'Không thể cập nhật khu canh tác. Vui lòng thử lại.');
      }
    } finally {
      if (isCurrentSubmit()) {
        submittingRef.current = false;
        setIsSubmitting(false);
      }
    }
  };

  /* ── Cancel ── */
  const handleCancel = () => navigate(`/cultivation-areas/${id}`);

  if (isLoading) {
    return (
      <div className="flex flex-col justify-center items-center py-32 text-slate-400">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600 mb-4"></div>
        <span>Đang tải thông tin khu canh tác...</span>
      </div>
    );
  }

  if (apiError && !formData) {
    return (
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="mb-6 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm">
          {apiError}
        </div>
        <button
          type="button"
          onClick={() => setLoadAttempt(value => value + 1)}
          className="mr-3 px-5 py-2.5 bg-emerald-600 text-white text-sm font-semibold rounded-xl hover:bg-emerald-700 transition"
        >
          Thử lại
        </button>
        <button
          type="button"
          onClick={() => navigate('/cultivation-areas')}
          className="px-5 py-2.5 border border-slate-200 bg-white text-slate-700 text-sm font-semibold rounded-xl hover:bg-slate-50 transition"
        >
          Về danh sách
        </button>
      </div>
    );
  }

  if (!formData) return null;

  return (
    <div className="max-w-7xl mx-auto space-y-6">

      {/* ── Page Header ──────────────────────────────────────────── */}
      <div className="flex flex-col gap-1">
        {/* Breadcrumb */}
        <div className="flex items-center gap-1 text-xs text-slate-500 mb-1">
          <button
            type="button"
            onClick={() => navigate('/cultivation-areas')}
            className="hover:text-emerald-600 transition-colors"
          >
            Khu canh tác
          </button>
          <ChevronRight size={13} />
          <button
            type="button"
            onClick={() => navigate(`/cultivation-areas/${id}`)}
            className="hover:text-emerald-600 transition-colors"
          >
            Chi tiết
          </button>
          <ChevronRight size={13} />
          <span className="text-slate-700 font-medium">Chỉnh sửa</span>
        </div>

        {/* Title row */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleCancel}
            className="w-9 h-9 flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition shadow-sm shrink-0"
            title="Quay lại"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 leading-tight">
              Chỉnh sửa khu canh tác
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Cập nhật thông tin khu canh tác của bạn.
            </p>
          </div>
        </div>
      </div>

      {/* ── Main 2-column layout ─────────────────────────────────── */}
      <form onSubmit={handleSubmit} noValidate>
        {conflict && (
          <div className="mb-6">
            <RecordConflictNotice conflict={conflict} onReload={handleReloadLatest} />
          </div>
        )}
        {apiError && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm">
            {apiError}
          </div>
        )}
        <div className="flex flex-col lg:flex-row gap-6 items-start">

          {/* ── Left: Form (65–70%) ─────────────────────────────── */}
          <div className="flex-1 min-w-0 space-y-6">
            <CultivationAreaForm
              formData={formData}
              onChange={handleChange}
              errors={errors}
            />
          </div>

          {/* ── Right: Tips + Upload + Summary (30–35%) ─────────── */}
          <div className="w-full lg:w-80 xl:w-96 space-y-5 shrink-0">

            {/* Tips card */}
            <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <Lightbulb size={16} className="text-emerald-600" />
                <h3 className="text-sm font-bold text-emerald-800">Mẹo điền thông tin</h3>
              </div>
              <ul className="space-y-2">
                {TIPS.map((tip) => (
                  <li key={tip} className="flex items-start gap-2 text-sm text-emerald-700">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                    {tip}
                  </li>
                ))}
              </ul>
            </div>

            {/* Image upload card */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
              <h3 className="text-sm font-bold text-slate-800 mb-3">Ảnh khu canh tác</h3>
              <CultivationImageUpload
                value={formData.imageFile}
                existingImageUrl={existingImageUrl}
                onChange={(file) => handleChange('imageFile', file)}
                removeExisting={formData.removeImage}
                onRemoveExistingChange={(remove) => handleChange('removeImage', remove)}
              />
            </div>

            {/* Summary card */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
              <h3 className="text-sm font-bold text-slate-800 mb-4">Tóm tắt thông tin</h3>
              <CultivationFormSummary formData={formData} />
            </div>
          </div>
        </div>

        {/* ── Action bar ───────────────────────────────────────── */}
        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 sm:gap-3 pt-4 border-t border-slate-200">
          <button
            type="button"
            onClick={handleCancel}
            className="w-full sm:w-auto px-5 py-3 border border-slate-200 bg-white text-slate-700 text-sm font-bold rounded-xl hover:bg-slate-50 transition min-h-[44px] flex items-center justify-center"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={isSubmitting || conflict?.state === 'reloading'}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-bold rounded-xl shadow-xs transition min-h-[44px]"
          >
            <Save size={16} />
            {isSubmitting ? 'Đang lưu...' : 'Lưu thay đổi'}
          </button>
        </div>
      </form>

    </div>
  );
}
