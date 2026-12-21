import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

const INDIAN_LANGS = [
  { word: 'न्याय', note: 'Nyāya — Hindi' },
  { word: 'நீதி', note: 'Nīti — Tamil' },
  { word: 'ন্যায়', note: 'Nyāẏa — Bengali' },
  { word: 'న్యాయం', note: 'Nyāyaṁ — Telugu' },
  { word: 'ਨਿਆਂ', note: 'Niā̃ — Punjabi' },
  { word: 'ન્યાય', note: 'Nyāy — Gujarati' },
  { word: 'ನ್ಯಾಯ', note: 'Nyāya — Kannada' },
  { word: 'നീതി', note: 'Nīti — Malayalam' },
  { word: 'न्याय', note: 'Nyāya — Marathi' },
  { word: 'انصاف', note: 'Insāf — Urdu' },
  { word: 'ନ୍ୟାୟ', note: 'Nyāẏa — Odia' },
  { word: 'Justice', note: 'English' },
]

// Example conversations shown on the landing page. They are labelled as examples
// in the UI and must stay legally accurate: statute text only, no case law.
const PROMPTS = [
  {
    q: "IPC 302 — what is the section under the new criminal law?",
    stream: [
      { type: 'p', text: "Murder was punishable under Section 302 of the Indian Penal Code. For offences committed on or after 1 July 2024, the Bharatiya Nyaya Sanhita, 2023 applies, and punishment for murder is in Section 103(1) BNS: death or imprisonment for life, and a fine.", cites: ['BNS s.103', 'IPC s.302'] },
      { type: 'p', text: "Which law applies depends on the date of the offence. Check the bare text before relying on this." },
    ],
    actions: ['Open BNS s.103', 'Open IPC s.302', 'Draft from a template'],
  },
  {
    q: "Cheque bounced. What are the steps under Section 138 NI Act?",
    stream: [
      { type: 'p', text: "Under Section 138 of the Negotiable Instruments Act, 1881, the payee must send a written demand notice within 30 days of learning that the cheque was dishonoured. The drawer then has 15 days to pay.", cites: ['NI Act s.138'] },
      { type: 'steps', items: [
        { k: 'Notice', v: 'Written demand within 30 days of the information of dishonour.' },
        { k: 'Wait', v: '15 days from receipt of the notice for payment.' },
        { k: 'Complaint', v: 'Within one month after the 15 days end (Section 142).' },
      ]},
      { type: 'p', text: "Punishment can extend to two years' imprisonment, a fine up to twice the cheque amount, or both.", cites: ['NI Act s.142'] },
    ],
    actions: ['Draft demand notice', 'Open NI Act s.138', 'Add matter to Today board'],
  },
]

const STEPS = [
  {
    num: '01',
    title: 'Ask in plain words.',
    body: 'Type a question the way you would ask a senior: a section number, an old IPC or CrPC reference, or a situation.',
    preview: [
      { tag: '→ ASK', val: '"IPC 420 under the new law?"' },
    ],
  },
  {
    num: '02',
    title: 'Answers come from the statute text.',
    body: "NyayAI searches the text of the Acts in its library and answers only from what it finds. If it can't find a source, it says so instead of guessing.",
    preview: [
      { tag: '→ SOURCE', val: 'Bare Acts from India Code' },
    ],
  },
  {
    num: '03',
    title: 'Every section it cites is checked.',
    body: 'Section citations are checked against the retrieved text before you see them. You can still be wrong if you skip reading the section, so open it.',
    preview: [
      { tag: '→ CITATIONS', val: 'Checked against retrieved text' },
    ],
  },
  {
    num: '04',
    title: 'Drafts in your own format.',
    body: 'Upload your Word format, pick the matter, and get a first draft with unknown facts clearly marked for you to fill in.',
    preview: [
      { tag: '→ DRAFT', val: 'Your format · marked for review' },
    ],
  },
]

function Cursor() {
  return <span className="cursor" />
}

