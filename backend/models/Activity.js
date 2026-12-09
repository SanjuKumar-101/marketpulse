import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema({
  sessionId: {
    type: String,
    required: [true, 'Session ID is required'],
    index: true,
  },
  anonymousId: {
    type: String,
    index: true,
  },
  company: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    index: true,
  },
  contact: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Contact',
    index: true,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true,
  },
  type: {
    type: String,
    required: [true, 'Activity type is required'],
    enum: [
      'page_view',
      'scroll',
      'click',
      'download',
      'form_submit',
      'form_start',
      'form_abandon',
      'video_play',
      'video_complete',
      'chat_start',
      'chat_message',
      'search',
      'filter',
      'pricing_view',
      'demo_request',
      'contact_request',
      'newsletter_signup',
      'webinar_register',
      'webinar_attend',
      'logout',
      'login',
      'signup',
    ],
  },
  category: {
    type: String,
    enum: ['engagement', 'conversion', 'navigation', 'content', 'social', 'other'],
    default: 'engagement',
  },
  url: {
    type: String,
    trim: true,
  },
  referrer: String,
  pageTitle: String,
  pagePath: String,
  utmSource: String,
  utmMedium: String,
  utmCampaign: String,
  utmTerm: String,
  utmContent: String,
  duration: {
    type: Number,
    default: 0,
  },
  scrollDepth: {
    type: Number,
    min: 0,
    max: 100,
  },
  elementId: String,
  elementClass: String,
  elementText: String,
  formData: mongoose.Schema.Types.Mixed,
  downloadFile: String,
  videoId: String,
  videoTitle: String,
  searchQuery: String,
  metadata: mongoose.Schema.Types.Mixed,
  ipAddress: String,
  userAgent: String,
  deviceType: {
    type: String,
    enum: ['desktop', 'mobile', 'tablet', 'unknown'],
    default: 'unknown',
  },
  browser: String,
  os: String,
  country: String,
  region: String,
  city: String,
  isIdentified: {
    type: Boolean,
    default: false,
  },
  intentPoints: {
    type: Number,
    default: 0,
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

activitySchema.index({ createdAt: -1 });
activitySchema.index({ company: 1, createdAt: -1 });
activitySchema.index({ contact: 1, createdAt: -1 });
activitySchema.index({ sessionId: 1, createdAt: 1 });
activitySchema.index({ type: 1 });
activitySchema.index({ 'metadata.pageCategory': 1 });

activitySchema.pre('save', function(next) {
  if (!this.isIdentified && (this.company || this.contact || this.user)) {
    this.isIdentified = true;
  }
  next();
});

export default mongoose.model('Activity', activitySchema);