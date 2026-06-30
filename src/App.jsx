import { useState } from 'react'
import './App.css'

const freeEmailDomains = [
  'gmail.com',
  'yahoo.com',
  'hotmail.com',
  'outlook.com',
  'live.com',
  'protonmail.com',
  'icloud.com',
  'aol.com',
]

function analyzeJobDescription(description) {
  const normalized = description.trim().replace(/\s+/g, ' ').toLowerCase()
  const findings = []
  const addFinding = (category, label, message, severity = 'warning') => {
    findings.push({ category, label, message, severity })
  }

  if (!normalized) {
    return {
      findings,
      score: 0,
      riskLevel: 'Low',
      summary: 'Paste a job posting and scan it for suspicious signals.',
    }
  }

  const hasCompany = /company|employer|organization|firm|startup|business|agency|corporation/.test(normalized)
  if (!hasCompany) {
    addFinding(
      'Company',
      'Missing employer details',
      'No clear company or employer name appears in the posting.',
      'danger',
    )
  }

  const hasWebsite = /(https?:\/\/|www\.|linkedin\.com|glassdoor\.com|indeed\.com|company website)/.test(normalized)
  if (!hasWebsite) {
    addFinding(
      'Company',
      'No company profile',
      'The posting does not reference a website, LinkedIn page, or business profile.',
    )
  }

  const emailMatches = description.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g) || []
  if (emailMatches.length === 0) {
    addFinding(
      'Contact',
      'No email address',
      'No contact email was found in the job description.',
    )
  } else {
    const freeEmail = emailMatches.find((email) =>
      freeEmailDomains.some((domain) => email.toLowerCase().endsWith(`@${domain}`)),
    )
    if (freeEmail) {
      addFinding(
        'Contact',
        'Free email provider',
        'The posting uses a free email address instead of a corporate domain.',
      )
    }
  }

  if (/(whatsapp|telegram|signal|viber|imo|text us|message us|contact via|call or whatsapp)/.test(normalized)) {
    addFinding(
      'Contact',
      'Messaging app contact',
      'Contact is requested through a messaging app rather than a business channel.',
    )
  }

  if (/(urgent|act now|apply now|limited time|hurry|asap|start today|immediately|right away)/.test(normalized)) {
    addFinding(
      'Language',
      'Urgent or pushy tone',
      'The posting uses pressure language that is common in scams.',
    )
  }

  if (/(no experience required|zero experience|easy money|work from home with no experience|earn .* fast|just pay)/.test(normalized)) {
    addFinding(
      'Promise',
      'Too-good-to-be-true offer',
      'The job promises easy pay or hiring with little to no experience.',
    )
  }

  if (/(deposit|fee|payment|application fee|training fee|pay .* before|transfer .* money|send .* money)/.test(normalized)) {
    addFinding(
      'Payment',
      'Upfront payment request',
      'The posting mentions paying money before starting the job.',
      'danger',
    )
  }

  const salaryPayout = /(?:\$|€|£|₹)\s?\d{3,}|\b\d{3,}\s?(?:k|m|million)\b/.test(normalized)
  const salaryPeriod = /(per month|per week|per day|daily|hourly|monthly|weekly)/.test(normalized)
  if (salaryPayout && salaryPeriod) {
    addFinding(
      'Salary',
      'Suspicious compensation',
      'The salary is described in a way that may be unrealistic or inconsistent.',
    )
  }

  // Additional red-flag checks added after deeper research
  // 1) Vague title/scope
  if (!/job title|title:|position:|role:/.test(normalized) && /we are hiring|join our team|we are looking for/.test(normalized)) {
    addFinding(
      'Role',
      'Vague job title or scope',
      'The posting lacks a clear title or specific scope for the role.',
    )
  }

  // 2) No salary or evasive salary language
  if (!salaryPayout && /(competitive salary|salary negotiable|tbd|to be determined|market rate)/.test(normalized)) {
    addFinding(
      'Salary',
      'No clear salary range',
      'Salary is omitted or described evasively as "competitive" or "negotiable".',
    )
  }

  // 3) Unrealistic / excessive requirements (tons of tech keywords)
  const techKeywords = ['javascript','react','node','python','aws','docker','kubernetes','java','c#','golang','sql','nosql','terraform','azure']
  const techCount = techKeywords.reduce((n, kw) => n + (new RegExp(`\\b${kw}\\b`).test(normalized) ? 1 : 0), 0)
  if (techCount >= 6) {
    addFinding(
      'Requirements',
      'Unrealistic skillset',
      'The posting asks for deep expertise across many unrelated technologies.',
    )
  }

  // 4) Unicorn / rockstar language
  if (/\b(rockstar|ninja|unicorn|guru|wizard)\b/.test(normalized)) {
    addFinding(
      'Language',
      'Unrealistic candidate expectations',
      'The posting uses buzzwords like "rockstar" or "unicorn" to describe candidates.',
    )
  }

  // 5) Perks over pay
  if (/(free lunch|free coffee|snacks|ping pong|beer|gym|perks)/.test(normalized) && !salaryPayout) {
    addFinding(
      'Compensation',
      'Perks emphasized over pay',
      'The posting highlights perks but provides no clear compensation details.',
    )
  }

  // 6) "Fast-paced" / hustle euphemisms
  if (/(fast[- ]?paced|hustle|move fast|wear many hats|do more with less)/.test(normalized)) {
    addFinding(
      'Culture',
      'Hustle or chaotic-culture language',
      'Phrases like "fast-paced" or "wear many hats" may indicate poor staffing or unstable priorities.',
    )
  }

  // 7) Vague "flexible" hours (may hide always-on expectation)
  if (/(flexible schedule|flexible hours|work when you want)/.test(normalized)) {
    addFinding(
      'Hours',
      'Vague flexible hours',
      'Flexible schedule is mentioned without core hours or overtime policy.',
    )
  }

  // 8) On-call / weekend requirements
  if (/(on[- ]?call|weekend(s)? required|night shift|overnight)/.test(normalized)) {
    addFinding(
      'Hours',
      'On-call or weekend work',
      'The posting requires on-call or weekend availability; ask about frequency and compensation.',
    )
  }

  // 9) Contract / 1099 / consultant wording without benefits
  if (/(contract(or)?|1099|freelance|temporary|consultant)/.test(normalized) && !/benefits|health insurance|paid leave|pto|paid time off/.test(normalized)) {
    addFinding(
      'Employment',
      'Contractor or 1099 role',
      'Role appears to be contract/1099 without explicit mention of benefits or conversion path.',
    )
  }

  // 10) "Other duties as assigned" (scope creep)
  if (/other duties as assigned/.test(normalized)) {
    addFinding(
      'Scope',
      'Open-ended responsibilities',
      'The phrase "other duties as assigned" suggests potential for scope creep.',
    )
  }

  // 11) Requests for sensitive personal data
  if (/(ssn|social security number|bank account|routing number|account number|passport number)/.test(normalized)) {
    addFinding(
      'Privacy',
      'Sensitive data requested',
      'The posting requests sensitive personal or financial information; do not provide this during initial application.',
      'danger',
    )
  }

  // 12) Asking to use personal social accounts or unpaid promotion
  if (/(use your (personal )?account|promote|share on your)/.test(normalized)) {
    addFinding(
      'Marketing',
      'Expecting personal account promotion',
      'Employer asks or implies using your personal social accounts for company promotion without compensation.',
    )
  }

  // 13) Unpaid or extensive pre-hire work
  if (/(unpaid trial|unpaid test|take[- ]home test|extensive sample project|work sample required)/.test(normalized)) {
    addFinding(
      'Hiring',
      'Unpaid pre-hire work',
      'The posting requests unpaid or extensive work samples as part of the application process.',
    )
  }

  // 14) Poorly formatted / spammy posting indicators
  const exclamations = (description.match(/!!!+/g) || []).length
  const capsWords = (description.match(/\b[A-Z]{4,}\b/g) || []).length
  if (exclamations > 2 || capsWords > 4) {
    addFinding(
      'Quality',
      'Poorly written or spammy posting',
      'Multiple excessive exclamation marks or ALL-CAPS words suggest low-quality or spam postings.',
    )
  }

  // 15) No interview / onboarding info
  if (/(apply now|email your resume|send resume)/.test(normalized) && !/(interview|phone screen|zoom|onboarding|training)/.test(normalized)) {
    addFinding(
      'Process',
      'No interview or onboarding described',
      'The posting focuses on applying but does not describe interviews or onboarding.',
    )
  }

  // 16) High-turnover / caution language
  if (/(rapidly expand|rapid growth|high turnover|people leave|fast turnover)/.test(normalized)) {
    addFinding(
      'Stability',
      'High-turnover or rapid-change language',
      'Language suggesting rapid change or turnover may indicate instability.',
    )
  }

  // 17) Reporting to CEO only (possible lack of support)
  if (/report(s)? to (the )?ceo|reporting to the ceo/.test(normalized)) {
    addFinding(
      'Org',
      'Reports directly to CEO',
      'The role reports directly to the CEO, which may indicate no middle-management support.',
    )
  }

  // 18) Commission or bonus without clear targets
  if (/(commission|bonus|performance bonus|commission-only)/.test(normalized) && !/\d|%/.test(normalized)) {
    addFinding(
      'Compensation',
      'Variable pay without clear targets',
      'Compensation tied to commission/bonus but targets or historical payout data are not provided.',
    )
  }

  // 19) Relocation required without assistance
  if (/relocat(e|ion)/.test(normalized) && !/relocation (package|assistance|support)/.test(normalized)) {
    addFinding(
      'Logistics',
      'Relocation requested without support',
      'An expectation to relocate is mentioned without clear relocation support.',
    )
  }

  // 20) Insistence on specific internal tools or opaque tooling
  if (/must use|required to use|use our .*tool/.test(normalized)) {
    addFinding(
      'Tools',
      'Required proprietary tooling',
      'The posting requires use of specific or internal tools without justification or training.',
    )
  }

  // 21) Ambiguous equity promises
  if (/equity|stock options|shares/.test(normalized) && !/%|percent|\$/.test(normalized)) {
    addFinding(
      'Compensation',
      'Ambiguous equity offer',
      'Equity or stock options are mentioned without grant size, vesting, or valuation details.',
    )
  }

  // 22) Potentially discriminatory or ageist language
  if (/(years old|recent graduate|young|prefer (male|female)|age)/.test(normalized)) {
    addFinding(
      'Legal',
      'Potentially discriminatory wording',
      'The posting contains wording that might be discriminatory or exclude protected classes.',
      'danger',
    )
  }

  // 23) Asking for salary history
  if (/salary history|previous salary|pay history/.test(normalized)) {
    addFinding(
      'Compensation',
      'Requesting salary history',
      'The posting asks for prior salary information; consider giving a salary expectation instead.',
    )
  }

  // 24) Excessive "self-starter" / no mentorship
  if (/self[- ]starter|work independently|minimal supervision|no supervision required/.test(normalized)) {
    addFinding(
      'Culture',
      'No mentorship implied',
      'Phrases emphasizing sole ownership or "self-starter" may indicate limited support or mentorship.',
    )
  }

  // 25) No team or manager mentioned
  if (!/team|manager|lead|peer|report(s)? to/.test(normalized) && /you will|you are responsible for/.test(normalized)) {
    addFinding(
      'Org',
      'No team or manager mentioned',
      'The posting does not describe a team or manager for the role; this may indicate isolation.',
    )
  }

  // 26) Unsupported marketing/promises
  if (/(award winning|industry leader|best in class)/.test(normalized) && !/https?:\/\//.test(normalized)) {
    addFinding(
      'Claims',
      'Unsubstantiated superlatives',
      'Promotional claims are made without links or supporting data.',
    )
  }

  const score = findings.length
  const riskLevel = score >= 4 ? 'High' : score >= 2 ? 'Moderate' : 'Low'
  const summary =
    score === 0
      ? 'No obvious scam indicators were detected.'
      : `Found ${score} potential issue${score === 1 ? '' : 's'} in this posting.`

  return {
    findings,
    score,
    riskLevel,
    summary,
  }
}

