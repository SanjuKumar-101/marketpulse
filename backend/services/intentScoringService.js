import Activity from '../models/Activity.js';
import IntentScore from '../models/IntentScore.js';
import Company from '../models/Company.js';
import { config } from '../config/env.js';

class IntentScoringService {
  constructor() {
    this.weights = config.intentWeights;
    this.thresholds = config.intentThresholds;
  }

  async calculateScore(companyId, timeWindowDays = 30) {
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - timeWindowDays * 24 * 60 * 60 * 1000);

    const activities = await Activity.find({
      company: companyId,
      createdAt: { $gte: startDate, $lte: endDate },
    }).lean();

    const breakdown = this.calculateBreakdown(activities);
    const totalScore = this.calculateTotalScore(breakdown);
    const grade = this.calculateGrade(totalScore);
    const trend = await this.calculateTrend(companyId, totalScore);
    const signals = this.detectSignals(activities, breakdown);
    const topPages = this.getTopPages(activities);
    const engagementVelocity = this.calculateEngagementVelocity(activities, timeWindowDays);

    const previousScoreDoc = await IntentScore.findOne({ company: companyId }).sort({ calculatedAt: -1 });
    const previousScore = previousScoreDoc?.score;

    const intentScoreData = {
      company: companyId,
      score: totalScore,
      grade,
      trend,
      previousScore,
      breakdown,
      signals,
      topPages,
      engagementVelocity,
      timeWindow: { start: startDate, end: endDate },
      calculatedAt: new Date(),
      calculatedBy: 'system',
    };

    let intentScore = await IntentScore.findOneAndUpdate(
      { company: companyId },
      { $set: intentScoreData, $inc: { version: 1 } },
      { new: true, upsert: true, runValidators: true }
    );

    await Company.findByIdAndUpdate(companyId, {
      'intentScore.current': totalScore,
      'intentScore.trend': trend,
      'intentScore.lastCalculated': new Date(),
      'intentScore.breakdown': {
        pageViews: breakdown.pageViews.count,
        timeOnSite: breakdown.timeOnSite.totalSeconds,
        downloads: breakdown.downloads.count,
        formSubmissions: breakdown.formSubmissions.count,
        repeatVisits: breakdown.repeatVisits.count,
        pricingPageViews: breakdown.pricingPageViews.count,
        demoRequests: breakdown.demoRequests.count,
      },
      lastActivity: activities.length > 0 ? activities[0].createdAt : undefined,
    });

