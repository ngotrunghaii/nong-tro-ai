import mongoose from 'mongoose';

const DiseaseCandidateSchema = new mongoose.Schema(
  {
    name: String,
    confidence: Number,
    reason: String,
  },
  { _id: false }
);

const AiDiagnosisSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    cultivationArea: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CultivationArea',
    },
    cropType: {
      type: String,
      required: true,
    },
    symptomDescription: {
      type: String,
    },
    image: {
      url: String,
      publicId: String,
      originalName: String,
      size: Number,
      mimeType: String,
    },
    images: [
      {
        url: String,
        publicId: String,
        originalName: String,
        size: Number,
        mimeType: String,
      }
    ],
    result: {
      status: String,
      severity: {
        type: String,
        enum: ['low', 'medium', 'high'],
      },
      mainDiagnosis: String,
      possibleCause: String,
      confidence: Number,
      diseaseCandidates: [DiseaseCandidateSchema],
      observations: [String],
      recommendations: [String],
      preventionTips: [String],
      whenToAskExpert: String,
      disclaimer: String,
    },
    aiProvider: {
      type: String,
      default: 'gemini',
    },
    aiModel: {
      type: String,
    },
    source: {
      type: String,
      enum: ['ai-vision', 'rule-based-fallback', 'ai-unavailable'],
      default: 'ai-vision',
    },
    rawAiResponse: {
      type: mongoose.Schema.Types.Mixed,
    },
    archivedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

const AiDiagnosis = mongoose.model('AiDiagnosis', AiDiagnosisSchema);

export default AiDiagnosis;
