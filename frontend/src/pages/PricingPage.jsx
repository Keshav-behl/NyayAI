import { useState } from 'react'
import { Link } from 'react-router-dom'

// Prices here must match the Plan table on the server (see docs/build-kit/steps/P13).
// Every statement on this page must be true today. No numbers or claims without evidence.
const PLANS = [
  {
    tier: 'Try it',
    name: 'Free',
    desc: 'See how NyayAI fits your practice before you pay anything.',
    monthly: 0,
    yearly: 0,
    sub: 'No card needed',
    cta: 'Join the beta',
    features: [
      { on: true, t: 'Statute research with section citations (limited daily use)' },
      { on: true, t: 'Old-to-new section lookup (IPC → BNS and more)' },
      { on: true, t: 'One draft a day' },
      { on: false, t: 'Full daily limits' },
    ],
  },
  {
    tier: 'First 50 advocates',
    name: 'Founding member',
    desc: 'Everything in Advocate at a lower price, kept for as long as you stay subscribed. Open until 31 January 2027.',
    monthly: 499,
    yearly: 4999,
    sub: 'Price kept while you stay subscribed',
    cta: 'Join the beta',
    featured: true,
    features: [
      { on: true, t: 'Everything in Advocate' },
      { on: true, t: 'Direct line to the founders for feedback' },
    ],
  },
  {
    tier: 'Individual',
    name: 'Advocate',
    desc: 'For district-court advocates who want their dates, drafts and research in one place.',
    monthly: 799,
    yearly: 7999,
    sub: 'Cancel any time; the plan runs to the end of the period',
    cta: 'Join the beta',
    features: [
      { on: true, t: 'Statute research with checked section citations' },
      { on: true, t: 'Drafts in your own Word formats' },
      { on: true, t: 'Hearing dates and reminders (rolling out in the beta)' },
      { on: true, t: 'Document summaries' },
    ],
  },
]

const FAQS = [
  { q: 'Is NyayAI legal advice?', a: 'No. NyayAI is a research and drafting aid for advocates. You stay responsible for anything you file or send.' },
  { q: 'Does it make up citations?', a: 'Answers are built from the text of Indian statutes that NyayAI retrieves for your question, and each section it shows is checked against that text. If it can\'t find a source, it says so instead of guessing. It can still be wrong, so check before you rely on it.' },
  { q: 'What does it cover today?', a: 'We are in beta. The statute library is growing every week, starting with the Acts district-court advocates use most. Judgments are not included yet.' },
  { q: 'Where is my data stored?', a: 'Today our servers and database are in the United States, and questions are processed by our AI provider. Your data is private to your account and encrypted in transit. You can delete your account and data at any time.' },
  { q: 'Can I cancel?', a: 'Yes, any time. Your plan runs to the end of the period you paid for.' },
]

function FAQ() {
  const [open, setOpen] = useState(0)
  return (
    <div style={{ border: '1px solid var(--rule)', borderRadius: 4, overflow: 'hidden' }}>
      {FAQS.map((f, i) => (
        <div key={i} style={{ borderBottom: i < FAQS.length - 1 ? '1px solid var(--rule)' : 'none' }}>
          <button
            onClick={() => setOpen(open === i ? -1 : i)}
            style={{ width: '100%', textAlign: 'left', padding: '22px 28px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: open === i ? 'var(--bg-2)' : 'transparent', transition: 'background 0.15s', cursor: 'pointer', border: 'none', color: 'var(--ink)', fontFamily: 'inherit' }}
          >
            <span style={{ fontFamily: 'var(--serif)', fontSize: 22, letterSpacing: '-0.005em' }}>{f.q}</span>
            <span style={{ fontFamily: 'var(--serif)', fontSize: 28, color: 'var(--gold)', fontStyle: 'italic', transform: open === i ? 'rotate(45deg)' : 'none', transition: 'transform 0.2s', lineHeight: 1, flexShrink: 0, marginLeft: 20 }}>+</span>
          </button>
          {open === i && (
            <div style={{ padding: '0 28px 26px', fontSize: 14.5, color: 'var(--ink-2)', lineHeight: 1.65, maxWidth: '68ch', animation: 'msgIn 0.25s ease' }}>
              {f.a}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

export default function PricingPage() {
  const [cycle, setCycle] = useState('monthly')

  return (
    <>
      <section className="fpage-hero">
        <span className="corner-mark tl">[ Pricing ] § iii</span>
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 60, alignItems: 'end' }}>
            <div>
              <span className="eyebrow">Simple pricing · In beta</span>
              <h1 className="h1" style={{ marginTop: 24, maxWidth: '16ch' }}>
                Priced for <em className="italic gold">a working advocate.</em>
              </h1>
            </div>
            <div>
              <p className="lede">
                Start free. If NyayAI earns a place in your day, the first 50 advocates pay ₹499 a month,
                kept for as long as they stay.
              </p>
              <div className="price-toggle" style={{ marginTop: 28 }}>
                <button className={cycle === 'monthly' ? 'active' : ''} onClick={() => setCycle('monthly')}>Monthly</button>
                <button className={cycle === 'yearly' ? 'active' : ''} onClick={() => setCycle('yearly')}>
                  Yearly <span className="save-badge">2 MONTHS FREE</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section style={{ padding: '20px 0 80px' }}>
        <div className="container">
          <div className="price-grid">
            {PLANS.map((p, i) => {
              const amount = cycle === 'yearly' ? p.yearly : p.monthly
              return (
                <div key={i} className={`price-card ${p.featured ? 'featured' : ''}`}>
                  <div className="price-tier">{p.tier}</div>
                  <div className="price-name">{p.name}</div>
                  <div className="price-desc">{p.desc}</div>
                  <div className="price-amount">
                    <span className="price-currency">₹</span>
                    <span className="price-num">{amount.toLocaleString('en-IN')}</span>
                    <span className="price-period">/ {amount === 0 ? 'free' : cycle === 'yearly' ? 'year' : 'month'}</span>
                  </div>
                  <div className="price-sub">{p.sub}</div>
                  <Link to="/register" className={`btn ${p.featured ? 'btn-primary' : 'btn-ghost'} price-btn`} style={{ textAlign: 'center' }}>{p.cta}</Link>
                  <div className="price-list">
                    {p.features.map((f, fi) => (
                      <div key={fi} className={`price-item ${!f.on ? 'muted' : ''}`}>{f.t}</div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="section-head-label">
                FAQ
                <span className="section-head-label-num">§04</span>
              </div>
            </div>
            <div>
              <h2 className="h2">Questions advocates ask us.</h2>
            </div>
          </div>
          <FAQ />
        </div>
      </section>
    </>
  )
}
