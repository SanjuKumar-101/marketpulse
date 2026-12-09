import Company from '../models/Company.js';
import Contact from '../models/Contact.js';
import Deal from '../models/Deal.js';
import IntentScore from '../models/IntentScore.js';
import Activity from '../models/Activity.js';
import Campaign from '../models/Campaign.js';
import Task from '../models/Task.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const getDashboardOverview = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const isManager = ['admin', 'sales_manager', 'marketing_manager'].includes(req.user.role);

  const filter = isManager ? {} : { owner: userId };
  const contactFilter = isManager ? {} : { owner: userId };

  const [
    totalCompanies,
    totalContacts,
    totalDeals,
    pipelineValue,
    weightedPipelineValue,
    highIntentCompanies,
    recentActivities,
    myTasks,
    unreadNotifications,
    dealsByStage,
    companiesByTier,
    intentScoreDistribution,
    activitiesLast30Days,
    topCompaniesByIntent,
    recentDeals,
  ] = await Promise.all([
    Company.countDocuments({ ...filter, isActive: true }),
    Contact.countDocuments({ ...contactFilter, isActive: true }),
    Deal.countDocuments({ ...filter, isActive: true }),
    Deal.aggregate([
      { $match: { ...filter, isActive: true, stage: { $nin: ['closed_won', 'closed_lost'] } } },
      { $group: { _id: null, total: { $sum: '$value.amount' } } },
    ]),
    Deal.aggregate([
      { $match: { ...filter, isActive: true, stage: { $nin: ['closed_won', 'closed_lost'] } } },
      { $group: { _id: null, total: { $sum: '$weightedValue' } } },
    ]),
    IntentScore.countDocuments({ score: { $gte: 70 } }),
    Activity.find({ ...filter })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('company', 'name')
      .populate('contact', 'firstName lastName')
      .lean(),
    Task.countDocuments({ assignee: userId, status: { $ne: 'completed' } }),
    Notification.countDocuments({ recipient: userId, isRead: false, isArchived: false }),
    Deal.aggregate([
      { $match: { ...filter, isActive: true } },
      { $group: { _id: '$stage', count: { $sum: 1 }, value: { $sum: '$value.amount' } } },
    ]),
    Company.aggregate([
      { $match: { ...filter, isActive: true } },
      { $group: { _id: '$accountTier', count: { $sum: 1 } } },
    ]),
    IntentScore.aggregate([
      { $bucket: { groupBy: '$score', boundaries: [0, 20, 40, 60, 80, 101], default: 'Other', output: { count: { $sum: 1 } } } },
    ]),
    Activity.aggregate([
      { $match: { ...filter, createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    IntentScore.find({ score: { $gte: 50 } })
      .sort({ score: -1 })
      .limit(10)
      .populate('company', 'name domain industry accountTier')
      .lean(),
    Deal.find({ ...filter, isActive: true })
      .sort({ updatedAt: -1 })
      .limit(5)
      .populate('company', 'name')
      .populate('owner', 'firstName lastName')
      .lean(),
  ]);

  res.json({
    success: true,
    data: {
      overview: {
        totalCompanies,
        totalContacts,
        totalDeals,
        pipelineValue: pipelineValue[0]?.total || 0,
        weightedPipelineValue: weightedPipelineValue[0]?.total || 0,
        highIntentCompanies,
        myTasks,
        unreadNotifications,
      },
      charts: {
        dealsByStage,
        companiesByTier,
        intentScoreDistribution,
        activitiesLast30Days,
      },
      lists: {
        recentActivities,
        topCompaniesByIntent,
        recentDeals,
      },
    },
  });
});

const getSalesDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const isManager = ['admin', 'sales_manager'].includes(req.user.role);

  const filter = isManager ? {} : { owner: userId };

  const [
    dealsByStage,
    dealsBySource,
    dealsByOwner,
    monthlyRevenue,
    winRate,
    avgDealSize,
    avgSalesCycle,
    upcomingClosings,
    staleDeals,
    topPerformers,
  ] = await Promise.all([
    Deal.aggregate([
      { $match: { ...filter, isActive: true } },
      { $group: { _id: '$stage', count: { $sum: 1 }, value: { $sum: '$value.amount' }, weightedValue: { $sum: '$weightedValue' } } },
    ]),
    Deal.aggregate([
      { $match: { ...filter, isActive: true } },
      { $group: { _id: '$source', count: { $sum: 1 }, value: { $sum: '$value.amount' } } },
    ]),
    Deal.aggregate([
      { $match: { ...filter, isActive: true } },
      { $group: { _id: '$owner', count: { $sum: 1 }, value: { $sum: '$value.amount' }, won: { $sum: { $cond: [{ $eq: ['$stage', 'closed_won'] }, 1, 0] } } } },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'owner' } },
      { $unwind: '$owner' },
      { $project: { _id: 1, count: 1, value: 1, won: 1, ownerName: { $concat: ['$owner.firstName', ' ', '$owner.lastName'] } } },
    ]),
    Deal.aggregate([
      { $match: { ...filter, isActive: true, stage: 'closed_won', actualCloseDate: { $gte: new Date(Date.now() - 12 * 30 * 24 * 60 * 60 * 1000) } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$actualCloseDate' } }, revenue: { $sum: '$value.amount' }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Deal.aggregate([
      { $match: { ...filter, isActive: true, stage: { $in: ['closed_won', 'closed_lost'] } } },
      { $group: { _id: null, total: { $sum: 1 }, won: { $sum: { $cond: [{ $eq: ['$stage', 'closed_won'] }, 1, 0] } } } },
    ]),
    Deal.aggregate([
      { $match: { ...filter, isActive: true, stage: 'closed_won' } },
      { $group: { _id: null, avg: { $avg: '$value.amount' } } },
    ]),
    Deal.aggregate([
      { $match: { ...filter, isActive: true, stage: 'closed_won', actualCloseDate: { $exists: true } } },
      { $project: { cycleDays: { $divide: [{ $subtract: ['$actualCloseDate', '$createdAt'] }, 1000 * 60 * 60 * 24] } } },
      { $group: { _id: null, avg: { $avg: '$cycleDays' } } },
    ]),
    Deal.find({ ...filter, isActive: true, stage: { $in: ['proposal', 'negotiation'] }, expectedCloseDate: { $gte: new Date(), $lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) } })
      .sort({ expectedCloseDate: 1 })
      .limit(10)
      .populate('company', 'name')
      .populate('owner', 'firstName lastName')
      .lean(),
    Deal.find({ ...filter, isActive: true, stage: { $nin: ['closed_won', 'closed_lost', 'on_hold'] } })
      .where('updatedAt').lt(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000))
      .limit(10)
      .populate('company', 'name')
      .populate('owner', 'firstName lastName')
      .lean(),
    User.aggregate([
      { $match: { role: { $in: ['sales_rep', 'sales_manager'] }, isActive: true } },
      { $lookup: { from: 'deals', localField: '_id', foreignField: 'owner', as: 'deals' } },
      { $project: { name: { $concat: ['$firstName', ' ', '$lastName'] }, dealsWon: { $size: { $filter: { input: '$deals', cond: { $eq: ['$$this.stage', 'closed_won'] } } } }, dealsValue: { $sum: '$deals.value.amount' } } },
      { $sort: { dealsWon: -1 } },
      { $limit: 5 },
    ]),
  ]);

  const winRateValue = winRate[0]?.total > 0 ? (winRate[0].won / winRate[0].total * 100).toFixed(1) : 0;

  res.json({
    success: true,
    data: {
      dealsByStage,
      dealsBySource,
      dealsByOwner,
      monthlyRevenue,
      kpis: {
        winRate: parseFloat(winRateValue),
        avgDealSize: avgDealSize[0]?.avg || 0,
        avgSalesCycle: avgSalesCycle[0]?.avg || 0,
      },
      lists: {
        upcomingClosings,
        staleDeals,
        topPerformers,
      },
    },
  });
});

const getMarketingDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const isManager = ['admin', 'marketing_manager'].includes(req.user.role);

  const filter = isManager ? {} : { owner: userId };

  const [
    campaignsByStatus,
    campaignsByType,
    campaignPerformance,
    leadSources,
    intentTrends,
    topPages,
    formConversions,
    emailMetrics,
  ] = await Promise.all([
    Campaign.aggregate([
      { $match: { ...filter, isActive: true } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Campaign.aggregate([
      { $match: { ...filter, isActive: true } },
      { $group: { _id: '$type', count: { $sum: 1 } } },
    ]),
    Campaign.aggregate([
      { $match: { ...filter, isActive: true } },
      { $project: { name: 1, type: 1, status: 1, sent: '$metrics.sent', opened: '$metrics.opened', clicked: '$metrics.clicked', conversions: '$metrics.conversions', revenue: '$metrics.revenue', roi: '$metrics.roi' } },
      { $sort: { conversions: -1 } },
      { $limit: 10 },
    ]),
    Activity.aggregate([
      { $match: { ...filter, utmSource: { $exists: true, $ne: '' } } },
      { $group: { _id: '$utmSource', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    IntentScore.aggregate([
      { $match: { calculatedAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$calculatedAt' } }, avgScore: { $avg: '$score' }, highIntent: { $sum: { $cond: [{ $gte: ['$score', 70] }, 1, 0] } } } },
      { $sort: { _id: 1 } },
    ]),
    Activity.aggregate([
      { $match: { ...filter, type: 'page_view' } },
      { $group: { _id: '$pagePath', title: { $first: '$pageTitle' }, views: { $sum: 1 }, avgDuration: { $avg: '$duration' } } },
      { $sort: { views: -1 } },
      { $limit: 20 },
    ]),
    Activity.aggregate([
      { $match: { ...filter, type: { $in: ['form_start', 'form_submit'] } } },
      { $group: { _id: '$pagePath', starts: { $sum: { $cond: [{ $eq: ['$type', 'form_start'] }, 1, 0] } }, submits: { $sum: { $cond: [{ $eq: ['$type', 'form_submit'] }, 1, 0] } } } },
      { $project: { _id: 1, starts: 1, submits: 1, conversionRate: { $cond: [{ $gt: ['$starts', 0] }, { $multiply: [{ $divide: ['$submits', '$starts'] }, 100] }, 0] } } },
      { $sort: { submits: -1 } },
      { $limit: 10 },
    ]),
    Campaign.aggregate([
      { $match: { ...filter, isActive: true, type: 'email' } },
      { $group: { _id: null, totalSent: { $sum: '$metrics.sent' }, totalOpened: { $sum: '$metrics.opened' }, totalClicked: { $sum: '$metrics.clicked' }, totalBounced: { $sum: '$metrics.bounced' } } },
    ]),
  ]);

  const emailMetricsSummary = emailMetrics[0] || {};
  const openRate = emailMetricsSummary.totalSent > 0 ? (emailMetricsSummary.totalOpened / emailMetricsSummary.totalSent * 100).toFixed(1) : 0;
  const clickRate = emailMetricsSummary.totalSent > 0 ? (emailMetricsSummary.totalClicked / emailMetricsSummary.totalSent * 100).toFixed(1) : 0;

  res.json({
    success: true,
    data: {
      campaignsByStatus,
      campaignsByType,
      campaignPerformance,
      leadSources,
      intentTrends,
      topPages,
      formConversions,
      emailMetrics: {
        ...emailMetricsSummary,
        openRate: parseFloat(openRate),
        clickRate: parseFloat(clickRate),
      },
    },
  });
});

const getIntentDashboard = asyncHandler(async (req, res) => {
  const [
    scoreDistribution,
    gradeDistribution,
    trendDistribution,
    topSignals,
    companiesByIndustry,
    engagementVelocity,
    recentScoreChanges,
  ] = await Promise.all([
    IntentScore.aggregate([
      { $bucket: { groupBy: '$score', boundaries: [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 101], default: 'Other', output: { count: { $sum: 1 } } } },
    ]),
    IntentScore.aggregate([
      { $group: { _id: '$grade', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    IntentScore.aggregate([
      { $group: { _id: '$trend', count: { $sum: 1 } } },
    ]),
    IntentScore.aggregate([
      { $unwind: '$signals' },
      { $group: { _id: '$signals.type', count: { $sum: 1 }, avgSeverity: { $avg: { $switch: { branches: [{ case: { $eq: ['$signals.severity', 'critical'] }, then: 4 }, { case: { $eq: ['$signals.severity', 'high'] }, then: 3 }, { case: { $eq: ['$signals.severity', 'medium'] }, then: 2 }, { case: { $eq: ['$signals.severity', 'low'] }, then: 1 }], default: 0 } } } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
    IntentScore.aggregate([
      { $lookup: { from: 'companies', localField: 'company', foreignField: '_id', as: 'company' } },
      { $unwind: '$company' },
      { $group: { _id: '$company.industry', count: { $sum: 1 }, avgScore: { $avg: '$score' } } },
      { $sort: { count: -1 } },
    ]),
    IntentScore.aggregate([
      { $group: { _id: '$engagementVelocity.trend', count: { $sum: 1 }, avgDaily: { $avg: '$engagementVelocity.dailyAverage' } } },
    ]),
    IntentScore.find({ previousScore: { $exists: true, $ne: null } })
      .sort({ calculatedAt: -1 })
      .limit(20)
      .populate('company', 'name domain')
      .select('company score previousScore trend calculatedAt')
      .lean(),
  ]);

  res.json({
    success: true,
    data: {
      scoreDistribution,
      gradeDistribution,
      trendDistribution,
      topSignals,
      companiesByIndustry,
      engagementVelocity,
      recentScoreChanges,
    },
  });
});

export {
  getDashboardOverview,
  getSalesDashboard,
  getMarketingDashboard,
  getIntentDashboard,
};