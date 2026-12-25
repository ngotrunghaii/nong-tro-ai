import { reportDateInputValidity } from '../utils/dateInput';
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronRight,
  Lightbulb,
  Map,
  Save,
} from 'lucide-react';

import CultivationAreaForm from '../components/cultivation/CultivationAreaForm';
import { imageRequestConfig } from '../utils/imageRequest';
import { isUnconfirmedSave, UNCONFIRMED_CREATE_MESSAGE } from '../utils/recordConflict';
import CultivationImageUpload from '../components/cultivation/CultivationImageUpload';
import CultivationFormSummary from '../components/cultivation/CultivationFormSummary';
import apiClient from '../services/apiClient';
import useScrollToMessage from '../hooks/useScrollToMessage';
import { useAuth } from '../contexts/AuthContext';
import { authStorage } from '../utils/authStorage';
import { cropLabelToCode } from '../utils/cropTypes';
import { isAreaSizeTooLarge, AREA_SIZE_TOO_LARGE } from '../utils/formatUtils';

/* ── Initial state ── */
const INITIAL_FORM = {
  name: '',
  cropType: '',
  areaSize: '',
  areaUnit: 'ha',
  plantCount: '',
  location: '',
  currentStage: '',
  startDate: '',
  expectedHarvestDate: '',
  waterSource: '',
  farmingMethod: '',
  note: '',
  imageFile: null,
  latitude: '',
  longitude: '',
};

function validate(data) {
  const errs = {};
  if (!data.name.trim())         errs.name         = 'Tên khu canh tác là bắt buộc';
  if (!data.cropType.trim()) {
    errs.cropType = 'Loại cây trồng là bắt buộc';
  } else if (!cropLabelToCode(data.cropType)) {
    errs.cropType = 'Loại cây trồng chưa được hỗ trợ (vui lòng chọn từ danh sách)';
  }

  if (!data.areaSize) {
    errs.areaSize = 'Diện tích là bắt buộc';
  } else if (isNaN(Number(data.areaSize)) || Number(data.areaSize) <= 0) {
    errs.areaSize = 'Diện tích phải lớn hơn 0';
  } else if (isAreaSizeTooLarge(data.areaSize, data.areaUnit)) {
    errs.areaSize = AREA_SIZE_TOO_LARGE;
  }

  const hasGPS = data.latitude !== '' && data.latitude !== null && data.latitude !== undefined && 
                 data.longitude !== '' && data.longitude !== null && data.longitude !== undefined;

  if (!data.location.trim() && !hasGPS) {
    errs.location = 'Địa điểm là bắt buộc';
  }
  
  if (!data.currentStage)        errs.currentStage  = 'Giai đoạn hiện tại là bắt buộc';
  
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
  'Điền tên và loại cây trồng chính của khu vườn',
  'Nhập địa chỉ vườn dễ nhớ (Ấp, Xã, Huyện, Tỉnh)',
  'Bấm "Dùng vị trí hiện tại" để tự động nhận dự báo thời tiết và khuyến cáo canh tác chính xác',
  'Bạn có thể chỉnh sửa lại thông tin bất kỳ lúc nào',
];

