import mongoose from 'mongoose';

const contactSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: [true, 'First name is required'],
    trim: true,
    maxlength: [50, 'First name cannot exceed 50 characters'],
  },
  lastName: {
    type: String,
    required: [true, 'Last name is required'],
    trim: true,
    maxlength: [50, 'Last name cannot exceed 50 characters'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
  },
  phone: {
    type: String,
    trim: true,
  },
  mobile: {
    type: String,
    trim: true,
  },
  title: {
    type: String,
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters'],
  },
  department: {
    type: String,
    enum: ['executive', 'sales', 'marketing', 'operations', 'finance', 'it', 'procurement', 'other'],
    default: 'other',
  },
  seniority: {
    type: String,
    enum: ['c_level', 'vp', 'director', 'manager', 'individual_contributor', 'unknown'],
    default: 'unknown',
  },
  company: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    required: [true, 'Company reference is required'],
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  linkedinUrl: String,
  twitterHandle: String,
  isPrimary: {
    type: Boolean,
    default: false,
  },
  isDecisionMaker: {
    type: Boolean,
    default: false,
  },
  isInfluencer: {
    type: Boolean,
    default: false,
  },
  leadStatus: {
    type: String,
    enum: ['new', 'contacted', 'qualified', 'unqualified', 'nurturing', 'converted'],
    default: 'new',
  },
  leadSource: {
    type: String,
    enum: ['website', 'linkedin', 'referral', 'event', 'cold_outreach', 'inbound', 'demo_erp_site', 'other'],
    default: 'other',
  },
  lastContacted: Date,
  nextFollowUp: Date,
  notes: String,
  tags: [String],
  emailOptOut: {
    type: Boolean,
    default: false,
  },
  phoneOptOut: {
    type: Boolean,
    default: false,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  engagementScore: {
    type: Number,
    default: 0,
    min: 0,
    max: 100,
  },
  lastEngagement: Date,
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

contactSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

contactSchema.virtual('activities', {
  ref: 'Activity',
  localField: '_id',
  foreignField: 'contact',
});

contactSchema.index({ email: 1 });
contactSchema.index({ company: 1 });
contactSchema.index({ owner: 1 });
contactSchema.index({ leadStatus: 1 });
contactSchema.index({ isDecisionMaker: 1 });
contactSchema.index({ isActive: 1 });
contactSchema.index({ createdAt: -1 });
contactSchema.index({ firstName: 'text', lastName: 'text', email: 'text', title: 'text' });

contactSchema.pre('save', async function(next) {
  if (this.isPrimary && this.isModified('isPrimary')) {
    await this.constructor.updateMany(
      { company: this.company, _id: { $ne: this._id }, isPrimary: true },
      { isPrimary: false }
    );
  }
  next();
});

export default mongoose.model('Contact', contactSchema);