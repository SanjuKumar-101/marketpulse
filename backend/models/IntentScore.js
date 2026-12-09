import mongoose from 'mongoose';

const intentScoreSchema = new mongoose.Schema({
  company: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    required: [true, 'Company reference is required'],
    unique: true,
  },
  score: {
    type: Number,
    required: true,
    min: 0,
    max: 100,
  },
  grade: {
    type: String,
    enum: ['A', 'B', 'C', 'D', 'F'],
    required: true,
  },
  trend: {
    type: String,
    enum: ['rising', 'stable', 'declining'],
    default: 'stable',
  },
  previousScore: {
    type: Number,
    min: 0,
    max: 100,
  },
  breakdown: {
    pageViews: {
      count: { type: Number, default: 0 },
      points: { type: Number, default: 0 },
      weight: { type: Number, default: 1 },
    },
    timeOnSite: {
      totalSeconds: { type: Number, default: 0 },
      points: { type: Number, default: 0 },
      weight: { type: Number, default: 0.1 },
    },
    downloads: {
      count: { type: Number, default: 0 },
      points: { type: Number, default: 0 },
      weight: { type: Number, default: 10 },
      files: [String],
    },
    formSubmissions: {
      count: { type: Number, default: 0 },
      points: { type: Number, default: 0 },
      weight: { type: Number, default: 25 },
      forms: [String],
    },
    repeatVisits: {
      count: { type: Number, default: 0 },
      points: { type: Number, default: 0 },
      weight: { type: Number, default: 5 },
    },
    pricingPageViews: {
      count: { type: Number, default: 0 },
      points: { type: Number, default: 0 },
      weight: { type: Number, default: 15 },
    },
    demoRequests: {
      count: { type: Number, default: 0 },
      points: { type: Number, default: 0 },
      weight: { type: Number, default: 50 },
    },
    webinarAttendance: {
      count: { type: Number, default: 0 },
      points: { type: Number, default: 0 },
      weight: { type: Number, default: 20 },
    },
    emailEngagement: {
      opens: { type: Number, default: 0 },
      clicks: { type: Number, default: 0 },
      points: { type: Number, default: 0 },
      weight: { type: Number, default: 2 },
    },
    socialEngagement: {
      count: { type: Number, default: 0 },
      points: { type: Number, default: 0 },
      weight: { type: Number, default: 3 },
    },
  },
  signals: [{
    type: {
      type: String,
      enum: ['high_intent_page', 'repeated_visits', 'content_consumption', 'form_engagement', 'pricing_interest', 'demo_request', 'competitor_research', 'team_expansion'],
    },
    description: String,
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
    },
    detectedAt: { type: Date, default: Date.now },
    metadata: mongoose.Schema.Types.Mixed,
  }],
  topPages: [{
    url: String,
    title: String,
    views: Number,
    totalTime: Number,
    category: String,
  }],
  engagementVelocity: {
    dailyAverage: Number,
    weeklyAverage: Number,
    monthlyAverage: Number,
    trend: {
      type: String,
      enum: ['accelerating', 'steady', 'decelerating'],
    },
  },
  timeWindow: {
    start: Date,
    end: Date,
  },
  calculatedAt: {
    type: Date,
    default: Date.now,
  },
  calculatedBy: {
    type: String,
    enum: ['system', 'manual'],
    default: 'system',
  },
  version: {
    type: Number,
    default: 1,
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

intentScoreSchema.index({ score: -1 });
intentScoreSchema.index({ grade: 1 });
intentScoreSchema.index({ trend: 1 });
intentScoreSchema.index({ calculatedAt: -1 });
intentScoreSchema.index({ 'breakdown.pageViews.count': -1 });
intentScoreSchema.index({ 'signals.type': 1 });

intentScoreSchema.virtual('scoreChange').get(function() {
  if (this.previousScore !== undefined && this.previousScore !== null) {
    return this.score - this.previousScore;
  }
  return 0;
});

intentScoreSchema.virtual('isHighIntent').get(function() {
  return this.score >= 70;
});

export default mongoose.model('IntentScore', intentScoreSchema);