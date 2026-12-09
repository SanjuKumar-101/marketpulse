import IntentScore from '../models/IntentScore.js';
import Company from '../models/Company.js';
import { intentScoringService } from '../services/index.js';
import { asyncHandler, NotFoundError } from '../middleware/errorHandler.js';

const getIntentScores = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);
  const sortBy = req.query.sortBy || 'score';
  const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

  const filter = {};

  if (req.query.grade) {
    filter.grade = req.query.grade;
  }

  if (req.query.trend) {
    filter.trend = req.query.trend;
  }

  if (req.query.minScore) {
    filter.score = { $gte: parseInt(req.query.minScore) };
  }

  if (req.query.maxScore) {
    filter.score = { ...filter.score, $lte: parseInt(req.query.maxScore) };
  }

  if (req.query.company) {
    filter.company = req.query.company;
  }

  const [intentScores, total] = await Promise.all([
    IntentScore.find(filter)
      .sort({ [sortBy]: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('company', 'name domain industry accountTier')
      .lean(),
    IntentScore.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { intentScores },
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

const getIntentScore = asyncHandler(async (req, res) => {
  const intentScore = await IntentScore.findOne({ company: req.params.id })
    .populate('company', 'name domain industry accountTier')
    .lean();

  if (!intentScore) {
    throw new NotFoundError('Intent Score');
  }

  res.json({
    success: true,
    data: { intentScore },
  });
});

const recalculateScore = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id);

  if (!company) {
    throw new NotFoundError('Company');
  }

  const timeWindowDays = parseInt(req.query.timeWindow) || 30;
  const intentScore = await intentScoringService.calculateScore(company._id, timeWindowDays);

  res.json({
    success: true,
    message: 'Intent score recalculated',
    data: { intentScore },
  });
});

const recalculateAllScores = asyncHandler(async (req, res) => {
  const timeWindowDays = parseInt(req.query.timeWindow) || 30;
  const results = await intentScoringService.recalculateAllScores(timeWindowDays);

  const successCount = results.filter(r => r.success).length;
  const failCount = results.filter(r => !r.success).length;

  res.json({
    success: true,
    message: `Recalculated scores for ${successCount} companies (${failCount} failed)`,
    data: { results, summary: { success: successCount, failed: failCount } },
  });
});

const getScoreDistribution = asyncHandler(async (req, res) => {
  const distribution = await intentScoringService.getScoreDistribution();

  res.json({
    success: true,
    data: { distribution },
  });
});

const getHighIntentCompanies = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);
  const minScore = parseInt(req.query.minScore) || 70;

  const filter = { score: { $gte: minScore } };

  const [intentScores, total] = await Promise.all([
    IntentScore.find(filter)
      .sort({ score: -1, calculatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('company', 'name domain industry accountTier owner')
      .lean(),
    IntentScore.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { intentScores },
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

const getTrendingCompanies = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);
  const trend = req.query.trend || 'rising';

  const filter = { trend };

  const [intentScores, total] = await Promise.all([
    IntentScore.find(filter)
      .sort({ score: -1, calculatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('company', 'name domain industry accountTier owner')
      .lean(),
    IntentScore.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { intentScores },
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

const getCompanyIntentHistory = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = Math.min(parseInt(req.query.limit) || 10, 50);

  const [history, total] = await Promise.all([
    IntentScore.find({ company: req.params.id })
      .sort({ calculatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select('score grade trend breakdown signals calculatedAt')
      .lean(),
    IntentScore.countDocuments({ company: req.params.id }),
  ]);

  res.json({
    success: true,
    data: { history },
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

export {
  getIntentScores,
  getIntentScore,
  recalculateScore,
  recalculateAllScores,
  getScoreDistribution,
  getHighIntentCompanies,
  getTrendingCompanies,
  getCompanyIntentHistory,
};