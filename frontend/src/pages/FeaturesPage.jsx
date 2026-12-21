import { Link } from 'react-router-dom'

// Every statement here must be true today. Mark anything not live yet as "rolling out".
const BIG_FEATURES = [
  {
    label: '§01 · Research',
    title: 'Statute research with checked citations.',
    body: 'Ask in plain words. NyayAI answers from the text of the Indian Acts in its library and shows the sections it relied on. If it cannot find a source, it says so instead of guessing.',
    checks: [
      'Answers built from bare Act text (India Code)',
      'Every section cited is checked against the retrieved text',
      'Old-to-new section lookup: IPC → BNS, CrPC → BNSS, Evidence Act → BSA (rolling out)',
      '"No source found" instead of a guess',
    ],
    vis: 'research',
  },
  {
    label: '§02 · Drafting',
    title: 'First drafts in your own format.',
    body: 'Upload the Word formats you already use, pick the matter, and get a first draft. Facts NyayAI does not know are marked for you to fill in. You review everything before it goes anywhere.',
    checks: [
      'Uses your own Word templates, or starter templates',
      'Unknown facts clearly marked, never invented',
      'Exports to Word',
      'Labelled as an AI-generated draft for your review',
    ],
    vis: 'draft',
  },
  {
    label: '§03 · Your diary',
    title: "Tomorrow's hearings, on your phone.",
    body: 'Keep your matters and next dates in one place, record the next date in two taps after a hearing, and share it with your client on WhatsApp. Rolling out during the beta.',
    checks: [
      'Today and tomorrow, grouped by court',
      'Next date recorded in two taps',
      'Evening reminder email',
      'Share the next date with a client',
    ],
    vis: 'diary',
  },
]

const LABEL = { color: 'var(--gold)', fontSize: 10, letterSpacing: '0.14em', textTransform: 'uppercase' }

function ResearchVis() {
  return (
    <div className="doc-card">
      <div className="doc-head">
        <span>EXAMPLE ANSWER</span>
        <span>Statute text</span>
      </div>
      <div style={{ ...LABEL, marginBottom: 8 }}>Question</div>
      <div>IPC 302: what is the section under the new criminal law?</div>
      <div style={{ ...LABEL, margin: '18px 0 8px' }}>Sections relied on</div>
      <div style={{ display: 'grid', gap: 6 }}>
        <div><span style={{ color: 'var(--ink-4)' }}>[1]</span> <span className="doc-annotation">Bharatiya Nyaya Sanhita, 2023 · s.103</span></div>
        <div><span style={{ color: 'var(--ink-4)' }}>[2]</span> Indian Penal Code, 1860 · s.302</div>
      </div>
      <div style={{ ...LABEL, margin: '18px 0 8px' }}>Answer</div>
      <div>For offences on or after 1 July 2024, punishment for murder is in <span className="doc-annotation">s.103(1) BNS</span>. Which law applies depends on the date of the offence.</div>
    </div>
  )
}

function DraftVis() {
  return (
    <div className="doc-card" style={{ fontFamily: 'var(--serif)', fontSize: 14, lineHeight: 1.7 }}>
      <div className="doc-head" style={{ fontFamily: 'var(--mono)' }}>
        <span>EXAMPLE DRAFT</span>
        <span>For review</span>
      </div>
      <div style={{ textAlign: 'center', marginBottom: 12, letterSpacing: '0.02em' }}>
        IN THE COURT OF <span className="doc-annotation">[[COURT]]</span>
      </div>
      <div style={{ borderTop: '1px dashed var(--rule)', borderBottom: '1px dashed var(--rule)', padding: '10px 0', textAlign: 'center', fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: '0.12em', marginBottom: 14 }}>
        APPLICATION FOR ADJOURNMENT
      </div>
      <div>In the matter of <span className="doc-annotation">[[TITLE]]</span>, case no. <span className="doc-annotation">[[TO FILL]]</span></div>
      <div style={{ marginTop: 14, fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--gold)', letterSpacing: '0.14em' }}>
        AI-GENERATED DRAFT · REVIEW BEFORE FILING
      </div>
    </div>
  )
}

function DiaryVis() {
  return (
    <div className="doc-card">
      <div className="doc-head">
        <span>TOMORROW · EXAMPLE</span>
        <span>Rolling out</span>
      </div>
      <div style={{ display: 'grid', gap: 10 }}>
        {[
          { court: 'Civil Judge (Jr. Div.), Court 3', matter: '[Matter 1]', purpose: 'Evidence' },
          { court: 'Civil Judge (Jr. Div.), Court 3', matter: '[Matter 2]', purpose: 'Arguments' },
          { court: 'JMIC, Court 7', matter: '[Matter 3]', purpose: 's.138 NI Act · Evidence' },
        ].map((h, i) => (
          <div key={i} style={{ padding: '10px 14px', background: 'var(--bg)', border: '1px solid var(--rule)', borderRadius: 3 }}>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--gold)', letterSpacing: '0.14em' }}>{h.court}</div>
            <div style={{ fontSize: 13, color: 'var(--ink-2)', marginTop: 4 }}>{h.matter} · {h.purpose}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

const VIS_MAP = { research: ResearchVis, draft: DraftVis, diary: DiaryVis }

export default function FeaturesPage() {
  return (
    <>
      <section className="fpage-hero">
        <span className="corner-mark tl">[ Features ] § ii</span>
        <div className="container">
          <div style={{ maxWidth: '22ch', marginBottom: 28 }}>
            <span className="eyebrow">What NyayAI does today</span>
          </div>
          <h1 className="h1" style={{ maxWidth: '20ch' }}>
            Built for the <em className="italic gold">daily work</em> of an advocate.
          </h1>
          <p className="lede" style={{ marginTop: 28 }}>
            NyayAI is in beta. Research and drafting work now; the hearing diary is rolling out.
            It is a research and drafting aid, not legal advice.
          </p>
        </div>
      </section>

      <div className="container">
        {BIG_FEATURES.map((f, i) => {
          const Vis = VIS_MAP[f.vis]
          return (
            <div key={i} className="fpage-big">
              <div>
                <div className="fpage-big-label">{f.label}</div>
                <div className="fpage-big-title">{f.title}</div>
                <div className="fpage-big-body">{f.body}</div>
                <div className="fpage-checks">
                  {f.checks.map((c, ci) => (
                    <div key={ci} className="fpage-check">
                      <span className="fpage-check-mark">§</span>
                      <span>{c}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="fpage-vis"><Vis /></div>
            </div>
          )
        })}
      </div>

      <section className="cta-block">
        <div className="container">
          <div className="eyebrow" style={{ justifyContent: 'center' }}>In beta · Founding members</div>
          <h2 className="h1" style={{ margin: '24px auto 24px', maxWidth: '18ch' }}>
            Put <em className="italic gold">nyaya</em> in the hands of your practice.
          </h2>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            <Link to="/register" className="btn btn-primary btn-lg">Join the beta <span>→</span></Link>
            <Link to="/pricing" className="btn btn-ghost btn-lg">See pricing</Link>
          </div>
        </div>
      </section>
    </>
  )
}
