export const ROLES = {
  ADMIN: 'admin',
  SALES_MANAGER: 'sales_manager',
  MARKETING_MANAGER: 'marketing_manager',
  SALES_REP: 'sales_rep',
  MARKETING_ANALYST: 'marketing_analyst',
  VIEWER: 'viewer',
};

export const ROLE_LABELS = {
  [ROLES.ADMIN]: 'Admin',
  [ROLES.SALES_MANAGER]: 'Sales Manager',
  [ROLES.MARKETING_MANAGER]: 'Marketing Manager',
  [ROLES.SALES_REP]: 'Sales Rep',
  [ROLES.MARKETING_ANALYST]: 'Marketing Analyst',
  [ROLES.VIEWER]: 'Viewer',
};

export const ROLE_HIERARCHY = {
  [ROLES.ADMIN]: 6,
  [ROLES.SALES_MANAGER]: 5,
  [ROLES.MARKETING_MANAGER]: 5,
  [ROLES.SALES_REP]: 4,
  [ROLES.MARKETING_ANALYST]: 4,
  [ROLES.VIEWER]: 1,
};

export const INDUSTRIES = [
  { value: 'jewellery_manufacturing', label: 'Jewellery Manufacturing' },
  { value: 'jewellery_wholesale', label: 'Jewellery Wholesale' },
  { value: 'jewellery_retail', label: 'Jewellery Retail' },
  { value: 'gemstone_trading', label: 'Gemstone Trading' },
  { value: 'precious_metals', label: 'Precious Metals' },
  { value: 'jewellery_software', label: 'Jewellery Software' },
  { value: 'other', label: 'Other' },
];

export const COMPANY_SIZES = [
  { value: '1-10', label: '1-10' },
  { value: '11-50', label: '11-50' },
  { value: '51-200', label: '51-200' },
  { value: '201-500', label: '201-500' },
  { value: '501-1000', label: '501-1000' },
  { value: '1000+', label: '1000+' },
];

export const ANNUAL_REVENUES = [
  { value: '<$1M', label: '<$1M' },
  { value: '$1M-$10M', label: '$1M-$10M' },
  { value: '$10M-$50M', label: '$10M-$50M' },
  { value: '$50M-$100M', label: '$50M-$100M' },
  { value: '$100M-$500M', label: '$100M-$500M' },
  { value: '$500M+', label: '$500M+' },
];

export const ACCOUNT_TIERS = [
  { value: 'target', label: 'Target', color: 'gray' },
  { value: 'engaged', label: 'Engaged', color: 'blue' },
  { value: 'qualified', label: 'Qualified', color: 'purple' },
  { value: 'opportunity', label: 'Opportunity', color: 'orange' },
  { value: 'customer', label: 'Customer', color: 'green' },
  { value: 'churned', label: 'Churned', color: 'red' },
];

export const INTENT_GRADES = [
  { value: 'A', label: 'A (90-100)', color: 'success', min: 90 },
  { value: 'B', label: 'B (75-89)', color: 'primary', min: 75 },
  { value: 'C', label: 'C (60-74)', color: 'warning', min: 60 },
  { value: 'D', label: 'D (40-59)', color: 'orange', min: 40 },
  { value: 'F', label: 'F (0-39)', color: 'danger', min: 0 },
];

export const INTENT_TRENDS = [
  { value: 'rising', label: 'Rising', icon: '↑', color: 'success' },
  { value: 'stable', label: 'Stable', icon: '→', color: 'gray' },
  { value: 'declining', label: 'Declining', icon: '↓', color: 'danger' },
];

export const LEAD_STATUSES = [
  { value: 'new', label: 'New', color: 'blue' },
  { value: 'contacted', label: 'Contacted', color: 'purple' },
  { value: 'qualified', label: 'Qualified', color: 'green' },
  { value: 'unqualified', label: 'Unqualified', color: 'red' },
  { value: 'nurturing', label: 'Nurturing', color: 'orange' },
  { value: 'converted', label: 'Converted', color: 'emerald' },
];

export const LEAD_SOURCES = [
  { value: 'website', label: 'Website' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'referral', label: 'Referral' },
  { value: 'event', label: 'Event' },
  { value: 'cold_outreach', label: 'Cold Outreach' },
  { value: 'inbound', label: 'Inbound' },
  { value: 'demo_erp_site', label: 'Demo ERP Site' },
  { value: 'other', label: 'Other' },
];

export const DEAL_STAGES = [
  { value: 'prospecting', label: 'Prospecting', probability: 10, color: 'gray' },
  { value: 'qualification', label: 'Qualification', probability: 15, color: 'blue' },
  { value: 'needs_analysis', label: 'Needs Analysis', probability: 30, color: 'indigo' },
  { value: 'proposal', label: 'Proposal', probability: 50, color: 'purple' },
  { value: 'negotiation', label: 'Negotiation', probability: 75, color: 'orange' },
  { value: 'closed_won', label: 'Closed Won', probability: 100, color: 'green' },
  { value: 'closed_lost', label: 'Closed Lost', probability: 0, color: 'red' },
  { value: 'on_hold', label: 'On Hold', probability: 0, color: 'yellow' },
];