    return intentScore;
  }

  calculateBreakdown(activities) {
    const breakdown = {
      pageViews: { count: 0, points: 0, weight: this.weights.pageView },
      timeOnSite: { totalSeconds: 0, points: 0, weight: this.weights.timeOnPage },
      downloads: { count: 0, points: 0, weight: this.weights.download, files: [] },
      formSubmissions: { count: 0, points: 0, weight: this.weights.formSubmit, forms: [] },
      repeatVisits: { count: 0, points: 0, weight: this.weights.repeatVisit },
      pricingPageViews: { count: 0, points: 0, weight: this.weights.pricingPageView },
      demoRequests: { count: 0, points: 0, weight: this.weights.demoRequest },
      webinarAttendance: { count: 0, points: 0, weight: 20 },
      emailEngagement: { opens: 0, clicks: 0, points: 0, weight: 2 },
      socialEngagement: { count: 0, points: 0, weight: 3 },
    };

    const uniqueSessions = new Set();
    const uniqueDays = new Set();

    for (const activity of activities) {
      uniqueSessions.add(activity.sessionId);
      uniqueDays.add(activity.createdAt.toDateString());

      switch (activity.type) {
        case 'page_view':
          breakdown.pageViews.count++;
          breakdown.pageViews.points += breakdown.pageViews.weight;
          breakdown.timeOnSite.totalSeconds += activity.duration || 0;
          break;
        case 'download':
          breakdown.downloads.count++;
          breakdown.downloads.points += breakdown.downloads.weight;
          if (activity.downloadFile) breakdown.downloads.files.push(activity.downloadFile);
          break;
        case 'form_submit':
          breakdown.formSubmissions.count++;
          breakdown.formSubmissions.points += breakdown.formSubmissions.weight;
          if (activity.pagePath) breakdown.formSubmissions.forms.push(activity.pagePath);
          break;
        case 'pricing_view':
          breakdown.pricingPageViews.count++;
          breakdown.pricingPageViews.points += breakdown.pricingPageViews.weight;
          break;
        case 'demo_request':
          breakdown.demoRequests.count++;
          breakdown.demoRequests.points += breakdown.demoRequests.weight;
          break;
        case 'webinar_attend':
          breakdown.webinarAttendance.count++;
          breakdown.webinarAttendance.points += breakdown.webinarAttendance.weight;
          break;
        case 'email_open':
          breakdown.emailEngagement.opens++;
          break;
        case 'email_click':
          breakdown.emailEngagement.clicks++;
          break;
        case 'social_share':
        case 'social_like':
        case 'social_comment':
          breakdown.socialEngagement.count++;
          break;
      }
    }

    breakdown.timeOnSite.points = Math.round(breakdown.timeOnSite.totalSeconds * breakdown.timeOnSite.weight / 60);

    const sessionCount = uniqueSessions.size;
    if (sessionCount > 1) {
      breakdown.repeatVisits.count = sessionCount - 1;
      breakdown.repeatVisits.points = breakdown.repeatVisits.count * breakdown.repeatVisits.weight;
    }

    breakdown.emailEngagement.points = Math.round(
      (breakdown.emailEngagement.opens + breakdown.emailEngagement.clicks * 2) * breakdown.emailEngagement.weight
    );
    breakdown.socialEngagement.points = breakdown.socialEngagement.count * breakdown.socialEngagement.weight;

    return breakdown;
  }

  calculateTotalScore(breakdown) {
    let total = 0;
    for (const key of Object.keys(breakdown)) {
      if (breakdown[key].points !== undefined) {
        total += breakdown[key].points;
      }
    }
    return Math.min(Math.round(total), 100);
  }

  calculateGrade(score) {
    if (score >= 90) return 'A';
    if (score >= 75) return 'B';
    if (score >= 60) return 'C';
    if (score >= 40) return 'D';
    return 'F';
  }

  async calculateTrend(companyId, currentScore) {
    const previousScores = await IntentScore.find({ company: companyId })
      .sort({ calculatedAt: -1 })
      .limit(3)
      .select('score calculatedAt')
      .lean();

    if (previousScores.length < 2) return 'stable';

    const recent = previousScores[0].score;
    const older = previousScores[previousScores.length - 1].score;
    const diff = currentScore - older;

    if (diff > 10) return 'rising';
    if (diff < -10) return 'declining';
    return 'stable';
  }

  detectSignals(activities, breakdown) {
    const signals = [];

    if (breakdown.pricingPageViews.count >= 3) {
      signals.push({
        type: 'pricing_interest',
        description: `Viewed pricing page ${breakdown.pricingPageViews.count} times`,
        severity: breakdown.pricingPageViews.count >= 5 ? 'high' : 'medium',
        detectedAt: new Date(),
        metadata: { count: breakdown.pricingPageViews.count },
      });
    }

    if (breakdown.demoRequests.count > 0) {
      signals.push({
        type: 'demo_request',
        description: `Requested demo ${breakdown.demoRequests.count} time(s)`,
        severity: 'critical',
        detectedAt: new Date(),
        metadata: { count: breakdown.demoRequests.count },
      });
    }

    const uniqueSessions = new Set(activities.map(a => a.sessionId));
    if (uniqueSessions.size >= 5) {
      signals.push({
        type: 'repeated_visits',
        description: `${uniqueSessions.size} unique sessions in 30 days`,
        severity: uniqueSessions.size >= 10 ? 'high' : 'medium',
        detectedAt: new Date(),
        metadata: { sessionCount: uniqueSessions.size },
      });
    }

    const highIntentPages = activities.filter(a =>
      a.metadata?.pageCategory === 'high_intent' ||
      a.pagePath?.includes('pricing') ||
      a.pagePath?.includes('demo') ||
      a.pagePath?.includes('comparison')
    );
    if (highIntentPages.length >= 3) {
      signals.push({
        type: 'high_intent_page',
        description: `Visited ${highIntentPages.length} high-intent pages`,
        severity: 'high',
        detectedAt: new Date(),
        metadata: { pages: highIntentPages.map(p => p.pagePath) },
      });
    }

    const contentPages = activities.filter(a =>
      a.type === 'page_view' &&
      (a.metadata?.pageCategory === 'blog' || a.metadata?.pageCategory === 'resource' || a.metadata?.pageCategory === 'case_study')
    );
    if (contentPages.length >= 5) {
      signals.push({
        type: 'content_consumption',
        description: `Consumed ${contentPages.length} content pieces`,
        severity: 'medium',
        detectedAt: new Date(),
        metadata: { count: contentPages.length },
      });
    }

    const formActivities = activities.filter(a => a.type === 'form_start' || a.type === 'form_submit');
    if (formActivities.length >= 2) {
      signals.push({
        type: 'form_engagement',
        description: `Engaged with forms ${formActivities.length} times`,
        severity: 'medium',
        detectedAt: new Date(),
        metadata: { count: formActivities.length },
      });
    }

    const competitorKeywords = ['competitor', 'alternative', 'vs', 'comparison', 'review'];
    const competitorPages = activities.filter(a =>
      competitorKeywords.some(kw =>
        a.pageTitle?.toLowerCase().includes(kw) ||
        a.pagePath?.toLowerCase().includes(kw) ||
        a.searchQuery?.toLowerCase().includes(kw)
      )
    );
    if (competitorPages.length > 0) {
      signals.push({
        type: 'competitor_research',
        description: `Researched competitors (${competitorPages.length} activities)`,
        severity: 'high',
        detectedAt: new Date(),
        metadata: { count: competitorPages.length },
      });
    }

    const uniqueContacts = new Set(activities.filter(a => a.contact).map(a => a.contact.toString()));
    if (uniqueContacts.size >= 3) {
      signals.push({
        type: 'team_expansion',
        description: `${uniqueContacts.size} team members actively engaged`,
        severity: 'high',
        detectedAt: new Date(),
        metadata: { contactCount: uniqueContacts.size },
      });
    }

    return signals;
  }

  getTopPages(activities, limit = 10) {
    const pageMap = new Map();

    for (const activity of activities) {
      if (activity.type === 'page_view' && activity.pagePath) {
        const key = activity.pagePath;
        if (!pageMap.has(key)) {
          pageMap.set(key, {
            url: key,
            title: activity.pageTitle || key,
            views: 0,
            totalTime: 0,
            category: activity.metadata?.pageCategory || 'general',
          });
        }
        const page = pageMap.get(key);
        page.views++;
        page.totalTime += activity.duration || 0;
      }
    }

    return Array.from(pageMap.values())
      .sort((a, b) => b.views - a.views)
      .slice(0, limit);
  }

  calculateEngagementVelocity(activities, timeWindowDays) {
    if (activities.length === 0) {
      return { dailyAverage: 0, weeklyAverage: 0, monthlyAverage: 0, trend: 'steady' };
    }

    const dailyCounts = new Map();
    for (const activity of activities) {
      const day = activity.createdAt.toISOString().split('T')[0];
      dailyCounts.set(day, (dailyCounts.get(day) || 0) + 1);
    }

    const dailyValues = Array.from(dailyCounts.values());
    const dailyAverage = dailyValues.reduce((a, b) => a + b, 0) / dailyValues.length;
    const weeklyAverage = dailyAverage * 7;
    const monthlyAverage = dailyAverage * 30;

    const sortedDays = Array.from(dailyCounts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    let trend = 'steady';
    if (sortedDays.length >= 7) {
      const firstWeek = sortedDays.slice(0, 7).reduce((sum, [, v]) => sum + v, 0) / 7;
      const lastWeek = sortedDays.slice(-7).reduce((sum, [, v]) => sum + v, 0) / 7;
      if (lastWeek > firstWeek * 1.2) trend = 'accelerating';
      else if (lastWeek < firstWeek * 0.8) trend = 'decelerating';
    }

    return { dailyAverage, weeklyAverage, monthlyAverage, trend };
  }

  async recalculateAllScores(timeWindowDays = 30) {
    const companies = await Company.find({ isActive: true }).select('_id').lean();
    const results = [];

    for (const company of companies) {
      try {
        const score = await this.calculateScore(company._id, timeWindowDays);
        results.push({ companyId: company._id, score: score.score, success: true });
      } catch (error) {
        results.push({ companyId: company._id, error: error.message, success: false });
      }
    }

    return results;
  }

  async getScoreDistribution() {
    const distribution = await IntentScore.aggregate([
      {
        $bucket: {
          groupBy: '$score',
          boundaries: [0, 20, 40, 60, 80, 101],
          default: 'Other',
          output: { count: { $sum: 1 } },
        },
      },
    ]);

    const gradeDistribution = await IntentScore.aggregate([
      { $group: { _id: '$grade', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    return { distribution, gradeDistribution };
  }
}

export default new IntentScoringService();