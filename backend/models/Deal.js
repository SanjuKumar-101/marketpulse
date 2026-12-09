import mongoose from 'mongoose';

const dealSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Deal name is required'],
    trim: true,
    maxlength: [200, 'Deal name cannot exceed 200 characters'],
  },
  company: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    required: [true, 'Company reference is required'],
  },
  primaryContact: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Contact',
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Deal owner is required'],
  },
  stage: {
    type: String,
    required: true,
    enum: [
      'prospecting',
      'qualification',
      'needs_analysis',
      'proposal',
      'negotiation',
      'closed_won',
      'closed_lost',
      'on_hold',
    ],
    default: 'prospecting',
  },
  previousStage: String,
  value: {
    amount: {
      type: Number,
      required: [true, 'Deal value is required'],
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
      enum: ['INR', 'USD', 'EUR', 'GBP'],
    },
  },
  probability: {
    type: Number,
    default: 10,
    min: 0,
    max: 100,
  },
  weightedValue: {
    type: Number,
    default: 0,
  },
  expectedCloseDate: Date,
  actualCloseDate: Date,
  source: {
    type: String,
    enum: ['inbound', 'outbound', 'referral', 'partner', 'demo_erp_site', 'event', 'marketing_campaign', 'other'],
    default: 'inbound',
  },
  campaign: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Campaign',
  },
  description: String,
  nextStep: String,
  nextStepDate: Date,
  competitors: [String],
  lossReason: {
    type: String,
    enum: ['price', 'features', 'competitor', 'timing', 'budget', 'authority', 'need', 'other'],
  },
  lossNotes: String,
  products: [{
    name: String,
    sku: String,
    quantity: { type: Number, default: 1 },
    unitPrice: Number,
    discount: { type: Number, default: 0 },
    totalPrice: Number,
  }],
  terms: {
    paymentTerms: String,
    contractLength: Number,
    autoRenewal: { type: Boolean, default: false },
    specialTerms: String,
  },
  tags: [String],
  isActive: {
    type: Boolean,
    default: true,
  },
  activities: [{
    type: {
      type: String,
      enum: ['call', 'email', 'meeting', 'demo', 'proposal_sent', 'proposal_viewed', 'contract_sent', 'contract_signed', 'note', 'task'],
    },
    description: String,
    date: { type: Date, default: Date.now },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    metadata: mongoose.Schema.Types.Mixed,
  }],
  documents: [{
    name: String,
    url: String,
    type: String,
    uploadedAt: { type: Date, default: Date.now },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  }],
  customFields: mongoose.Schema.Types.Mixed,
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

dealSchema.virtual('daysInStage').get(function() {
  if (this.updatedAt) {
    const diff = Date.now() - this.updatedAt.getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24));
  }
  return 0;
});

dealSchema.virtual('isStale').get(function() {
  return this.daysInStage > 30 && !['closed_won', 'closed_lost', 'on_hold'].includes(this.stage);
});

dealSchema.virtual('formattedValue').get(function() {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: this.value.currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(this.value.amount);
});

dealSchema.index({ company: 1 });
dealSchema.index({ owner: 1 });
dealSchema.index({ stage: 1 });
dealSchema.index({ expectedCloseDate: 1 });
dealSchema.index({ isActive: 1 });
dealSchema.index({ createdAt: -1 });
dealSchema.index({ 'value.amount': -1 });
dealSchema.index({ source: 1 });

dealSchema.pre('save', function(next) {
  this.weightedValue = (this.value.amount * this.probability) / 100;

  if (this.isModified('stage') && this.stage !== this.previousStage) {
    this.previousStage = this.stage;
  }

  if (['closed_won', 'closed_lost'].includes(this.stage) && !this.actualCloseDate) {
    this.actualCloseDate = new Date();
  }

  next();
});

export default mongoose.model('Deal', dealSchema);