export const DEAL_SOURCES = [
  { value: 'inbound', label: 'Inbound' },
  { value: 'outbound', label: 'Outbound' },
  { value: 'referral', label: 'Referral' },
  { value: 'partner', label: 'Partner' },
  { value: 'demo_erp_site', label: 'Demo ERP Site' },
  { value: 'event', label: 'Event' },
  { value: 'marketing_campaign', label: 'Marketing Campaign' },
  { value: 'other', label: 'Other' },
];

export const CAMPAIGN_TYPES = [
  { value: 'email', label: 'Email' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'google_ads', label: 'Google Ads' },
  { value: 'facebook_ads', label: 'Facebook Ads' },
  { value: 'content_marketing', label: 'Content Marketing' },
  { value: 'webinar', label: 'Webinar' },
  { value: 'event', label: 'Event' },
  { value: 'direct_mail', label: 'Direct Mail' },
  { value: 'sms', label: 'SMS' },
  { value: 'push_notification', label: 'Push Notification' },
  { value: 'retargeting', label: 'Retargeting' },
  { value: 'account_based', label: 'Account Based' },
  { value: 'other', label: 'Other' },
];

export const CAMPAIGN_STATUSES = [
  { value: 'draft', label: 'Draft', color: 'gray' },
  { value: 'scheduled', label: 'Scheduled', color: 'blue' },
  { value: 'active', label: 'Active', color: 'green' },
  { value: 'paused', label: 'Paused', color: 'yellow' },
  { value: 'completed', label: 'Completed', color: 'purple' },
  { value: 'archived', label: 'Archived', color: 'gray' },
];

export const ACTIVITY_TYPES = [
  { value: 'page_view', label: 'Page View', category: 'navigation', icon: '👁️' },
  { value: 'scroll', label: 'Scroll', category: 'engagement', icon: '📜' },
  { value: 'click', label: 'Click', category: 'engagement', icon: '👆' },
  { value: 'download', label: 'Download', category: 'conversion', icon: '⬇️' },
  { value: 'form_submit', label: 'Form Submit', category: 'conversion', icon: '📝' },
  { value: 'form_start', label: 'Form Start', category: 'engagement', icon: '✏️' },
  { value: 'form_abandon', label: 'Form Abandon', category: 'engagement', icon: '❌' },
  { value: 'video_play', label: 'Video Play', category: 'engagement', icon: '▶️' },
  { value: 'video_complete', label: 'Video Complete', category: 'engagement', icon: '✅' },
  { value: 'chat_start', label: 'Chat Start', category: 'engagement', icon: '💬' },
  { value: 'chat_message', label: 'Chat Message', category: 'engagement', icon: '💭' },
  { value: 'search', label: 'Search', category: 'navigation', icon: '🔍' },
  { value: 'filter', label: 'Filter', category: 'navigation', icon: '🔽' },
  { value: 'pricing_view', label: 'Pricing View', category: 'conversion', icon: '💰' },
  { value: 'demo_request', label: 'Demo Request', category: 'conversion', icon: '🎯' },
  { value: 'contact_request', label: 'Contact Request', category: 'conversion', icon: '📞' },
  { value: 'newsletter_signup', label: 'Newsletter Signup', category: 'conversion', icon: '📧' },
  { value: 'webinar_register', label: 'Webinar Register', category: 'conversion', icon: '📅' },
  { value: 'webinar_attend', label: 'Webinar Attend', category: 'engagement', icon: '🎓' },
];

export const TASK_TYPES = [
  { value: 'call', label: 'Call', icon: '📞' },
  { value: 'email', label: 'Email', icon: '📧' },
  { value: 'meeting', label: 'Meeting', icon: '🤝' },
  { value: 'demo', label: 'Demo', icon: '🎯' },
  { value: 'follow_up', label: 'Follow Up', icon: '🔄' },
  { value: 'proposal', label: 'Proposal', icon: '📄' },
  { value: 'contract', label: 'Contract', icon: '📋' },
  { value: 'research', label: 'Research', icon: '🔬' },
  { value: 'admin', label: 'Admin', icon: '⚙️' },
  { value: 'other', label: 'Other', icon: '📌' },
];

export const TASK_STATUSES = [
  { value: 'pending', label: 'Pending', color: 'gray' },
  { value: 'in_progress', label: 'In Progress', color: 'blue' },
  { value: 'completed', label: 'Completed', color: 'green' },
  { value: 'cancelled', label: 'Cancelled', color: 'red' },
  { value: 'deferred', label: 'Deferred', color: 'yellow' },
];

export const TASK_PRIORITIES = [
  { value: 'low', label: 'Low', color: 'gray' },
  { value: 'medium', label: 'Medium', color: 'blue' },
  { value: 'high', label: 'High', color: 'orange' },
  { value: 'urgent', label: 'Urgent', color: 'red' },
];

