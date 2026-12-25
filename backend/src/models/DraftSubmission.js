import mongoose from 'mongoose';

// The built-in unique _id is the durable claim; no TTL may silently forget a submitted draft.
const schema = new mongoose.Schema({
  _id: { type: String, required: true },
  user: { type: mongoose.Schema.Types.ObjectId, required: true },
  area: { type: mongoose.Schema.Types.ObjectId }, // Optional for claims created before reconciliation.
  kind: { type: String, required: true, enum: ['EXPENSE', 'HARVEST', 'FARMING_LOG', 'AREA', 'SEASON'] },
  recordId: { type: mongoose.Schema.Types.ObjectId, required: true },
  requestHash: { type: String, required: true },
  owner: { type: String, required: true },
  state: { type: String, required: true, enum: ['processing', 'retryable'] },
}, { collection: 'draftsubmissions', timestamps: true, versionKey: false, strict: 'throw' });

export default mongoose.model('DraftSubmission', schema);
