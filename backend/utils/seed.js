import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { config } from '../config/env.js';
import User from '../models/User.js';
import Company from '../models/Company.js';
import Contact from '../models/Contact.js';
import Activity from '../models/Activity.js';
import IntentScore from '../models/IntentScore.js';
import Deal from '../models/Deal.js';
import Campaign from '../models/Campaign.js';
import Task from '../models/Task.js';
import Notification from '../models/Notification.js';
import Integration from '../models/Integration.js';
import connectDB from '../config/db.js';

const jewelleryCompanies = [
  {
    name: 'Sparkle Gems Pvt Ltd',
    domain: 'sparklegems.com',
    industry: 'jewellery_manufacturing',
    companySize: '51-200',
    annualRevenue: '$10M-$50M',
    headquarters: { city: 'Mumbai', state: 'Maharashtra', country: 'India' },
    phone: '+91-22-12345678',
    website: 'https://sparklegems.com',
    description: 'Leading manufacturer of diamond and gold jewellery with 25+ years of experience.',
    technologies: ['ERPNext', 'Tally', 'Shopify'],
    accountTier: 'target',
    tags: ['diamond', 'gold', 'manufacturing', 'export'],
  },
  {
    name: 'Royal Jewels Wholesale',
    domain: 'royaljewelswholesale.com',
    industry: 'jewellery_wholesale',
    companySize: '201-500',
    annualRevenue: '$100M-$500M',
    headquarters: { city: 'Surat', state: 'Gujarat', country: 'India' },
    phone: '+91-261-2345678',
    website: 'https://royaljewelswholesale.com',
    description: 'One of India\'s largest wholesale jewellery distributors serving 5000+ retailers.',
    technologies: ['SAP Business One', 'Magento', 'QuickBooks'],
    accountTier: 'engaged',
    tags: ['wholesale', 'distribution', 'b2b', 'surat'],
  },
  {
    name: 'Diamond Palace Retail',
    domain: 'diamondpalace.in',
    industry: 'jewellery_retail',
    companySize: '51-200',
    annualRevenue: '$10M-$50M',
    headquarters: { city: 'Delhi', state: 'Delhi', country: 'India' },
    phone: '+91-11-34567890',
    website: 'https://diamondpalace.in',
    description: 'Premium retail chain with 15 stores across North India specializing in bridal jewellery.',
    technologies: ['Lightspeed', 'Zoho CRM', 'Google Ads'],
    accountTier: 'qualified',
    tags: ['retail', 'bridal', 'chain', 'north-india'],
  },
  {
    name: 'Gemstone Global Traders',
    domain: 'gemstoneglobal.com',
    industry: 'gemstone_trading',
    companySize: '11-50',
    annualRevenue: '$1M-$10M',
    headquarters: { city: 'Jaipur', state: 'Rajasthan', country: 'India' },
    phone: '+91-141-4567890',
    website: 'https://gemstoneglobal.com',
    description: 'Certified gemstone trader dealing in precious and semi-precious stones.',
    technologies: ['Custom ERP', 'Tally', 'WhatsApp Business'],
    accountTier: 'target',
    tags: ['gemstones', 'trading', 'certified', 'jaipur'],
  },
  {
    name: 'Precious Metals Refinery',
    domain: 'preciousmetalsrefinery.com',
    industry: 'precious_metals',
    companySize: '51-200',
    annualRevenue: '$500M+',
    headquarters: { city: 'Ahmedabad', state: 'Gujarat', country: 'India' },
    phone: '+91-79-56789012',
    website: 'https://preciousmetalsrefinery.com',
    description: 'LBMA certified precious metals refinery and bullion dealer.',
    technologies: ['Oracle NetSuite', 'Custom Trading Platform', 'Bloomberg Terminal'],
    accountTier: 'opportunity',
    tags: ['refinery', 'bullion', 'LBMA', 'gold', 'silver'],
  },
  {
    name: 'JewelleryTech Solutions',
    domain: 'jewellerytech.io',
    industry: 'jewellery_software',
    companySize: '11-50',
    annualRevenue: '$1M-$10M',
    headquarters: { city: 'Bangalore', state: 'Karnataka', country: 'India' },
    phone: '+91-80-67890123',
    website: 'https://jewellerytech.io',
    description: 'SaaS platform for jewellery inventory, POS, and manufacturing management.',
    technologies: ['AWS', 'React', 'Node.js', 'PostgreSQL', 'Stripe'],
    accountTier: 'customer',
    tags: ['software', 'saas', 'pos', 'inventory', 'manufacturing'],
  },
  {
    name: 'Eternal Sparkle Jewellers',
    domain: 'eternalsparkle.com',
    industry: 'jewellery_retail',
    companySize: '11-50',
    annualRevenue: '$1M-$10M',
    headquarters: { city: 'Chennai', state: 'Tamil Nadu', country: 'India' },
    phone: '+91-44-78901234',
    website: 'https://eternalsparkle.com',
    description: 'Family-owned jewellery retailer specializing in traditional South Indian designs.',
    technologies: ['Tally', 'WhatsApp Business', 'Instagram Shopping'],
    accountTier: 'target',
    tags: ['retail', 'traditional', 'south-india', 'family-owned'],
  },
  {
    name: 'Gold Standard Wholesale',
    domain: 'goldstandardwholesale.com',
    industry: 'jewellery_wholesale',
    companySize: '51-200',
    annualRevenue: '$100M-$500M',
    headquarters: { city: 'Kolkata', state: 'West Bengal', country: 'India' },
    phone: '+91-33-89012345',
    website: 'https://goldstandardwholesale.com',
    description: 'Leading gold jewellery wholesaler with pan-India distribution network.',
    technologies: ['Microsoft Dynamics', 'B2B Portal', 'Tally'],
    accountTier: 'engaged',
    tags: ['wholesale', 'gold', 'kolkata', 'distribution'],
  },
];