export const NOTIFICATION_TYPES = [
  { value: 'intent_score_change', label: 'Intent Score Change' },
  { value: 'new_activity', label: 'New Activity' },
  { value: 'deal_stage_change', label: 'Deal Stage Change' },
  { value: 'deal_created', label: 'Deal Created' },
  { value: 'deal_won', label: 'Deal Won' },
  { value: 'deal_lost', label: 'Deal Lost' },
  { value: 'new_lead', label: 'New Lead' },
  { value: 'lead_assigned', label: 'Lead Assigned' },
  { value: 'task_assigned', label: 'Task Assigned' },
  { value: 'task_due', label: 'Task Due' },
  { value: 'task_overdue', label: 'Task Overdue' },
  { value: 'meeting_scheduled', label: 'Meeting Scheduled' },
  { value: 'meeting_reminder', label: 'Meeting Reminder' },
  { value: 'email_opened', label: 'Email Opened' },
  { value: 'email_clicked', label: 'Email Clicked' },
  { value: 'form_submission', label: 'Form Submission' },
  { value: 'demo_requested', label: 'Demo Requested' },
  { value: 'pricing_viewed', label: 'Pricing Viewed' },
  { value: 'competitor_mentioned', label: 'Competitor Mentioned' },
];

export const INTEGRATION_TYPES = [
  { value: 'crm', label: 'CRM' },
  { value: 'marketing_automation', label: 'Marketing Automation' },
  { value: 'email', label: 'Email' },
  { value: 'calendar', label: 'Calendar' },
  { value: 'video_conferencing', label: 'Video Conferencing' },
  { value: 'chat', label: 'Chat' },
  { value: 'analytics', label: 'Analytics' },
  { value: 'erp', label: 'ERP' },
  { value: 'ecommerce', label: 'E-commerce' },
  { value: 'accounting', label: 'Accounting' },
  { value: 'customer_support', label: 'Customer Support' },
  { value: 'social_media', label: 'Social Media' },
  { value: 'advertising', label: 'Advertising' },
  { value: 'webhook', label: 'Webhook' },
  { value: 'custom', label: 'Custom' },
];

export const DEPARTMENTS = [
  { value: 'executive', label: 'Executive' },
  { value: 'sales', label: 'Sales' },
  { value: 'marketing', label: 'Marketing' },
  { value: 'operations', label: 'Operations' },
  { value: 'finance', label: 'Finance' },
  { value: 'it', label: 'IT' },
  { value: 'procurement', label: 'Procurement' },
  { value: 'other', label: 'Other' },
];

export const SENIORITIES = [
  { value: 'c_level', label: 'C-Level' },
  { value: 'vp', label: 'VP' },
  { value: 'director', label: 'Director' },
  { value: 'manager', label: 'Manager' },
  { value: 'individual_contributor', label: 'Individual Contributor' },
  { value: 'unknown', label: 'Unknown' },
];

export const CURRENCIES = [
  { value: 'INR', label: '₹ INR' },
  { value: 'USD', label: '$ USD' },
  { value: 'EUR', label: '€ EUR' },
  { value: 'GBP', label: '£ GBP' },
];

export const PAGINATION_DEFAULT_PAGE_SIZE = 20;
export const PAGINATION_MAX_PAGE_SIZE = 100;

export const DATE_FORMATS = {
  DISPLAY: 'MMM dd, yyyy',
  DISPLAY_TIME: 'MMM dd, yyyy HH:mm',
  INPUT: 'yyyy-MM-dd',
  INPUT_TIME: 'yyyy-MM-ddTHH:mm',
  ISO: "yyyy-MM-dd'T'HH:mm:ss.SSSxxx",
};

export const NOTIFICATION_CHANNELS = [
  { value: 'in_app', label: 'In-App' },
  { value: 'email', label: 'Email' },
  { value: 'push', label: 'Push' },
  { value: 'sms', label: 'SMS' },
];

export const INTEGRATION_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'pending', label: 'Pending Setup' },
  { value: 'error', label: 'Error' },
  { value: 'testing', label: 'Testing' },
];

export const ROLE_PERMISSIONS = {
  admin: ['*'],
  sales_manager: [
    'companies:*', 'contacts:*', 'deals:*', 'pipeline:*', 'activities:*',
    'intent_scores:*', 'tasks:*', 'campaigns:*', 'reports:*', 'notifications:*',
    'users:read', 'users:update', 'settings:read', 'settings:update',
  ],
  marketing_manager: [
    'companies:read', 'contacts:*', 'activities:*', 'intent_scores:*',
    'campaigns:*', 'reports:*', 'notifications:*', 'settings:read',
  ],
  sales_rep: [
    'companies:read', 'contacts:read', 'contacts:create', 'contacts:update',
    'deals:*', 'pipeline:*', 'activities:read', 'intent_scores:read',
    'tasks:*', 'notifications:*', 'settings:read',
  ],
  marketing_analyst: [
    'companies:read', 'contacts:read', 'activities:*', 'intent_scores:*',
    'campaigns:read', 'reports:read', 'notifications:*', 'settings:read',
  ],
  viewer: [
    'companies:read', 'contacts:read', 'deals:read', 'activities:read',
    'intent_scores:read', 'campaigns:read', 'reports:read', 'notifications:read',
    'settings:read',
  ],
};