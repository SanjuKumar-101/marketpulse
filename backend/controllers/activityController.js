import Activity from '../models/Activity.js';
import Company from '../models/Company.js';
import Contact from '../models/Contact.js';
import { intentScoringService } from '../services/index.js';
import { asyncHandler, NotFoundError, ValidationError } from '../middleware/errorHandler.js';

const trackActivity = asyncHandler(async (req, res) => {
  const {
    sessionId,
    anonymousId,
    type,
    url,
    referrer,
    pageTitle,
    pagePath,
    utmSource,
    utmMedium,
    utmCampaign,
    utmTerm,
    utmContent,
    duration,
    scrollDepth,
    elementId,
    elementClass,
    elementText,
    formData,
    downloadFile,
    videoId,
    videoTitle,
    searchQuery,
    metadata,
    ipAddress,
    userAgent,
    deviceType,
    browser,
    os,
    country,
    region,
    city,
  } = req.body;

  if (!sessionId || !type) {
    throw new ValidationError('sessionId and type are required');
  }

  let company = null;
  let contact = null;
  let isIdentified = false;

  if (req.user) {
    isIdentified = true;
    contact = await Contact.findOne({ email: req.user.email }).lean();
    if (contact) {
      company = contact.company;
    }
  } else if (anonymousId) {
    const existingActivity = await Activity.findOne({ anonymousId }).sort({ createdAt: -1 }).lean();
    if (existingActivity) {
      company = existingActivity.company;
      contact = existingActivity.contact;
      isIdentified = !!company;
    }
  }

  if (!company && metadata?.companyDomain) {
    company = await Company.findOne({ domain: metadata.companyDomain }).lean();
    isIdentified = !!company;
  }

  const activityData = {
    sessionId,
    anonymousId,
    company,
    contact,
    user: req.user?._id,
    type,
    category: getCategory(type),
    url,
    referrer,
    pageTitle,
    pagePath,
    utmSource,
    utmMedium,
    utmCampaign,
    utmTerm,
    utmContent,
    duration: duration || 0,
    scrollDepth,
    elementId,
    elementClass,
    elementText,
    formData,
    downloadFile,
    videoId,
    videoTitle,
    searchQuery,
    metadata,
    ipAddress: ipAddress || req.ip,
    userAgent: userAgent || req.get('User-Agent'),
    deviceType: deviceType || getDeviceType(req.get('User-Agent')),
    browser: browser || getBrowser(req.get('User-Agent')),
    os: os || getOS(req.get('User-Agent')),
    country,
    region,
    city,
    isIdentified,
    intentPoints: calculateIntentPoints(type),
  };

  const activity = await Activity.create(activityData);

  if (company && isIdentified) {
    await intentScoringService.calculateScore(company._id);
  }

  res.status(201).json({
    success: true,
    message: 'Activity tracked',
    data: { activity },
  });
});