const seedDatabase = async () => {
  try {
    await connectDB();

    console.log('Clearing existing data...');
    await Promise.all([
      User.deleteMany({}),
      Company.deleteMany({}),
      Contact.deleteMany({}),
      Activity.deleteMany({}),
      IntentScore.deleteMany({}),
      Deal.deleteMany({}),
      Campaign.deleteMany({}),
      Task.deleteMany({}),
      Notification.deleteMany({}),
      Integration.deleteMany({}),
    ]);

    console.log('Creating admin user...');
    const adminUser = await User.create({
      email: 'admin@marketpulse.com',
      password: 'Admin@123',
      firstName: 'Admin',
      lastName: 'User',
      role: 'admin',
      isActive: true,
      emailVerified: true,
    });

    console.log('Creating additional users...');
    const users = await User.create([
      {
        email: 'sales.manager@marketpulse.com',
        password: 'Sales@123',
        firstName: 'Rajesh',
        lastName: 'Kumar',
        role: 'sales_manager',
        isActive: true,
      },
      {
        email: 'marketing.manager@marketpulse.com',
        password: 'Marketing@123',
        firstName: 'Priya',
        lastName: 'Sharma',
        role: 'marketing_manager',
        isActive: true,
      },
      {
        email: 'sales.rep1@marketpulse.com',
        password: 'Sales@123',
        firstName: 'Amit',
        lastName: 'Patel',
        role: 'sales_rep',
        isActive: true,
      },
      {
        email: 'sales.rep2@marketpulse.com',
        password: 'Sales@123',
        firstName: 'Sneha',
        lastName: 'Reddy',
        role: 'sales_rep',
        isActive: true,
      },
      {
        email: 'marketing.analyst@marketpulse.com',
        password: 'Marketing@123',
        firstName: 'Vikram',
        lastName: 'Singh',
        role: 'marketing_analyst',
        isActive: true,
      },
    ]);

    const salesManager = users[0];
    const marketingManager = users[1];
    const salesRep1 = users[2];
    const salesRep2 = users[3];
    const marketingAnalyst = users[4];

    console.log('Creating companies...');
    const companies = [];
    for (let i = 0; i < jewelleryCompanies.length; i++) {
      const owner = i % 2 === 0 ? salesManager : salesRep1;
      const company = await Company.create({
        ...jewelleryCompanies[i],
        owner: owner._id,
      });
      companies.push(company);
    }

    console.log('Creating contacts...');
    const contacts = [];
    for (const company of companies) {
      const numContacts = Math.floor(Math.random() * 3) + 2;
      for (let j = 0; j < numContacts; j++) {
        const contact = await Contact.create({
          firstName: ['Rajesh', 'Priya', 'Amit', 'Sneha', 'Vikram', 'Anjali', 'Rohit', 'Kavya'][Math.floor(Math.random() * 8)],
          lastName: ['Kumar', 'Sharma', 'Patel', 'Reddy', 'Singh', 'Gupta', 'Joshi', 'Nair'][Math.floor(Math.random() * 8)],
          email: `contact${j}@${company.domain}`,
          phone: `+91-98765${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`,
          title: ['CEO', 'CTO', 'VP Operations', 'Purchase Manager', 'IT Director', 'Finance Head'][Math.floor(Math.random() * 6)],
          department: ['executive', 'it', 'operations', 'procurement', 'finance'][Math.floor(Math.random() * 5)],
          seniority: ['c_level', 'vp', 'director', 'manager'][Math.floor(Math.random() * 4)],
          company: company._id,
          owner: company.owner,
          leadStatus: ['new', 'contacted', 'qualified', 'nurturing'][Math.floor(Math.random() * 4)],
          leadSource: ['website', 'linkedin', 'referral', 'event', 'demo_erp_site'][Math.floor(Math.random() * 5)],
          isDecisionMaker: j === 0,
          isPrimary: j === 0,
        });
        contacts.push(contact);
      }
    }

    console.log('Creating activities...');
    const activityTypes = ['page_view', 'download', 'form_submit', 'pricing_view', 'demo_request', 'webinar_attend'];
    const pages = [
      { path: '/', title: 'Home - MarketPulse ERP', category: 'home' },
      { path: '/features', title: 'Features - MarketPulse ERP', category: 'features' },
      { path: '/pricing', title: 'Pricing - MarketPulse ERP', category: 'pricing' },
      { path: '/demo', title: 'Book a Demo - MarketPulse ERP', category: 'demo' },
      { path: '/resources/erp-guide', title: 'ERP Selection Guide for Jewellers', category: 'resource' },
      { path: '/resources/case-study-sparkle-gems', title: 'Case Study: Sparkle Gems', category: 'case_study' },
      { path: '/blog/inventory-management', title: 'Inventory Management Best Practices', category: 'blog' },
      { path: '/comparison', title: 'Compare ERP Solutions', category: 'comparison' },
    ];

    for (let i = 0; i < 200; i++) {
      const company = companies[Math.floor(Math.random() * companies.length)];
      const companyContacts = contacts.filter(c => c.company.toString() === company._id.toString());
      const contact = companyContacts.length > 0 ? companyContacts[Math.floor(Math.random() * companyContacts.length)] : null;
      const page = pages[Math.floor(Math.random() * pages.length)];
      const type = activityTypes[Math.floor(Math.random() * activityTypes.length)];

      const daysAgo = Math.floor(Math.random() * 30);
      const hoursAgo = Math.floor(Math.random() * 24);
      const minutesAgo = Math.floor(Math.random() * 60);
      const createdAt = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000 - hoursAgo * 60 * 60 * 1000 - minutesAgo * 60 * 1000);

      await Activity.create({
        sessionId: `session_${Math.random().toString(36).substr(2, 9)}`,
        anonymousId: `anon_${Math.random().toString(36).substr(2, 9)}`,
        company: company._id,
        contact: contact?._id,
        type,
        category: ['page_view', 'scroll', 'click', 'search'].includes(type) ? 'navigation' :
                  ['download', 'form_submit', 'demo_request', 'contact_request'].includes(type) ? 'conversion' : 'engagement',
        url: `https://marketpulse-erp.com${page.path}`,
        referrer: i > 0 ? `https://marketpulse-erp.com${pages[Math.floor(Math.random() * pages.length)].path}` : 'https://www.google.com/',
        pageTitle: page.title,
        pagePath: page.path,
        utmSource: ['google', 'linkedin', 'direct', 'email', 'referral'][Math.floor(Math.random() * 5)],
        utmMedium: ['organic', 'cpc', 'social', 'email'][Math.floor(Math.random() * 4)],
        utmCampaign: ['brand_awareness', 'lead_gen', 'retargeting', 'demo_erp_site'][Math.floor(Math.random() * 4)],
        duration: type === 'page_view' ? Math.floor(Math.random() * 300) : 0,
        scrollDepth: type === 'page_view' ? Math.floor(Math.random() * 100) : undefined,
        downloadFile: type === 'download' ? 'ERP_Selection_Guide.pdf' : undefined,
        formData: type === 'form_submit' ? { name: 'Demo Request', fields: ['name', 'email', 'company', 'phone'] } : undefined,
        metadata: { pageCategory: page.category },
        ipAddress: `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        deviceType: ['desktop', 'mobile', 'tablet'][Math.floor(Math.random() * 3)],
        browser: ['Chrome', 'Firefox', 'Safari', 'Edge'][Math.floor(Math.random() * 4)],
        os: ['Windows', 'macOS', 'Linux', 'Android', 'iOS'][Math.floor(Math.random() * 5)],
        country: 'India',
        region: company.headquarters.state,
        city: company.headquarters.city,
        isIdentified: true,
        intentPoints: type === 'page_view' ? 1 : type === 'download' ? 10 : type === 'form_submit' ? 25 : type === 'pricing_view' ? 15 : type === 'demo_request' ? 50 : 20,
        createdAt,
      });
    }

    console.log('Calculating intent scores...');
    for (const company of companies) {
      const activities = await Activity.find({ company: company._id }).lean();

      let score = 0;
      const breakdown = {
        pageViews: { count: 0, points: 0, weight: 1 },
        timeOnSite: { totalSeconds: 0, points: 0, weight: 0.1 },
        downloads: { count: 0, points: 0, weight: 10, files: [] },
        formSubmissions: { count: 0, points: 0, weight: 25, forms: [] },
        repeatVisits: { count: 0, points: 0, weight: 5 },
        pricingPageViews: { count: 0, points: 0, weight: 15 },
        demoRequests: { count: 0, points: 0, weight: 50 },
      };

      const uniqueSessions = new Set();
      for (const activity of activities) {
        uniqueSessions.add(activity.sessionId);
        switch (activity.type) {
          case 'page_view':
            breakdown.pageViews.count++;
            breakdown.pageViews.points += 1;
            breakdown.timeOnSite.totalSeconds += activity.duration || 0;
            break;
          case 'download':
            breakdown.downloads.count++;
            breakdown.downloads.points += 10;
            if (activity.downloadFile) breakdown.downloads.files.push(activity.downloadFile);
            break;
          case 'form_submit':
            breakdown.formSubmissions.count++;
            breakdown.formSubmissions.points += 25;
            break;
          case 'pricing_view':
            breakdown.pricingPageViews.count++;
            breakdown.pricingPageViews.points += 15;
            break;
          case 'demo_request':
            breakdown.demoRequests.count++;
            breakdown.demoRequests.points += 50;
            break;
        }
      }

      breakdown.timeOnSite.points = Math.round(breakdown.timeOnSite.totalSeconds * 0.1 / 60);
      breakdown.repeatVisits.count = uniqueSessions.size - 1;
      breakdown.repeatVisits.points = breakdown.repeatVisits.count * 5;

      score = Math.min(
        breakdown.pageViews.points +
        breakdown.timeOnSite.points +
        breakdown.downloads.points +
        breakdown.formSubmissions.points +
        breakdown.repeatVisits.points +
        breakdown.pricingPageViews.points +
        breakdown.demoRequests.points,
        100
      );

      const grade = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : score >= 40 ? 'D' : 'F';

      await IntentScore.create({
        company: company._id,
        score,
        grade,
        trend: 'stable',
        breakdown,
        signals: [],
        topPages: [],
        engagementVelocity: { dailyAverage: 0, weeklyAverage: 0, monthlyAverage: 0, trend: 'steady' },
        timeWindow: { start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), end: new Date() },
      });

      await Company.findByIdAndUpdate(company._id, {
        'intentScore.current': score,
        'intentScore.trend': 'stable',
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
      });
    }

    console.log('Creating deals...');
    const stages = ['prospecting', 'qualification', 'needs_analysis', 'proposal', 'negotiation', 'closed_won'];
    const sources = ['inbound', 'outbound', 'referral', 'demo_erp_site', 'event'];

    for (let i = 0; i < 15; i++) {
      const company = companies[Math.floor(Math.random() * companies.length)];
      const companyContacts = contacts.filter(c => c.company.toString() === company._id.toString());
      const primaryContact = companyContacts.length > 0 ? companyContacts[Math.floor(Math.random() * companyContacts.length)] : null;
      const owner = [salesManager, salesRep1, salesRep2][Math.floor(Math.random() * 3)];
      const stage = stages[Math.floor(Math.random() * stages.length)];
      const value = Math.floor(Math.random() * 5000000) + 500000;

      await Deal.create({
        name: `ERP Implementation - ${company.name}`,
        company: company._id,
        primaryContact: primaryContact?._id,
        owner: owner._id,
        stage,
        value: { amount: value, currency: 'INR' },
        probability: stage === 'closed_won' ? 100 : stage === 'negotiation' ? 75 : stage === 'proposal' ? 50 : stage === 'needs_analysis' ? 30 : stage === 'qualification' ? 15 : 10,
        expectedCloseDate: new Date(Date.now() + Math.floor(Math.random() * 90) * 24 * 60 * 60 * 1000),
        source: sources[Math.floor(Math.random() * sources.length)],
        description: `ERP software implementation for ${company.name} - ${company.industry.replace('_', ' ')}`,
        nextStep: 'Schedule demo call',
        nextStepDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      });
    }

    console.log('Creating campaigns...');
    await Campaign.create([
      {
        name: 'Q1 2026 Jewellery ERP Awareness',
        description: 'Targeted campaign for jewellery manufacturers evaluating ERP solutions',
        type: 'email',
        status: 'active',
        owner: marketingManager._id,
        team: [marketingManager._id, marketingAnalyst._id],
        startDate: new Date('2026-01-01'),
        endDate: new Date('2026-03-31'),
        budget: { planned: 500000, spent: 125000, currency: 'INR' },
        targetAudience: {
          industries: ['jewellery_manufacturing', 'jewellery_wholesale'],
          companySizes: ['51-200', '201-500'],
          accountTiers: ['target', 'engaged'],
        },
        targetCompanies: companies.filter(c => ['jewellery_manufacturing', 'jewellery_wholesale'].includes(c.industry)).map(c => c._id),
        content: {
          subject: 'Transform Your Jewellery Business with MarketPulse ERP',
          ctaText: 'Book a Demo',
          ctaUrl: 'https://marketpulse-erp.com/demo',
        },
        metrics: { sent: 5000, delivered: 4850, opened: 1200, clicked: 300, bounced: 150, unsubscribed: 25, conversions: 45, revenue: 2250000 },
      },
      {
        name: 'LinkedIn Retargeting - Demo Requests',
        description: 'Retargeting visitors who viewed pricing page',
        type: 'linkedin',
        status: 'active',
        owner: marketingManager._id,
        team: [marketingManager._id],
        startDate: new Date('2026-01-15'),
        budget: { planned: 300000, spent: 75000, currency: 'INR' },
        targetAudience: {
          accountTiers: ['engaged', 'qualified'],
        },
        content: {
          ctaText: 'See Pricing',
          ctaUrl: 'https://marketpulse-erp.com/pricing',
        },
        metrics: { sent: 0, delivered: 0, opened: 0, clicked: 1500, bounced: 0, unsubscribed: 0, conversions: 28, revenue: 1400000 },
      },
      {
        name: 'Jewellery Trade Show 2026',
        description: 'Lead generation at India International Jewellery Show',
        type: 'event',
        status: 'completed',
        owner: marketingManager._id,
        team: [marketingManager._id, salesManager._id, salesRep1._id, salesRep2._id],
        startDate: new Date('2026-02-01'),
        endDate: new Date('2026-02-05'),
        budget: { planned: 1000000, spent: 950000, currency: 'INR' },
        targetAudience: {
          industries: ['jewellery_manufacturing', 'jewellery_wholesale', 'jewellery_retail', 'gemstone_trading'],
        },
        metrics: { sent: 0, delivered: 0, opened: 0, clicked: 0, bounced: 0, unsubscribed: 0, conversions: 65, revenue: 3250000 },
      },
    ]);

    console.log('Creating tasks...');
    for (let i = 0; i < 20; i++) {
      const company = companies[Math.floor(Math.random() * companies.length)];
      const assignee = [salesManager, salesRep1, salesRep2][Math.floor(Math.random() * 3)];
      const types = ['call', 'email', 'meeting', 'demo', 'follow_up', 'proposal'];
      const statuses = ['pending', 'in_progress', 'completed'];
      const priorities = ['low', 'medium', 'high', 'urgent'];

      await Task.create({
        title: `${types[Math.floor(Math.random() * types.types?.length || Math.floor(Math.random() * types.length))].charAt(0).toUpperCase() + types[Math.floor(Math.random() * types.length)].slice(1)} - ${company.name}`,
        description: `Follow up with ${company.name} regarding ERP evaluation`,
        type: types[Math.floor(Math.random() * types.length)],
        status: statuses[Math.floor(Math.random() * statuses.length)],
        priority: priorities[Math.floor(Math.random() * priorities.length)],
        assignee: assignee._id,
        creator: salesManager._id,
        relatedEntity: { type: 'company', id: company._id },
        dueDate: new Date(Date.now() + Math.floor(Math.random() * 14) * 24 * 60 * 60 * 1000),
      });
    }

    console.log('Creating notifications...');
    for (let i = 0; i < 10; i++) {
      const recipient = [salesManager, salesRep1, salesRep2, marketingManager, marketingAnalyst][Math.floor(Math.random() * 5)];
      const types = ['intent_score_change', 'new_activity', 'deal_stage_change', 'task_assigned', 'demo_requested'];
      const categories = ['info', 'success', 'warning'];

      await Notification.create({
        recipient: recipient._id,
        type: types[Math.floor(Math.random() * types.length)],
        category: categories[Math.floor(Math.random() * categories.length)],
        title: `Notification ${i + 1}`,
        message: `This is a sample notification for testing purposes.`,
        actionUrl: '/dashboard',
        actionText: 'View Dashboard',
        deliveryChannels: { inApp: true, email: false },
      });
    }

    console.log('Creating integrations...');
    await Integration.create([
      {
        name: 'Salesforce CRM',
        type: 'crm',
        provider: 'salesforce',
        status: 'connected',
        config: { domain: 'marketpulse.my.salesforce.com', accountId: '00Dxxxxxxxxxxxx' },
        syncSettings: { autoSync: true, syncFrequency: 'hourly', syncDirection: 'two_way', lastSyncAt: new Date(), lastSyncStatus: 'success', recordsSynced: 1250 },
        owner: adminUser._id,
        team: [salesManager._id],
      },
      {
        name: 'HubSpot Marketing',
        type: 'marketing_automation',
        provider: 'hubspot',
        status: 'connected',
        config: { domain: 'marketpulse.hubspot.com' },
        syncSettings: { autoSync: true, syncFrequency: 'daily', syncDirection: 'one_way', lastSyncAt: new Date(), lastSyncStatus: 'success', recordsSynced: 5000 },
        owner: adminUser._id,
        team: [marketingManager._id],
      },
      {
        name: 'Gmail/Calendar',
        type: 'calendar',
        provider: 'google_calendar',
        status: 'connected',
        config: { domain: 'marketpulse.com' },
        syncSettings: { autoSync: true, syncFrequency: 'realtime', syncDirection: 'two_way', lastSyncAt: new Date(), lastSyncStatus: 'success', recordsSynced: 0 },
        owner: adminUser._id,
        team: [salesManager._id, salesRep1._id, salesRep2._id],
      },
    ]);

    console.log('\n✅ Database seeded successfully!');
    console.log('\n📊 Summary:');
    console.log(`   Users: ${await User.countDocuments()}`);
    console.log(`   Companies: ${await Company.countDocuments()}`);
    console.log(`   Contacts: ${await Contact.countDocuments()}`);
    console.log(`   Activities: ${await Activity.countDocuments()}`);
    console.log(`   Intent Scores: ${await IntentScore.countDocuments()}`);
    console.log(`   Deals: ${await Deal.countDocuments()}`);
    console.log(`   Campaigns: ${await Campaign.countDocuments()}`);
    console.log(`   Tasks: ${await Task.countDocuments()}`);
    console.log(`   Notifications: ${await Notification.countDocuments()}`);
    console.log(`   Integrations: ${await Integration.countDocuments()}`);

    console.log('\n🔐 Login Credentials:');
    console.log('   Admin: admin@marketpulse.com / Admin@123');
    console.log('   Sales Manager: sales.manager@marketpulse.com / Sales@123');
    console.log('   Marketing Manager: marketing.manager@marketpulse.com / Marketing@123');
    console.log('   Sales Rep 1: sales.rep1@marketpulse.com / Sales@123');
    console.log('   Sales Rep 2: sales.rep2@marketpulse.com / Sales@123');
    console.log('   Marketing Analyst: marketing.analyst@marketpulse.com / Marketing@123');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
};

seedDatabase();