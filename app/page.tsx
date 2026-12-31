import Icon from "@/components/Icon";
import CreatorBadge from "@/components/CreatorBadge";
import { PRO_PRICE } from "@/lib/pricing";

const CONTACT = "teamaasifrezabusiness@gmail.com";

function SampleCurve() {
  const pts = [0, 420, 260, 900, 700, 1250, 980, 1700, 1500, 2100, 1900, 2600, 2450, 3200, 3050, 3800];
  const hi = Math.max(...pts);
  const X = (i: number) => (i * 560) / (pts.length - 1) + 20;
  const Y = (v: number) => 150 - (v / hi) * 120;
  const line = "M" + pts.map((v, i) => X(i).toFixed(1) + " " + Y(v).toFixed(1)).join(" L");
  return (
    <svg viewBox="0 0 600 170" width="100%" role="img" aria-label="Sample equity curve" style={{ display: "block" }}>
      <line x1="20" y1="150" x2="580" y2="150" stroke="#E5E9F2" />
      <path className="fade-in" d={line + " L580 150 L20 150 Z"} fill="#12A874" fillOpacity="0.14" />
      <path className="draw" pathLength={1} d={line} fill="none" stroke="#12A874" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      <circle className="fade-in" cx={X(pts.length - 1)} cy={Y(pts[pts.length - 1])} r="5" fill="#12A874" stroke="#FFFFFF" strokeWidth="2" />
    </svg>
  );
}

