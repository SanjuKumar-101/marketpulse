import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { initTracking, trackPageView, trackDownload, trackFormStart, trackFormSubmit, trackPricingView, trackDemoRequest, trackContactRequest } from './tracking';

const pages = [
  { path: '/', title: 'Home - MarketPulse ERP', name: 'Home' },
  { path: '/features', title: 'Features - MarketPulse ERP', name: 'Features' },
  { path: '/pricing', title: 'Pricing - MarketPulse ERP', name: 'Pricing' },
  { path: '/demo', title: 'Book a Demo - MarketPulse ERP', name: 'Book Demo' },
  { path: '/resources/erp-guide', title: 'ERP Selection Guide for Jewellers', name: 'ERP Guide' },
  { path: '/resources/case-study-sparkle-gems', title: 'Case Study: Sparkle Gems', name: 'Case Study' },
  { path: '/blog/inventory-management', title: 'Inventory Management Best Practices', name: 'Blog' },
  { path: '/comparison', title: 'Compare ERP Solutions', name: 'Comparison' },
];

function Layout({ children }) {
  const location = useLocation();

  useEffect(() => {
    trackPageView();
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-white">
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-200">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-label="Main navigation">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-2" aria-label="MarketPulse ERP Home">
              <div className="w-10 h-10 rounded-xl bg-primary-600 flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              </div>
              <span className="font-bold text-xl text-gray-900">MarketPulse ERP</span>
            </Link>

            <div className="hidden md:flex items-center gap-8">
              {pages.map(page => (
                <Link
                  key={page.path}
                  to={page.path}
                  className={`text-sm font-medium transition-colors ${
                    location.pathname === page.path
                      ? 'text-primary-600'
                      : 'text-gray-600 hover:text-primary-600'
                  }`}
                >
                  {page.name}
                </Link>
              ))}
            </div>

            <div className="hidden md:flex items-center gap-4">
              <Link to="/demo" className="text-sm font-medium text-primary-600 hover:text-primary-700">Book Demo</Link>
              <a
                href="https://marketpulse.com/login"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary text-sm py-2 px-4"
              >
                Login
              </a>
            </div>
          </div>
        </nav>
      </header>

      <main className="pt-16" id="main-content">
        {children}
      </main>

      <footer className="bg-gray-900 text-gray-400 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-white font-semibold mb-4">MarketPulse ERP</h3>
              <p className="text-sm">The complete ERP solution for jewellery manufacturers, wholesalers, and retailers.</p>
            </div>
            <div>
              <h4 className="text-white font-medium mb-4">Product</h4>
              <ul className="space-y-2 text-sm">
                <li><Link to="/features" className="hover:text-white">Features</Link></li>
                <li><Link to="/pricing" className="hover:text-white">Pricing</Link></li>
                <li><Link to="/comparison" className="hover:text-white">Compare</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-medium mb-4">Resources</h4>
              <ul className="space-y-2 text-sm">
                <li><Link to="/resources/erp-guide" className="hover:text-white">ERP Guide</Link></li>
                <li><Link to="/blog/inventory-management" className="hover:text-white">Blog</Link></li>
                <li><Link to="/resources/case-study-sparkle-gems" className="hover:text-white">Case Studies</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-medium mb-4">Company</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-white">About</a></li>
                <li><a href="#" className="hover:text-white">Contact</a></li>
                <li><a href="#" className="hover:text-white">Careers</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-sm">
            © 2026 MarketPulse. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

function Home() {
  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-br from-primary-50 via-white to-secondary-50 py-20 lg:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 tracking-tight">
              ERP Built for <span className="text-primary-600">Jewellery Business</span>
            </h1>
            <p className="mt-6 text-lg text-gray-600">
              Streamline inventory, manufacturing, sales, and compliance with the only ERP designed specifically for diamond, gold, and gemstone businesses.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/demo" className="btn btn-primary text-lg px-8 py-3" onClick={trackDemoRequest}>
                Book a Free Demo
              </Link>
              <Link to="/pricing" className="btn btn-outline text-lg px-8 py-3" onClick={trackPricingView}>
                View Pricing
              </Link>
            </div>
            <div className="mt-10 flex items-center gap-8 text-sm text-gray-500">
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-success-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                <span>500+ Jewellery businesses</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-success-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                <span>99.9% Uptime</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-success-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                <span>GST Compliant</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900">Everything You Need to Run Your Jewellery Business</h2>
            <p className="mt-4 text-lg text-gray-600 max-w-2xl mx-auto">From rough diamond procurement to finished goods retail, MarketPulse ERP covers every aspect of your operations.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              { icon: '💎', title: 'Diamond & Gemstone Inventory', desc: 'Track every stone with 4Cs, certificates, origin, and real-time valuation.' },
              { icon: '🏭', title: 'Manufacturing Management', desc: 'Job work tracking, WIP monitoring, artisan productivity, and loss calculation.' },
              { icon: '💰', title: 'Gold & Metal Accounting', desc: 'Real-time gold rate integration, making charges, wastage, and hallmarking.' },
              { icon: '📦', title: 'Multi-location Stock', desc: 'Warehouse, showroom, and branch-wise stock with transfer management.' },
              { icon: '🧾', title: 'GST & Compliance', desc: 'Auto-generated GSTR-1/3B, e-invoicing, e-way bills, and TCS/TDS compliance.' },
              { icon: '📊', title: 'Business Intelligence', desc: 'Real-time dashboards for sales, inventory aging, profitability, and trends.' },
            ].map((feature, i) => (
              <div key={i} className="p-6 bg-gray-50 rounded-xl border border-gray-200 hover:border-primary-300 transition-colors">
                <div className="text-4xl mb-4">{feature.icon}</div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900">Trusted by Leading Jewellery Brands</h2>
            <p className="mt-4 text-lg text-gray-600 max-w-2xl mx-auto">Join hundreds of jewellery manufacturers, wholesalers, and retailers who trust MarketPulse ERP.</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {['Sparkle Gems', 'Royal Jewels Wholesale', 'Diamond Palace Retail', 'Gemstone Global Traders', 'Precious Metals Refinery', 'Eternal Sparkle Jewellers', 'Gold Standard Wholesale', 'JewelleryTech Solutions'].map((name, i) => (
              <div key={i} className="p-6 bg-white rounded-xl border border-gray-200 text-center">
                <p className="font-semibold text-gray-900">{name}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-primary-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white">Ready to Transform Your Jewellery Business?</h2>
          <p className="mt-4 text-lg text-primary-100 max-w-2xl mx-auto">Join 500+ jewellery businesses using MarketPulse ERP. Book a personalized demo today.</p>
          <div className="mt-8 flex justify-center gap-4">
            <Link to="/demo" className="btn bg-white text-primary-600 hover:bg-primary-50 text-lg px-8 py-3" onClick={trackDemoRequest}>
              Book Free Demo
            </Link>
            <Link to="/pricing" className="btn border-2 border-white text-white hover:bg-primary-700 text-lg px-8 py-3" onClick={trackPricingView}>
              View Pricing
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function Features() {
  return (
    <div className="py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">Powerful Features for Jewellery Business</h1>
          <p className="mt-4 text-lg text-gray-600 max-w-2xl mx-auto">Comprehensive modules covering every aspect of your operations.</p>
        </div>

        <div className="space-y-16">
          {[
            { title: 'Inventory Management', desc: 'Complete inventory control for diamonds, gemstones, gold, and finished jewellery.', features: ['4Cs tracking (Cut, Color, Clarity, Carat)', 'Certificate management (GIA, IGI, HRD)', 'Real-time valuation with gold rates', 'Batch/lot tracking for compliance', 'Multi-location stock with transfers', 'Aging analysis and slow-moving alerts'] },
            { title: 'Manufacturing & Job Work', desc: 'End-to-end production management from design to finished goods.', features: ['Job work orders and artisan assignment', 'WIP tracking at each stage', 'Gold loss/wastage calculation', 'Making charges and labour costing', 'Quality control checkpoints', 'Delivery scheduling and tracking'] },
            { title: 'Sales & Order Management', desc: 'Streamlined sales process for B2B and B2C channels.', features: ['Quotation and order management', 'Price lists by customer/category', 'Scheme and discount engine', 'Credit limit and payment tracking', 'E-invoicing and e-way bills', 'Customer portal for orders'] },
            { title: 'Accounting & GST', desc: 'Complete financial management with Indian compliance built-in.', features: ['Multi-entity accounting', 'Auto GSTR-1/3B generation', 'TDS/TCS compliance', 'Fixed asset management', 'Bank reconciliation', 'Financial reports and MIS'] },
          ].map((module, i) => (
            <div key={i} className="grid lg:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">{module.title}</h2>
                <p className="mt-4 text-gray-600">{module.desc}</p>
                <ul className="mt-6 space-y-3">
                  {module.features.map((feature, j) => (
                    <li key={j} className="flex items-center gap-3 text-gray-700">
                      <svg className="w-5 h-5 text-success-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-gray-100 rounded-xl p-8 aspect-video flex items-center justify-center">
                <div className="text-center text-gray-500">
                  <svg className="w-16 h-16 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                  <p>Dashboard Preview</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Pricing() {
  return (
    <div className="py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">Simple, Transparent Pricing</h1>
          <p className="mt-4 text-lg text-gray-600 max-w-2xl mx-auto">Choose the plan that fits your business. All plans include core ERP modules.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {[
            { name: 'Starter', price: '₹15,000', period: '/month', desc: 'For small jewellery retailers', features: ['Up to 5 users', 'Inventory management', 'Sales & billing', 'Basic GST reports', 'Email support', 'Mobile app access'], cta: 'Start Free Trial', popular: false },
            { name: 'Professional', price: '₹45,000', period: '/month', desc: 'For growing manufacturers & wholesalers', features: ['Up to 25 users', 'All Starter features', 'Manufacturing module', 'Job work management', 'Advanced analytics', 'Priority support', 'API access'], cta: 'Get Started', popular: true },
            { name: 'Enterprise', price: 'Custom', period: '', desc: 'For large jewellery enterprises', features: ['Unlimited users', 'All Professional features', 'Multi-entity consolidation', 'Custom integrations', 'Dedicated account manager', 'SLA guarantee', 'On-premise option'], cta: 'Contact Sales', popular: false },
          ].map((plan, i) => (
            <div key={i} className={`relative rounded-2xl border-2 p-8 ${plan.popular ? 'border-primary-500 bg-primary-50' : 'border-gray-200'}`}>
              {plan.popular && <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary-600 text-white text-xs font-medium px-3 py-1 rounded-full">Most Popular</div>}
              <div className="text-center mb-6">
                <h3 className="text-xl font-bold text-gray-900">{plan.name}</h3>
                <p className="text-gray-600 text-sm mt-1">{plan.desc}</p>
              </div>
              <div className="text-center mb-6">
                <span className="text-4xl font-bold text-gray-900">{plan.price}</span>
                {plan.period && <span className="text-gray-500">{plan.period}</span>}
              </div>
              <ul className="space-y-3 mb-8">
                {plan.features.map((feature, j) => (
                  <li key={j} className="flex items-center gap-3 text-gray-700">
                    <svg className="w-5 h-5 text-success-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                    {feature}
                  </li>
                ))}
              </ul>
              <Link to="/demo" className={`btn w-full ${plan.popular ? 'btn-primary' : 'btn-outline'}`} onClick={trackDemoRequest}>
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>

        <div className="mt-16 text-center">
          <p className="text-gray-600">All plans include a 14-day free trial. No credit card required.</p>
        </div>
      </div>
    </div>
  );
}

function Demo() {
  const [formData, setFormData] = useState({
    name: '', email: '', company: '', phone: '', role: '', message: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    trackFormSubmit('demo_request', formData);
    await new Promise(r => setTimeout(r, 1000));
    setSuccess(true);
    setSubmitting(false);
  };

  if (success) {
    return (
      <div className="py-20">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <div className="w-20 h-20 bg-success-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10 text-success-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Demo Request Submitted!</h1>
          <p className="mt-4 text-gray-600">Our team will contact you within 24 hours to schedule your personalized demo.</p>
          <Link to="/" className="btn btn-primary mt-8 inline-block">Back to Home</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="py-20">
      <div className="max-w-2xl mx-auto px-4">
        <div className="text-center mb-10">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">Book Your Free Demo</h1>
          <p className="mt-4 text-gray-600">See MarketPulse ERP in action. Our experts will show you how it fits your jewellery business.</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-200 p-8 space-y-6" noValidate>
          <div className="grid sm:grid-cols-2 gap-6">
            <div>
              <label htmlFor="name" className="label">Full Name *</label>
              <input id="name" type="text" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="input" />
            </div>
            <div>
              <label htmlFor="email" className="label">Business Email *</label>
              <input id="email" type="email" required value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="input" />
            </div>
            <div>
              <label htmlFor="company" className="label">Company Name *</label>
              <input id="company" type="text" required value={formData.company} onChange={e => setFormData({...formData, company: e.target.value})} className="input" />
            </div>
            <div>
              <label htmlFor="phone" className="label">Phone Number *</label>
              <input id="phone" type="tel" required value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="input" />
            </div>
          </div>
          <div>
            <label htmlFor="role" className="label">Your Role *</label>
            <select id="role" required value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} className="input">
              <option value="">Select your role</option>
              <option value="owner">Owner / Founder</option>
              <option value="ceo">CEO / Managing Director</option>
              <option value="operations">Operations Head</option>
              <option value="finance">Finance / Accounts Head</option>
              <option value="it">IT / Systems Manager</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label htmlFor="message" className="label">Tell us about your requirements</label>
            <textarea id="message" rows={4} value={formData.message} onChange={e => setFormData({...formData, message: e.target.value})} className="input" placeholder="Number of users, specific modules needed, current pain points..." />
          </div>
          <button type="submit" disabled={submitting} className="btn btn-primary w-full py-3 text-lg">
            {submitting ? 'Scheduling...' : 'Schedule My Demo'}
          </button>
          <p className="text-center text-sm text-gray-500">By submitting, you agree to our <a href="#" className="text-primary-600">Privacy Policy</a>.</p>
        </form>
      </div>
    </div>
  );
}

function Resources() {
  return (
    <div className="py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">Resources & Guides</h1>
          <p className="mt-4 text-lg text-gray-600">Expert insights for jewellery business management.</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[
            { title: 'ERP Selection Guide for Jewellers', desc: 'Complete guide to choosing the right ERP for your jewellery business.', type: 'Guide', readTime: '15 min', path: '/resources/erp-guide' },
            { title: 'Case Study: Sparkle Gems', desc: 'How a diamond manufacturer reduced inventory costs by 30% with MarketPulse.', type: 'Case Study', readTime: '8 min', path: '/resources/case-study-sparkle-gems' },
            { title: 'Inventory Management Best Practices', desc: 'Proven strategies for diamond and gold inventory optimization.', type: 'Blog', readTime: '12 min', path: '/blog/inventory-management' },
            { title: 'GST Compliance for Jewellery', desc: 'Everything you need to know about GST, TCS, and e-invoicing.', type: 'Guide', readTime: '10 min', path: '/resources/gst-compliance' },
            { title: 'Digital Transformation in Jewellery', desc: 'How leading brands are modernizing their operations.', type: 'Whitepaper', readTime: '20 min', path: '/resources/digital-transformation' },
            { title: 'ROI Calculator', desc: 'Calculate potential savings from ERP implementation.', type: 'Tool', readTime: '5 min', path: '/tools/roi-calculator' },
          ].map((resource, i) => (
            <Link key={i} to={resource.path} className="group bg-white rounded-xl border border-gray-200 p-6 hover:border-primary-300 hover:shadow-lg transition-all">
              <div className="flex items-center gap-2 mb-3">
                <span className="badge badge-primary">{resource.type}</span>
                <span className="text-sm text-gray-500">{resource.readTime}</span>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 group-hover:text-primary-600 transition-colors">{resource.title}</h3>
              <p className="mt-2 text-gray-600">{resource.desc}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

function Comparison() {
  return (
    <div className="py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">Compare MarketPulse ERP</h1>
          <p className="mt-4 text-gray-600">See how we stack up against other solutions.</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="pb-4 font-semibold text-gray-900">Feature</th>
                <th className="pb-4 font-semibold text-gray-900 text-center">MarketPulse</th>
                <th className="pb-4 font-semibold text-gray-900 text-center">Tally / Busy</th>
                <th className="pb-4 font-semibold text-gray-900 text-center">Generic ERP</th>
                <th className="pb-4 font-semibold text-gray-900 text-center">Custom Build</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {[
                ['Diamond & Gemstone 4Cs Tracking', true, false, false, true],
                ['Gold Rate Integration & Valuation', true, false, false, true],
                ['Jewellery-Specific Job Work', true, false, false, true],
                ['Hallmarking & BIS Compliance', true, false, false, true],
                ['GST + TCS + E-invoicing', true, true, true, true],
                ['Multi-location Stock Transfers', true, true, true, true],
                ['Mobile App for Sales Team', true, false, true, true],
                ['Customer Portal', true, false, true, true],
                ['Implementation Time', '2-4 weeks', '1-2 weeks', '3-6 months', '6-12 months'],
                ['Starting Price', '₹15K/mo', '₹5K/mo', '₹50K/mo', '₹10L+'],
              ].map((row, i) => (
                <tr key={i} className={i % 2 === 0 ? 'bg-gray-50' : ''}>
                  <td className="py-4 font-medium text-gray-900">{row[0]}</td>
                  {row.slice(1).map((cell, j) => (
                    <td key={j} className="py-4 text-center">
                      {typeof cell === 'boolean' ? (
                        cell ? (
                          <svg className="w-5 h-5 text-success-500 mx-auto" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                        ) : (
                          <svg className="w-5 h-5 text-danger-500 mx-auto" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                        )
                      ) : (
                        <span className={j === 0 ? 'font-medium text-primary-600' : 'text-gray-600'}>{cell}</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-12 text-center">
          <Link to="/demo" className="btn btn-primary text-lg px-8 py-3" onClick={trackDemoRequest}>
            See MarketPulse in Action
          </Link>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';

function App() {
  useEffect(() => {
    initTracking();
  }, []);

  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/features" element={<Features />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/demo" element={<Demo />} />
          <Route path="/resources/*" element={<Resources />} />
          <Route path="/comparison" element={<Comparison />} />
          <Route path="/blog/*" element={<div className="py-20 max-w-3xl mx-auto px-4"><h1 className="text-3xl font-bold">Blog Post</h1><p className="mt-4 text-gray-600">Coming soon...</p></div>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;