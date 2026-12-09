import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Task title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters'],
  },
  description: String,
  type: {
    type: String,
    enum: ['call', 'email', 'meeting', 'demo', 'follow_up', 'proposal', 'contract', 'research', 'admin', 'other'],
    default: 'follow_up',
  },
  status: {
    type: String,
    enum: ['pending', 'in_progress', 'completed', 'cancelled', 'deferred'],
    default: 'pending',
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium',
  },
  assignee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Assignee is required'],
  },
  creator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Creator is required'],
  },
  relatedEntity: {
    type: {
      type: String,
      enum: ['company', 'contact', 'deal', 'campaign', 'intent_score'],
    },
    id: {
      type: mongoose.Schema.Types.ObjectId,
    },
  },
  dueDate: Date,
  startDate: Date,
  completedAt: Date,
  completedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  estimatedDuration: Number,
  actualDuration: Number,
  location: String,
  meetingLink: String,
  reminders: [{
    type: {
      type: String,
      enum: ['email', 'push', 'sms', 'in_app'],
    },
    timeBefore: Number,
    sent: { type: Boolean, default: false },
    sentAt: Date,
  }],
  recurring: {
    enabled: { type: Boolean, default: false },
    frequency: { type: String, enum: ['daily', 'weekly', 'monthly', 'quarterly'] },
    interval: { type: Number, default: 1 },
    daysOfWeek: [Number],
    dayOfMonth: Number,
    endDate: Date,
    occurrences: Number,
    parentTask: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
    },
  },
  tags: [String],
  attachments: [{
    name: String,
    url: String,
    type: String,
    uploadedAt: { type: Date, default: Date.now },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  }],
  comments: [{
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    content: String,
    createdAt: { type: Date, default: Date.now },
  }],
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

taskSchema.virtual('isOverdue').get(function() {
  if (this.status === 'completed' || !this.dueDate) return false;
  return new Date() > this.dueDate;
});

taskSchema.virtual('daysUntilDue').get(function() {
  if (!this.dueDate) return null;
  const diff = this.dueDate.getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
});

taskSchema.index({ assignee: 1, status: 1, dueDate: 1 });
taskSchema.index({ creator: 1 });
taskSchema.index({ 'relatedEntity.type': 1, 'relatedEntity.id': 1 });
taskSchema.index({ dueDate: 1 });
taskSchema.index({ status: 1 });
taskSchema.index({ priority: 1 });
taskSchema.index({ createdAt: -1 });

taskSchema.pre('save', function(next) {
  if (this.isModified('status') && this.status === 'completed' && !this.completedAt) {
    this.completedAt = new Date();
    this.completedBy = this.assignee;
  }
  next();
});

export default mongoose.model('Task', taskSchema);