import { createHash, randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import DraftSubmission from '../models/DraftSubmission.js';

const hash = value => createHash('sha256').update(value).digest('hex');
const canonical = value => Array.isArray(value) ? value.map(canonical)
  : value && typeof value === 'object'
    ? Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])])) : value;
const fingerprint = req => hash(JSON.stringify(canonical({
  area: req.params.cultivationAreaId, body: req.body,
  files: (req.files || (req.file ? [req.file] : [])).map(file => ({
    field: file.fieldname, name: file.originalname, type: file.mimetype,
    size: file.size, digest: hash(file.buffer),
  })),
})));
// Areas and seasons are sent from a form without a stored draft.
const CONFLICT_TEXT = {
  pending: 'Lần gửi trước vẫn đang được xử lý hoặc chưa rõ kết quả. Hãy đợi một lát rồi kiểm tra danh sách trước khi lưu lại.',
  changed: 'Lần gửi trước có nội dung khác và có thể đã được lưu. Hãy kiểm tra danh sách; nếu vẫn muốn tạo thêm, hãy bấm lưu lần nữa.',
};
const conflict = (res, pending, kind) => res.status(409).json({
  success: false, code: pending ? 'DRAFT_SUBMISSION_PENDING' : 'DRAFT_SUBMISSION_CONFLICT',
  message: ['AREA', 'SEASON'].includes(kind) ? CONFLICT_TEXT[pending ? 'pending' : 'changed']
    : pending ? 'Kết quả gửi bản nháp chưa xác định. Giữ nháp và mã gửi để đối soát; không tạo nháp mới để gửi lại.'
    : 'Mã gửi này đã gắn với nội dung hoặc khu khác. Không trả kết quả cũ cho nội dung mới; hãy đối soát lượt gửi trước khi tạo nháp mới.',
});

// A database claim precedes controller side effects, including Cloudinary uploads.
// The allocated record _id also protects a retry if the insert acknowledgement is lost.
export function withDraftCreation(Model, kind, controller) {
  return async (req, res, next) => {
    const key = req.get('Idempotency-Key');
    if (key === undefined) return controller(req, res, next);
    if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(key)) {
      return res.status(400).json({ success: false, message: 'Idempotency-Key phải là UUID v4.' });
    }
    if (kind !== 'AREA' && !/^[a-f0-9]{24}$/i.test(req.params.cultivationAreaId)) return res.status(400).json({ success: false, message: 'Invalid resource ID.' });
    let claim, ownsClaim = false, controllerError;
    try {
      const id = hash(String(req.user._id) + '|' + kind + '|' + key.toLowerCase());
      const requestHash = fingerprint(req), owner = randomUUID();
      claim = await DraftSubmission.findById(id);
      if (!claim) {
        try {
          claim = await DraftSubmission.create({ _id: id, user: req.user._id, area: req.params.cultivationAreaId, kind,
            recordId: new mongoose.Types.ObjectId(), requestHash, owner, state: 'processing' });
          ownsClaim = true;
        } catch (error) {
          if (error.code !== 11000) throw error;
          claim = await DraftSubmission.findById(id);
        }
      }
      if (!claim) return conflict(res, true, kind);
      const existing = await Model.findOne({ _id: claim.recordId, user: req.user._id });
      if (existing) {
        if (claim.requestHash !== requestHash) return conflict(res, false, kind);
        return res.status(201).json({ success: true, message: ['AREA', 'SEASON'].includes(kind) ? 'Dữ liệu đã được lưu từ lần gửi trước.' : 'Bản nháp đã được lưu.', data: existing.toJSON() });
      }
      if (!ownsClaim) {
        if (claim.state !== 'retryable') return conflict(res, claim.requestHash === requestHash, kind);
        claim = await DraftSubmission.findOneAndUpdate({ _id: id, state: 'retryable' },
          { $set: { state: 'processing', owner, requestHash, area: req.params.cultivationAreaId } }, { returnDocument: 'after' });
        if (!claim) return conflict(res, true, kind);
        ownsClaim = true;
      }
      req.draftSubmission = { recordId: claim.recordId };
      await controller(req, res, error => { controllerError = error; });
    } catch (error) {
      controllerError = error;
    } finally {
      if (ownsClaim) {
        try {
          // Never release an uncertain claim. A committed record is authoritative on replay.
          const committed = await Model.exists({ _id: claim.recordId, user: req.user._id });
          if (!committed) await DraftSubmission.updateOne({ _id: claim._id, owner: claim.owner },
            { $set: { state: 'retryable' } });
        } catch {
          // Leave processing in place on an unknown DB outcome, rather than risk a second upload.
        }
      }
    }
    if (controllerError) return next(controllerError);
  };
}