function ChatDemo() {
  const [activeIdx, setActiveIdx] = useState(0)
  const [stage, setStage] = useState('idle')
  const [streamCount, setStreamCount] = useState(0)
  const [input, setInput] = useState('')
  const bodyRef = useRef(null)

  const active = PROMPTS[activeIdx]

  const runPrompt = (idx) => {
    setActiveIdx(idx)
    setStage('typing')
    setStreamCount(0)
  }

  useEffect(() => {
    if (stage === 'typing') {
      const t = setTimeout(() => setStage('streaming'), 900)
      return () => clearTimeout(t)
    }
    if (stage === 'streaming') {
      if (streamCount < active.stream.length) {
        const t = setTimeout(() => setStreamCount(c => c + 1), 420)
        return () => clearTimeout(t)
      } else {
        setStage('done')
      }
    }
  }, [stage, streamCount, activeIdx])

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight
  }, [streamCount, stage])

  useEffect(() => {
    const t = setTimeout(() => runPrompt(0), 600)
    return () => clearTimeout(t)
  }, [])

  const showingUser = stage !== 'idle'
  const shown = active.stream.slice(0, streamCount)

  return (
    <div>
      <div className="chat-card">
        <div className="chat-head">
          <div className="chat-head-left">
            <span className="chat-dot" />
            <span>NYAYAI · EXAMPLE</span>
          </div>
          <div style={{ display: 'flex', gap: 14, fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-4)', letterSpacing: '0.15em' }}>
            <span>STATUTE TEXT · BETA</span>
          </div>
        </div>

        <div className="chat-body" ref={bodyRef}>
          {showingUser && (
            <div className="msg msg-user" key={`u-${activeIdx}`}>{active.q}</div>
          )}
          {stage === 'typing' && (
            <div className="msg msg-ai" key={`t-${activeIdx}`}>
              <div className="msg-ai-role">
                <span style={{ display: 'inline-block', width: 6, height: 6, background: 'var(--gold)', borderRadius: '50%' }} />
                <span>NyayAI · reasoning</span>
              </div>
              <div className="typing"><span /><span /><span /></div>
            </div>
          )}
          {(stage === 'streaming' || stage === 'done') && (
            <div className="msg msg-ai" key={`a-${activeIdx}`}>
              <div className="msg-ai-role">
                <span style={{ display: 'inline-block', width: 6, height: 6, background: 'var(--gold)', borderRadius: '50%' }} />
                <span>NyayAI</span>
                <span style={{ color: 'var(--ink-4)', marginLeft: 8 }}>· example</span>
              </div>
              <div className="msg-ai-body">
                {shown.map((b, i) => {
                  const isLast = i === shown.length - 1 && stage === 'streaming'
                  if (b.type === 'p') {
                    return (
                      <p key={i}>
                        {b.text}
                        {b.cites && b.cites.map((c, ci) => <span key={ci} className="cite">{c}</span>)}
                        {isLast && <Cursor />}
                      </p>
                    )
                  }
                  if (b.type === 'steps') {
                    return (
                      <div key={i} style={{ display: 'grid', gap: 8, margin: '10px 0', padding: '12px 14px', border: '1px solid var(--rule)', borderRadius: 3, background: 'var(--bg)' }}>
                        {b.items.map((s, si) => (
                          <div key={si} style={{ display: 'grid', gridTemplateColumns: '64px 1fr', gap: 12, alignItems: 'start' }}>
                            <span style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.16em', color: 'var(--gold)', textTransform: 'uppercase', marginTop: 3 }}>{s.k}</span>
                            <span style={{ fontSize: 13.5, color: 'var(--ink-2)' }}>{s.v}</span>
                          </div>
                        ))}
                      </div>
                    )
                  }
                  if (b.type === 'risks') {
                    return (
                      <div key={i} style={{ border: '1px solid var(--rule)', borderRadius: 3, background: 'var(--bg)', margin: '10px 0' }}>
                        {b.items.map((r, ri) => (
                          <div key={ri} className="compliance-row" style={{ fontSize: 12.5 }}>
                            <div>
                              <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--gold)', letterSpacing: '0.15em', textTransform: 'uppercase' }}>{r.clause}</div>
                              <div style={{ color: 'var(--ink-2)', marginTop: 4 }}>{r.note}</div>
                            </div>
                            <span className="risk-dot" style={{ background: r.level === 'risk' ? '#e28a7a' : r.level === 'warn' ? 'var(--gold)' : '#9fd68f' }} />
                            <span className={`compliance-status ${r.level}`}>{r.level === 'risk' ? 'P0' : r.level === 'warn' ? 'P1' : 'OK'}</span>
                          </div>
                        ))}
                      </div>
                    )
                  }
                  return null
                })}
              </div>
              {stage === 'done' && (
                <div className="msg-ai-actions">
                  {active.actions.map((a, i) => (
                    <button key={i} className="chip">{a}</button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="chat-foot">
          <input
            className="chat-input"
            placeholder="Ask anything — a statute, a case, upload a contract..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && input.trim()) { runPrompt(0); setInput('') } }}
          />
          <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-4)', letterSpacing: '0.14em' }}>⌘ K</span>
          <button className="chat-send" onClick={() => runPrompt(0)}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M2 7h10M7 2l5 5-5 5" />
            </svg>
          </button>
        </div>
      </div>

      <div className="chat-prompts">
        <span style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.18em', color: 'var(--ink-4)', textTransform: 'uppercase', alignSelf: 'center', marginRight: 4 }}>Try:</span>
        {PROMPTS.map((p, i) => (
          <button key={i} className="prompt-chip" onClick={() => runPrompt(i)}>
            {p.q.length > 52 ? p.q.slice(0, 50) + '…' : p.q}
          </button>
        ))}
      </div>
    </div>
  )
}

function RotatingJustice() {
  const [idx, setIdx] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setIdx(i => (i + 1) % INDIAN_LANGS.length), 1800)
    return () => clearInterval(t)
  }, [])
  const cur = INDIAN_LANGS[idx]
  const fontFamily = cur.note.includes('Tamil') ? 'var(--tamil)'
    : cur.note.includes('Bengali') ? 'var(--bengali)'
    : cur.note.includes('Urdu') ? 'var(--urdu)'
    : cur.note === 'English' ? 'var(--serif)'
    : 'var(--deva)'
  return (
    <span className="hero-rotator">
      <span className="hero-rotator-inner" key={idx} style={{ fontFamily }}>{cur.word}</span>
    </span>
  )
}

function LangRibbon() {
  const doubled = [...INDIAN_LANGS, ...INDIAN_LANGS]
  return (
    <div className="lang-ribbon">
      <div className="lang-ribbon-track">
        {doubled.map((l, i) => (
          <span key={i} className="lang-word">
            <span>{l.word}</span>
            <span className="mono">{l.note}</span>
            <span style={{ color: 'var(--ink-4)', fontFamily: 'var(--mono)', fontSize: 12 }}>—</span>
          </span>
        ))}
      </div>
    </div>
  )
}

function HowItWorks() {
  const [active, setActive] = useState(0)
  return (
    <section className="section">
      <span className="corner-mark tl">[ 02 ] Method</span>
      <div className="container">
        <div className="section-head">
          <div>
            <div className="section-head-label">
              How it works
              <span className="section-head-label-num">§02</span>
            </div>
          </div>
          <div>
            <h2 className="h2">How NyayAI works today.</h2>
            <p className="lede" style={{ marginTop: 20 }}>
              NyayAI is in beta. Here is what it does now, in four steps.
            </p>
          </div>
        </div>

        <div className="steps">
          {STEPS.map((s, i) => (
            <div key={i} className={`step ${active === i ? 'active' : ''}`} onClick={() => setActive(i)}>
              <div className="step-num">{s.num}</div>
              <div>
                <div className="step-title">{s.title}</div>
              </div>
              <div>
                <div className="step-body">{s.body}</div>
                <div className="step-preview">
                  {s.preview.map((p, pi) => (
                    <div key={pi}><span className="tag">{p.tag}</span> <span className="muted">—</span> {p.val}</div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Tenets() {
  const tenets = [
    { n: '01', t: 'Show the source.', b: 'Every legal statement points to the Act and section it rests on, so you can read it yourself.' },
    { n: '02', t: 'Say "no source found" instead of guessing.', b: "If the library doesn't cover your question, NyayAI tells you and points you to where you can search." },
    { n: '03', t: 'A tool for advocates, not legal advice.', b: 'You stay in charge of anything you file or send. NyayAI helps you get there faster.' },
    { n: '04', t: 'Your data is yours.', b: 'Private to your account, encrypted in transit, and deletable whenever you want.' },
  ]
  return (
    <section className="section" style={{ paddingBottom: 40 }}>
      <span className="corner-mark tl">[ 03 ] Principles</span>
      <div className="container">
        <div className="section-head">
          <div>
            <div className="section-head-label">
              Tenets
              <span className="section-head-label-num">§03</span>
            </div>
          </div>
          <div>
            <h2 className="h2">Four rules we build by.</h2>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1px', background: 'var(--rule)', border: '1px solid var(--rule)', borderRadius: 4, overflow: 'hidden' }}>
          {tenets.map((t, i) => (
            <div key={i} style={{ background: 'var(--bg)', padding: '40px 36px' }}>
              <div style={{ fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.18em', color: 'var(--gold)', marginBottom: 18 }}>{t.n}</div>
              <div style={{ fontFamily: 'var(--serif)', fontSize: 28, letterSpacing: '-0.01em', lineHeight: 1.15, marginBottom: 12 }}>{t.t}</div>
              <div style={{ fontSize: 14, color: 'var(--ink-3)', lineHeight: 1.6, maxWidth: '52ch' }}>{t.b}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function CTA() {
  return (
    <section className="cta-block">
      <div className="container">
        <div className="eyebrow" style={{ justifyContent: 'center' }}>In beta · Founding members</div>
        <h2 className="h1" style={{ margin: '24px auto 24px', maxWidth: '18ch' }}>
          Put <em className="italic gold">nyaya</em> in the hands of your practice.
        </h2>
        <p className="lede" style={{ margin: '0 auto 36px', maxWidth: '54ch' }}>
          The first 50 advocates pay ₹499 a month, kept for as long as they stay subscribed. Start free.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
          <Link to="/register" className="btn btn-primary btn-lg">
            Join the beta <span>→</span>
          </Link>
          <Link to="/pricing" className="btn btn-ghost btn-lg">See pricing</Link>
        </div>
      </div>
    </section>
  )
}

export default function HomePage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  return (
    <div className="page" style={{ background: 'var(--bg)' }}>
      {/* Nav */}
      <nav className="nav">
        <div className="container">
          <div className="nav-inner">
            <Link to="/" className="brand">
              <div className="brand-mark"><span style={{ fontStyle: 'italic' }}>N</span></div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span className="brand-word">NyayAI</span>
                <span className="brand-sub">Legal Intelligence</span>
              </div>
            </Link>
            <div className="nav-links">
              <Link to="/features" className="nav-link">Features</Link>
              <Link to="/pricing" className="nav-link">Pricing</Link>
              <Link to="/about" className="nav-link">About</Link>
              <div className="nav-cta">
                {user ? (
                  <Link to="/dashboard" className="btn btn-primary">Dashboard</Link>
                ) : (
                  <>
                    <Link to="/login" className="btn btn-ghost">Sign in</Link>
                    <Link to="/register" className="btn btn-primary">
                      Join the beta <span style={{ fontSize: 14 }}>→</span>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </nav>

      <main style={{ flex: 1 }}>
        {/* Hero */}
        <section className="hero">
          <span className="corner-mark tl">[ 01 ] Landing</span>
          <span className="corner-mark tr">In beta</span>
          <div className="container">
            <div className="hero-grid">
              <div>
                <span className="eyebrow">Legal Intelligence · Made in India</span>
                <h1 className="h-display hero-headline">
                  <span>The AI behind</span><br />
                  <em><RotatingJustice /></em><br />
                  <span>in modern India.</span>
                </h1>
                <p className="lede">
                  NyayAI is a research and drafting aid for advocates in India. It answers from the text
                  of Indian statutes with section citations, and drafts in your own format.
                </p>
                <div className="hero-cta">
                  <Link to="/register" className="btn btn-primary btn-lg">
                    Join the beta <span style={{ fontSize: 14 }}>→</span>
                  </Link>
                  <Link to="/pricing" className="btn btn-gold btn-lg">See pricing</Link>
                </div>
              </div>
              <div>
                <ChatDemo />
              </div>
            </div>
          </div>
        </section>

        <LangRibbon />
        <HowItWorks />
        <Tenets />
        <CTA />
      </main>

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <Link to="/" className="brand">
                <div className="brand-mark"><span style={{ fontStyle: 'italic' }}>N</span></div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span className="brand-word">NyayAI</span>
                  <span className="brand-sub">Legal Intelligence</span>
                </div>
              </Link>
              <p className="footer-brand-p">
                A research and drafting aid for advocates in India. It does not give legal advice.
              </p>
              <div className="footer-langs" style={{ fontFamily: 'var(--serif)', fontStyle: 'italic' }}>
                <span>न्याय</span>
                <span style={{ fontFamily: 'var(--tamil)' }}>நீதி</span>
                <span style={{ fontFamily: 'var(--bengali)' }}>ন্যায়</span>
                <span style={{ fontFamily: 'var(--urdu)' }}>انصاف</span>
              </div>
            </div>
            <div className="footer-col">
              <h4>Product</h4>
              <Link to="/features">Features</Link>
              <Link to="/pricing">Pricing</Link>
            </div>
            <div className="footer-col">
              <h4>Company</h4>
              <Link to="/about">About</Link>
            </div>
          </div>
          <div className="footer-word">NyayAI</div>
          <div className="footer-bottom">
            <span>© 2026 NyayAI · A research and drafting aid for advocates. Not legal advice.</span>
            <span>In beta</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
