import { createHash } from 'node:crypto';
import DraftSubmission from '../models/DraftSubmission.js';
import CultivationArea from '../models/CultivationArea.js';

const validKey = key => /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(key);

// Observation only: absence during an in-flight/abandoned write is not proof of failure.
export function draftSubmissionStatus(Model, kind) {
  return async (req, res, next) => {
    try {
      const { cultivationAreaId, submissionKey } = req.params;
      res.set('Cache-Control', 'no-store');
      if (!/^[a-f0-9]{24}$/i.test(cultivationAreaId) || !validKey(submissionKey)) {
        return res.status(400).json({ success: false, message: 'Mã đối soát không hợp lệ.' });
      }
      const missing = () => res.status(404).json({ success: false,
        message: 'Không tìm thấy lượt gửi thuộc khu và tài khoản này. Không thể kết luận đã lưu hay chưa; giữ nháp để đối soát.' });
      const area = await CultivationArea.exists({ _id: cultivationAreaId, user: req.user._id });
      if (!area) return missing();
      const id = createHash('sha256').update(String(req.user._id) + '|' + kind + '|' + submissionKey.toLowerCase()).digest('hex');
      const claim = await DraftSubmission.findById(id).lean();
      if (!claim || (claim.area && String(claim.area) !== cultivationAreaId)) return missing();
      const record = await Model.findOne({ _id: claim.recordId, user: req.user._id }).select('_id cultivationArea').lean();
      if (!claim.area && !record) return missing(); // Legacy claim cannot prove its area.
      if (record && String(record.cultivationArea) !== cultivationAreaId) return missing();
      const saved = !!record, retryable = claim.state === 'retryable';
      const status = saved ? 'saved' : retryable ? 'not_saved_retryable' : 'unknown';
      const message = saved
        ? `Đã lưu bản ghi ${record._id}. Nháp được giữ để đối chiếu; gửi lại cùng nội dung và mã sẽ nhận bản ghi này. Nội dung đã sửa phải được đối chiếu trước khi tạo nháp mới.`
        : retryable
          ? 'Chưa lưu bản ghi; lượt trước đã kết thúc lỗi và được xác nhận cho phép thử lại cùng mã. Nháp vẫn được giữ.'
          : 'Chưa thấy bản ghi tại thời điểm kiểm tra; kết quả vẫn chưa xác định. Giữ nháp và mã gửi. Cần người quản trị đối soát tiến trình, database và ảnh trước khi cho gửi lại; không tự mở claim theo thời gian.';
      return res.status(200).json({ success: true, message, data: {
        status, recordObserved: saved, recordId: String(claim.recordId), checkedAt: new Date().toISOString(),
      } });
    } catch (error) { return next(error); }
  };
}
