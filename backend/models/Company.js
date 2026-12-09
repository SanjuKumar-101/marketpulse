import mongoose from 'mongoose';

const companySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Company name is required'],
    trim: true,
    maxlength: [200, 'Company name cannot exceed 200 characters'],
  },
  domain: {
    type: String,
    trim: true,
    lowercase: true,
    match: [/^[a-z0-9.-]+\.[a-z]{2,}$/, 'Please provide a valid domain'],
    sparse: true,
  },
  industry: {
    type: String,
    enum: [
      'jewellery_manufacturing',
      'jewellery_wholesale',
      'jewellery_retail',
      'gemstone_trading',
      'precious_metals',
      'jewellery_software',
      'other',
    ],
    default: 'other',
  },
  companySize: {
    type: String,
    enum: ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'],
  },
  annualRevenue: {
    type: String,
    enum: ['<$1M', '$1M-$10M', '$10M-$50M', '$50M-$100M', '$100M-$500M', '$500M+'],
  },
  headquarters: {
    address: String,
    city: String,
    state: String,
    country: { type: String, default: 'India' },
    postalCode: String,
  },
  phone: String,
  website: String,
  linkedinUrl: String,
  description: String,
  technologies: [String],
  tags: [String],
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  accountTier: {
    type: String,
    enum: ['target', 'engaged', 'qualified', 'opportunity', 'customer', 'churned'],
    default: 'target',
  },
  intentScore: {
    current: { type: Number, default: 0, min: 0, max: 100 },
    trend: { type: String, enum: ['rising', 'stable', 'declining'], default: 'stable' },
    lastCalculated: Date,
    breakdown: {
      pageViews: { type: Number, default: 0 },
      timeOnSite: { type: Number, default: 0 },
      downloads: { type: Number, default: 0 },
      formSubmissions: { type: Number, default: 0 },
      repeatVisits: { type: Number, default: 0 },
      pricingPageViews: { type: Number, default: 0 },
      demoRequests: { type: Number, default: 0 },
    },
  },
  firmographics: {
    employeeCount: Number,
    foundedYear: Number,
    legalName: String,
    registrationNumber: String,
    vatNumber: String,
  },
  technographics: {
    erpSystem: String,
    ecommercePlatform: String,
    accountingSoftware: String,
    crm: String,
    marketingAutomation: String,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  lastActivity: Date,
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

companySchema.virtual('contacts', {
  ref: 'Contact',
  localField: '_id',
  foreignField: 'company',
});

companySchema.virtual('activities', {
  ref: 'Activity',
  localField: '_id',
  foreignField: 'company',
});

companySchema.virtual('deals', {
  ref: 'Deal',
  localField: '_id',
  foreignField: 'company',
});

companySchema.index({ name: 'text', domain: 'text' });
companySchema.index({ domain: 1 }, { sparse: true });
companySchema.index({ industry: 1 });
companySchema.index({ accountTier: 1 });
companySchema.index({ 'intentScore.current': -1 });
companySchema.index({ owner: 1 });
companySchema.index({ isActive: 1 });
companySchema.index({ createdAt: -1 });

companySchema.pre('save', function(next) {
  if (this.isModified('intentScore.current')) {
    this.intentScore.lastCalculated = new Date();
  }
  next();
});

export default mongoose.model('Company', companySchema);