export default function Home() {
  return (
    <div>
      <div className="l-wrap">
        <header className="l-head">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <a href="/" className="brand">
              <span className="brand-mark"><Icon name="trending" size={17} /></span>
              Trading Journals
            </a>
            <CreatorBadge />
          </div>
          <nav className="l-links" aria-label="Sections">
            <a href="#features">Features</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div style={{ display: "flex", gap: 8 }}>
            <a href="/login" className="btn btn-ghost btn-sm hide-sm">Log in</a>
            <a href="/login?mode=signup" className="btn btn-primary btn-sm">Sign up free</a>
          </div>
        </header>

        <section className="hero" style={{ position: "relative" }}>
          <div className="hero-glow" />
          <div>
            <h1 className="rise">Know why you win, and <em>why you lose.</em></h1>
            <p className="lead rise" style={{ ["--i" as string]: 1 }}>
              Log each trade with its stop loss and target. Trading Journals shows your win rate, your risk to reward and the mistakes that cost you money, so you can fix them.
            </p>
            <div className="cta rise" style={{ ["--i" as string]: 2 }}>
              <a href="/login?mode=signup" className="btn btn-primary btn-lg">Sign up free<Icon name="arrow" size={18} /></a>
              <a href="#pricing" className="btn btn-lg">See pricing</a>
            </div>
            <p className="note rise" style={{ ["--i" as string]: 3 }}>Free plan includes 30 trades a month. No card needed.</p>
          </div>

          <div className="rise" style={{ ["--i" as string]: 2 }}>
            <div className="frame">
              <div className="bar-top"><i /><i /><i /></div>
              <div className="screen">
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}>
                  <div className="card" style={{ padding: 12 }}>
                    <div className="muted" style={{ fontSize: 12, fontWeight: 600 }}>Net profit</div>
                    <div className="num pos sk-val">+₹18,420</div>
                  </div>
                  <div className="card" style={{ padding: 12 }}>
                    <div className="muted" style={{ fontSize: 12, fontWeight: 600 }}>Win rate</div>
                    <div className="num sk-val">58%</div>
                  </div>
                  <div className="card" style={{ padding: 12 }}>
                    <div className="muted" style={{ fontSize: 12, fontWeight: 600 }}>Planned R:R</div>
                    <div className="num sk-val">1:2.4</div>
                  </div>
                </div>
                <div className="card" style={{ marginTop: 10, padding: 14 }}>
                  <div className="muted" style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>Equity curve</div>
                  <SampleCurve />
                </div>
              </div>
            </div>
            <p className="sample">Sample data, for illustration.</p>
          </div>
        </section>
      </div>

      <section id="features" className="sec">
        <div className="l-wrap">
          <h2 className="big">Everything you need to review your trading</h2>
          <p className="sub">Built around one habit: write down the plan, then check the result.</p>

          <div className="feat">
            <div>
              <h3>Plan every trade</h3>
              <p>Enter your entry, stop loss and target. The planned risk to reward shows up as you type, and the form warns you if a stop or target is on the wrong side.</p>
              <ul className="ticks">
                <li><Icon name="check" size={18} />Planned R:R like 1:3 or 1:5</li>
                <li><Icon name="check" size={18} />Followed the plan or not, saved with the trade</li>
                <li><Icon name="check" size={18} />Notes for the setup, the entry and the lesson</li>
              </ul>
            </div>
            <div className="feat-vis">
              <div className="vis-card">
                <div className="rr-row"><span className="muted">Entry</span><b className="num">22,450</b></div>
                <div className="rr-row"><span className="muted">Stop loss</span><b className="num neg">22,400</b></div>
                <div className="rr-row"><span className="muted">Take profit</span><b className="num pos">22,600</b></div>
                <div className="rr-row"><span className="muted">Planned R:R</span><span className="tag long" style={{ fontSize: 14 }}>1:3</span></div>
              </div>
            </div>
          </div>

          <div className="feat flip">
            <div>
              <h3>Find what really works</h3>
              <p>Analyse splits your results by strategy, instrument, market, weekday and mistake. Small samples are marked, so you do not trust a number built on three trades.</p>
              <ul className="ticks">
                <li><Icon name="check" size={18} />Followed the plan vs did not follow it</li>
                <li><Icon name="check" size={18} />Your most expensive mistakes, ranked</li>
                <li><Icon name="check" size={18} />Filter by today, this week, this month or all time</li>
              </ul>
            </div>
            <div className="feat-vis">
              <div className="vis-card">
                <div className="rr-row"><b>Breakout</b><span className="meter"><i style={{ width: "64%" }} /></span><span className="num pos">+₹9,800</span></div>
                <div className="rr-row"><b>Pullback</b><span className="meter"><i style={{ width: "48%" }} /></span><span className="num pos">+₹6,100</span></div>
                <div className="rr-row"><b>Reversal</b><span className="meter"><i style={{ width: "22%", background: "#E5484D" }} /></span><span className="num neg">-₹2,300</span></div>
              </div>
              <p className="sample">Sample data, for illustration.</p>
            </div>
          </div>

          <div className="feat">
            <div>
              <h3>Keep the proof</h3>
              <p>Attach chart screenshots to each trade and look back at them later. With Pro you can also download your trades as CSV or a PDF report.</p>
              <ul className="ticks">
                <li><Icon name="check" size={18} />Screenshots stored privately, visible only to you</li>
                <li><Icon name="check" size={18} />Your data stays yours and is exportable</li>
              </ul>
            </div>
            <div className="feat-vis">
              <div className="vis-card">
                <div className="rr-row"><span style={{ display: "flex", gap: 10, alignItems: "center" }}><Icon name="camera" size={18} />NIFTY long, 14 Dec</span><span className="muted">2 screenshots</span></div>
                <div className="rr-row"><span style={{ display: "flex", gap: 10, alignItems: "center" }}><Icon name="camera" size={18} />BANKNIFTY short, 12 Dec</span><span className="muted">1 screenshot</span></div>
                <div className="rr-row"><span style={{ display: "flex", gap: 10, alignItems: "center" }}><Icon name="file" size={18} />December report</span><span className="tag long">PDF</span></div>
              </div>
              <p className="sample">Sample data, for illustration.</p>
            </div>
          </div>
        </div>
      </section>

      <section id="pricing" className="sec" style={{ background: "#FFFFFF", borderTop: "1px solid var(--line)", borderBottom: "1px solid var(--line)" }}>
        <div className="l-wrap">
          <h2 className="big">Simple pricing</h2>
          <p className="sub">Start free. Upgrade when you outgrow it.</p>
          <div className="plans">
            <div className="card plan">
              <b>Free</b>
              <div className="price">₹0</div>
              <ul className="ticks">
                <li><Icon name="check" size={18} />30 trades per month</li>
                <li><Icon name="check" size={18} />1 screenshot per trade</li>
                <li><Icon name="check" size={18} />Dashboard and Analyse</li>
              </ul>
              <a href="/login?mode=signup" className="btn" style={{ marginTop: 18, width: "100%" }}>Sign up free</a>
            </div>
            <div className="card plan pro">
              <b className="pos">Pro</b>
              <div className="price">₹{PRO_PRICE} <small>for 30 days</small></div>
              <ul className="ticks">
                <li><Icon name="check" size={18} />Unlimited trades</li>
                <li><Icon name="check" size={18} /><span><b>1 extra journal</b> for another account, with its own dashboard</span></li>
                <li><Icon name="check" size={18} />5 screenshots per trade</li>
                <li><Icon name="check" size={18} />CSV and PDF export</li>
              </ul>
              <a href="/login?mode=signup" className="btn btn-primary" style={{ marginTop: 18, width: "100%" }}>Get Pro</a>
            </div>
          </div>
          <p className="muted" style={{ fontSize: 14, marginTop: 14 }}>Pay by UPI. Pro does not renew automatically.</p>
        </div>
      </section>

      <section id="faq" className="sec">
        <div className="l-wrap">
          <h2 className="big">Questions</h2>
          <div className="faq">
            <details>
              <summary>How do I pay for Pro?</summary>
              <p>Pay ₹{PRO_PRICE} by UPI, then submit the UTR (transaction reference) on the Upgrade page. Payments are checked by hand, and Pro is switched on for 30 days once approved.</p>
            </details>
            <details>
              <summary>Who can see my trades?</summary>
              <p>Only you. Your trades, notes and screenshots are private to your account. The site admin can see payment details so that payments can be verified.</p>
            </details>
            <details>
              <summary>Does Pro renew by itself?</summary>
              <p>No. After 30 days you simply pay again if you want to continue. You are never charged automatically.</p>
            </details>
          </div>
        </div>
      </section>

      <div className="l-wrap">
        <footer className="l-foot">
          <span>© Trading Journals</span>
          <span style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            <a href="/terms">Terms</a>
            <a href="/privacy">Privacy</a>
            <a href="/refund">Refunds</a>
            <a href={"mailto:" + CONTACT}>Contact</a>
          </span>
        </footer>
      </div>
    </div>
  );
}
