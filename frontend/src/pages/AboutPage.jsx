import { Link } from 'react-router-dom'

// Every statement here must be true today. No funding, team-size, customer or accuracy
// numbers unless they are real and can be shown.
export default function AboutPage() {
  return (
    <>
      <section className="about-hero">
        <span className="corner-mark tl">[ About ] § iv</span>
        <div className="container">
          <div className="about-grid">
            <div>
              <span className="eyebrow">Why we are building this</span>
              <p className="about-quote" style={{ marginTop: 40 }}>
                <span className="drop">"</span>Most advocates in India still run their practice from a paper diary, a WhatsApp group and a folder of old drafts. That can be better.<span className="drop">„</span>
              </p>
            </div>
            <div>
              <p className="lede">
                NyayAI is a small, founder-led team building a research and drafting aid for
                advocates in district and high courts. We start with the work you do every day:
                finding the right section, moving from the old codes to the new ones, and getting
                a first draft on paper.
              </p>
              <p className="lede" style={{ marginTop: 20 }}>
                We are in beta. We would rather tell you what works today than promise what doesn't.
              </p>
              <div style={{ marginTop: 32, display: 'flex', gap: 16, flexWrap: 'wrap', fontFamily: 'var(--serif)', fontSize: 30, color: 'var(--ink-3)', fontStyle: 'italic' }}>
                <span>न्याय</span>
                <span style={{ color: 'var(--ink-4)' }}>·</span>
                <span style={{ fontFamily: 'var(--tamil)' }}>நீதி</span>
                <span style={{ color: 'var(--ink-4)' }}>·</span>
                <span style={{ fontFamily: 'var(--bengali)' }}>ন্যায়</span>
                <span style={{ color: 'var(--ink-4)' }}>·</span>
                <span style={{ fontFamily: 'var(--urdu)', fontSize: 34 }}>انصاف</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingBottom: 40 }}>
        <div className="container">
          <div className="section-head">
            <div>
              <div className="section-head-label">
                Principles
                <span className="section-head-label-num">§08</span>
              </div>
            </div>
            <div>
              <h2 className="h2">What we will not compromise on.</h2>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 32 }}>
            {[
              { t: 'An advocate is in the loop.', b: 'NyayAI drafts and suggests. A qualified advocate reviews and signs. It is a research and drafting aid, not legal advice.' },
              { t: 'Show the source, or say there isn\'t one.', b: 'Legal statements point to the section they rest on. When NyayAI has no source, it says so instead of guessing.' },
              { t: 'No numbers we can\'t back.', b: 'We do not publish accuracy figures, customer counts or time savings until we have measured them and can show how.' },
              { t: 'Your data is yours.', b: 'Your matters stay private to your account. You can delete your account and data at any time.' },
            ].map((p, i) => (
              <div key={i} style={{ padding: '32px 0', borderTop: '1px solid var(--rule)' }}>
                <div style={{ fontFamily: 'var(--serif)', fontSize: 26, letterSpacing: '-0.01em', fontStyle: 'italic', marginBottom: 14, color: 'var(--ink)' }}>{p.t}</div>
                <div style={{ fontSize: 14, color: 'var(--ink-3)', lineHeight: 1.65, maxWidth: '54ch' }}>{p.b}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="cta-block">
        <div className="container">
          <div className="eyebrow" style={{ justifyContent: 'center' }}>In beta · Founding members</div>
          <h2 className="h1" style={{ margin: '24px auto 24px', maxWidth: '18ch' }}>
            Put <em className="italic gold">nyaya</em> in the hands of your practice.
          </h2>
          <p className="lede" style={{ margin: '0 auto 36px', maxWidth: '54ch' }}>
            Start free. The first 50 advocates pay ₹499 a month, kept while they stay subscribed.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            <Link to="/register" className="btn btn-primary btn-lg">Join the beta <span>→</span></Link>
            <Link to="/pricing" className="btn btn-ghost btn-lg">View pricing</Link>
          </div>
        </div>
      </section>
    </>
  )
}
