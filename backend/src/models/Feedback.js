import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    category: {
      type: String,
      enum: ['TECHNICAL', 'ACCOUNT', 'WEATHER', 'AI_DIAGNOSIS', 'DATA', 'SUGGESTION', 'OTHER'],
      required: [true, 'Vui lòng chọn loại vấn đề']
    },
    subject: {
      type: String,
      required: [true, 'Vui lòng nhập tiêu đề'],
      maxlength: [100, 'Tiêu đề không được vượt quá 100 ký tự']
    },
    message: {
      type: String,
      required: [true, 'Vui lòng nhập nội dung chi tiết'],
      maxlength: [1000, 'Nội dung không được vượt quá 1000 ký tự']
    },
    contactEmail: {
      type: String,
      required: true
    },
    status: {
      type: String,
      enum: ['NEW', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'],
      default: 'NEW'
    },
    adminNote: {
      type: String,
      maxlength: [1000, 'Ghi chú của admin không được vượt quá 1000 ký tự']
    },
    resolvedAt: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

// Rollback build: a newer version stores notification state on feedback. This version does not use it,
// so leave it out of every read. It stays in the database untouched for the next upgrade.
feedbackSchema.pre(/^find/, function omitNotificationState() {
  this.select({ seenByAdmins: 0, repliedAt: 0, replySeenAt: 0 });
});

const Feedback = mongoose.model('Feedback', feedbackSchema);

export default Feedback;