function App() {
  const [description, setDescription] = useState('')
  const [analysis, setAnalysis] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleAnalyze = (event) => {
    event.preventDefault()
    setError('')
    const trimmed = description.trim()

    if (!trimmed) {
      setError('Please paste a job description before scanning.')
      return
    }

    setLoading(true)
    const result = analyzeJobDescription(trimmed)
    setAnalysis(result)
    setLoading(false)
  }

  const loadSample = () => {
    setDescription(
      'Job Title: Remote Sales Representative\nSalary: Earn $1,200 per week as a commission-only agent.\nContact via WhatsApp only at +1 555 123 4567.\nNo company website provided. Apply now — no experience required!',
    )
    setAnalysis(null)
    setError('')
  }

  return (
    <div className="app-shell">
      <header className="hero-banner">
        <div className="hero-copy">
          <span className="eyebrow">JobShield</span>
          <h1>Verify Job Postings In Seconds</h1>
          <p>
            Paste a job description and let JobShield highlight suspicious salary claims,
            contact issues, missing company data, and other red flags.
          </p>
          <div className="hero-actions">
            <button type="button" className="secondary-button" onClick={loadSample}>
              Load sample posting
            </button>
            <a
              className="hero-link"
              href="https://en.wikipedia.org/wiki/Employment_scam"
              target="_blank"
              rel="noreferrer"
            >
              What to watch for
            </a>
          </div>
        </div>
      </header>

      <main className="content-grid">
        <section className="panel panel-left">
          <div className="panel-header">
            <h2>Analyze a job description</h2>
            <p>Paste the full posting text below and press Scan.</p>
          </div>

          <form className="form-card" onSubmit={handleAnalyze}>
            <label htmlFor="jobDescription">Job description</label>
            <textarea
              id="jobDescription"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Paste job posting text here..."
            />
            {error && <p className="error-text">{error}</p>}
            <div className="form-actions">
              <button type="submit" className="primary-button" disabled={loading}>
                {loading ? 'Scanning…' : 'Scan posting'}
              </button>
            </div>
          </form>
        </section>

        <section className="panel panel-right">
          <div className="panel-header">
            <h2>Scan results</h2>
            <p>
              JobShield reviews the posting and detects potential scam signals in the text.
            </p>
          </div>

          {analysis ? (
            <>
              <div className="score-card">
                <div className="score-block">
                  <p className="score-label">Risk level</p>
                  <span className={`risk-badge ${analysis.riskLevel.toLowerCase()}`}>
                    {analysis.riskLevel}
                  </span>
                </div>
                <div className="score-block">
                  <p className="score-label">Potential issues</p>
                  <p className="score-value">{analysis.score}</p>
                </div>
              </div>

              <p className="analysis-summary">{analysis.summary}</p>

              {analysis.findings.length > 0 ? (
                <div className="findings-list">
                  {analysis.findings.map((item, index) => (
                    <article key={index} className={`finding-card ${item.severity}`}>
                      <div className="finding-meta">
                        <span className="finding-category">{item.category}</span>
                        <strong className="finding-title">{item.label}</strong>
                      </div>
                      <p>{item.message}</p>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <p>{analysis.summary}</p>
                </div>
              )}
            </>
          ) : (
            <div className="empty-state">
              <p>Paste a job posting and click Scan to see potential scam indicators.</p>
            </div>
          )}
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-brand">
          <span className="footer-logo">JS</span>
          <div>
            <h3 className="footer-title">JobShield</h3>
            <p className="footer-copy">
              Helping job seekers spot suspicious hiring patterns before they apply.
            </p>
          </div>
        </div>

        <div className="footer-links">
          <a href="https://en.wikipedia.org/wiki/Employment_scam" target="_blank" rel="noreferrer">
            Scam signs
          </a>
          <a href="https://www.linkedin.com" target="_blank" rel="noreferrer">
            Career resources
          </a>
          <a href="mailto:philipadeniyi2022@gmail.com">Contact</a>
        </div>
      </footer>
    </div>
  )
}

export default App