const getActivities = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = Math.min(parseInt(req.query.limit) || 50, 200);
  const sortBy = req.query.sortBy || 'createdAt';
  const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

  const filter = {};

  if (req.query.company) {
    filter.company = req.query.company;
  }

  if (req.query.contact) {
    filter.contact = req.query.contact;
  }

  if (req.query.sessionId) {
    filter.sessionId = req.query.sessionId;
  }

  if (req.query.type) {
    filter.type = req.query.type;
  }

  if (req.query.startDate || req.query.endDate) {
    filter.createdAt = {};
    if (req.query.startDate) filter.createdAt.$gte = new Date(req.query.startDate);
    if (req.query.endDate) filter.createdAt.$lte = new Date(req.query.endDate);
  }

  if (req.query.isIdentified !== undefined) {
    filter.isIdentified = req.query.isIdentified === 'true';
  }

  const [activities, total] = await Promise.all([
    Activity.find(filter)
      .sort({ [sortBy]: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('company', 'name domain')
      .populate('contact', 'firstName lastName email')
      .populate('user', 'firstName lastName email')
      .lean(),
    Activity.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { activities },
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

const getActivity = asyncHandler(async (req, res) => {
  const activity = await Activity.findById(req.params.id)
    .populate('company', 'name domain')
    .populate('contact', 'firstName lastName email')
    .populate('user', 'firstName lastName email')
    .lean();

  if (!activity) {
    throw new NotFoundError('Activity');
  }

  res.json({
    success: true,
    data: { activity },
  });
});

const getActivityStats = asyncHandler(async (req, res) => {
  const filter = {};

  if (req.query.company) {
    filter.company = req.query.company;
  }

  if (req.query.startDate || req.query.endDate) {
    filter.createdAt = {};
    if (req.query.startDate) filter.createdAt.$gte = new Date(req.query.startDate);
    if (req.query.endDate) filter.createdAt.$lte = new Date(req.query.endDate);
  }

  const [totalActivities, byType, byDay, byCategory, topPages, uniqueVisitors, identifiedVsAnonymous] = await Promise.all([
    Activity.countDocuments(filter),
    Activity.aggregate([
      { $match: filter },
      { $group: { _id: '$type', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Activity.aggregate([
      { $match: filter },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Activity.aggregate([
      { $match: filter },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Activity.aggregate([
      { $match: { ...filter, type: 'page_view', pagePath: { $exists: true, $ne: '' } } },
      { $group: { _id: '$pagePath', title: { $first: '$pageTitle' }, views: { $sum: 1 }, avgDuration: { $avg: '$duration' } } },
      { $sort: { views: -1 } },
      { $limit: 20 },
    ]),
    Activity.distinct('anonymousId', filter).then(ids => ids.length),
    Activity.aggregate([
      { $match: filter },
      { $group: { _id: '$isIdentified', count: { $sum: 1 } } },
    ]),
  ]);

  res.json({
    success: true,
    data: {
      stats: {
        totalActivities,
        byType,
        byDay,
        byCategory,
        topPages,
        uniqueVisitors,
        identifiedVsAnonymous,
      },
    },
  });
});

const getSessionActivities = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;

  const activities = await Activity.find({ sessionId })
    .sort({ createdAt: 1 })
    .populate('company', 'name domain')
    .populate('contact', 'firstName lastName email')
    .lean();

  if (activities.length === 0) {
    throw new NotFoundError('Session');
  }

  const sessionInfo = {
    sessionId,
    startTime: activities[0].createdAt,
    endTime: activities[activities.length - 1].createdAt,
    duration: activities[activities.length - 1].createdAt - activities[0].createdAt,
    pageViews: activities.filter(a => a.type === 'page_view').length,
    events: activities.length,
    company: activities[0].company,
    contact: activities[0].contact,
    isIdentified: activities[0].isIdentified,
  };

  res.json({
    success: true,
    data: { session: sessionInfo, activities },
  });
});

function getCategory(type) {
  const categories = {
    page_view: 'navigation',
    scroll: 'engagement',
    click: 'engagement',
    download: 'conversion',
    form_submit: 'conversion',
    form_start: 'engagement',
    form_abandon: 'engagement',
    video_play: 'engagement',
    video_complete: 'engagement',
    chat_start: 'engagement',
    chat_message: 'engagement',
    search: 'navigation',
    filter: 'navigation',
    pricing_view: 'conversion',
    demo_request: 'conversion',
    contact_request: 'conversion',
    newsletter_signup: 'conversion',
    webinar_register: 'conversion',
    webinar_attend: 'engagement',
    logout: 'navigation',
    login: 'navigation',
    signup: 'conversion',
  };
  return categories[type] || 'other';
}

function calculateIntentPoints(type) {
  const points = {
    page_view: 1,
    scroll: 0,
    click: 0,
    download: 10,
    form_submit: 25,
    form_start: 2,
    form_abandon: 0,
    video_play: 2,
    video_complete: 5,
    chat_start: 5,
    chat_message: 1,
    search: 1,
    filter: 0,
    pricing_view: 15,
    demo_request: 50,
    contact_request: 20,
    newsletter_signup: 5,
    webinar_register: 10,
    webinar_attend: 20,
    logout: 0,
    login: 0,
    signup: 10,
  };
  return points[type] || 0;
}

function getDeviceType(userAgent) {
  if (!userAgent) return 'unknown';
  if (/mobile/i.test(userAgent)) return 'mobile';
  if (/tablet/i.test(userAgent)) return 'tablet';
  return 'desktop';
}

function getBrowser(userAgent) {
  if (!userAgent) return 'unknown';
  if (userAgent.includes('Firefox')) return 'Firefox';
  if (userAgent.includes('Chrome') && !userAgent.includes('Edg')) return 'Chrome';
  if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) return 'Safari';
  if (userAgent.includes('Edg')) return 'Edge';
  return 'Other';
}

function getOS(userAgent) {
  if (!userAgent) return 'unknown';
  if (userAgent.includes('Windows')) return 'Windows';
  if (userAgent.includes('Mac OS')) return 'macOS';
  if (userAgent.includes('Linux')) return 'Linux';
  if (userAgent.includes('Android')) return 'Android';
  if (userAgent.includes('iOS') || userAgent.includes('iPhone') || userAgent.includes('iPad')) return 'iOS';
  return 'Other';
}

export {
  trackActivity,
  getActivities,
  getActivity,
  getActivityStats,
  getSessionActivities,
};