export default function CultivationAreaCreatePage() {
  const navigate = useNavigate();
  const { user, token, sessionRevision } = useAuth();
  const currentUserId = user?._id || user?.id;

  const submittingRef = useRef(false);
  // One key per new area: sending the same save again returns the area that already exists.
  const creationKeyRef = useRef(null);
  const submitSeqRef = useRef(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);
  const errorRef = useScrollToMessage(apiError);

  // When session/user changes, invalidate in-flight requests and unlock submitting state
  useEffect(() => {
    submitSeqRef.current++;
    submittingRef.current = false;
    setIsSubmitting(false);
    setApiError(null);
  }, [sessionRevision, token, currentUserId]);

  /* ── Field change handler ── */
  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear lỗi khi người dùng bắt đầu sửa
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  /* ── Submit ── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current) return;
    if (!reportDateInputValidity(e.currentTarget)) return;
    setApiError(null);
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
    const seq = ++submitSeqRef.current;
    const reqToken = authStorage.getToken();
    const reqRev = authStorage.getRevision();
    const reqUser = authStorage.getUser();
    const reqUserId = reqUser?._id || reqUser?.id;

    const isCurrentSubmit = () => {
      if (!isMountedRef.current) return false;
      if (seq !== submitSeqRef.current) return false;
      const curToken = authStorage.getToken();
      const curRev = authStorage.getRevision();
      const curUser = authStorage.getUser();
      const curUserId = curUser?._id || curUser?.id;
      return (curToken === reqToken && curRev === reqRev && curUserId === reqUserId);
    };

    try {
      const formPayload = new FormData();
      formPayload.append('name', formData.name);
      const cropCode = cropLabelToCode(formData.cropType) || formData.cropType.trim();
      formPayload.append('cropType', cropCode);
      formPayload.append('areaSize', formData.areaSize);
      if (formData.areaUnit) formPayload.append('areaUnit', formData.areaUnit);
      if (formData.plantCount) formPayload.append('plantCount', formData.plantCount);

      const hasGPS = formData.latitude !== '' && formData.latitude !== null && formData.latitude !== undefined && 
                     formData.longitude !== '' && formData.longitude !== null && formData.longitude !== undefined;

      let finalLocation = formData.location.trim();
      if (!finalLocation && hasGPS) {
        finalLocation = `Vị trí GPS: ${formData.latitude}, ${formData.longitude}`;
      }
      formPayload.append('location', finalLocation);
      
      if (formData.latitude !== '' && formData.latitude !== null && formData.latitude !== undefined) {
        formPayload.append('latitude', Number(formData.latitude));
      }
      if (formData.longitude !== '' && formData.longitude !== null && formData.longitude !== undefined) {
        formPayload.append('longitude', Number(formData.longitude));
      }

      formPayload.append('currentStage', formData.currentStage);
      if (formData.startDate) formPayload.append('startDate', formData.startDate);
      if (formData.expectedHarvestDate) formPayload.append('expectedHarvestDate', formData.expectedHarvestDate);
      if (formData.waterSource) formPayload.append('waterSource', formData.waterSource);
      if (formData.farmingMethod) formPayload.append('farmingMethod', formData.farmingMethod);
      if (formData.note) formPayload.append('note', formData.note);
      
      if (formData.imageFile) {
        formPayload.append('image', formData.imageFile);
      }

      const config = imageRequestConfig(formData.imageFile);
      creationKeyRef.current ??= crypto.randomUUID();
      await apiClient.post('/cultivation-areas', formPayload, {
        ...config, headers: { ...config.headers, 'Idempotency-Key': creationKeyRef.current },
      });

      if (!isCurrentSubmit()) return;

      submittingRef.current = false;
      setIsSubmitting(false);

      alert('Tạo khu canh tác thành công.');
      navigate('/cultivation-areas');
    } catch (error) {
      if (!isCurrentSubmit()) return;

      submittingRef.current = false;
      setIsSubmitting(false);
      console.error(error);
      // The user has been told about the earlier save; the next press starts a separate one.
      if (error.response?.data?.code === 'DRAFT_SUBMISSION_CONFLICT') creationKeyRef.current = null;
      if (isUnconfirmedSave(error)) {
        setApiError(UNCONFIRMED_CREATE_MESSAGE);
      } else if (error.response?.status === 401) {
        setApiError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      } else if (error.response?.status === 400) {
        setApiError(error.response.data?.message || 'Dữ liệu không hợp lệ.');
      } else {
        setApiError(error.response?.data?.message || 'Không thể kết nối máy chủ. Vui lòng thử lại.');
      }
    }
  };

  /* ── Cancel ── */
  const handleCancel = () => navigate('/cultivation-areas');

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
          <span className="text-slate-700 font-medium">Thêm mới</span>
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
              Thêm khu canh tác mới
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Điền thông tin để quản lý khu canh tác hiệu quả hơn.
            </p>
          </div>
        </div>
      </div>

      {/* ── Main 2-column layout ─────────────────────────────────── */}
      <form onSubmit={handleSubmit} noValidate>
        {apiError && (
          <div ref={errorRef} role="alert" className="mb-6 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm">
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
                onChange={(file) => handleChange('imageFile', file)}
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
            disabled={isSubmitting}
            className="w-full sm:w-auto px-5 py-3 border border-slate-200 bg-white text-slate-700 text-sm font-bold rounded-xl hover:bg-slate-50 disabled:opacity-50 transition min-h-[44px] flex items-center justify-center"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-bold rounded-xl shadow-xs transition min-h-[44px]"
          >
            <Map size={16} />
            {isSubmitting ? 'Đang tạo...' : 'Tạo khu canh tác'}
          </button>
        </div>
      </form>

    </div>
  );
}
