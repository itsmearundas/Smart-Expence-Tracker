import Header from './header.jsx';
import './Home.css';

const features = [
  {
    icon: '↗',
    title: 'See the whole picture',
    description: 'Bring your spending into focus with a clear, up-to-date view of your money.',
  },
  {
    icon: '◎',
    title: 'Know where it goes',
    description: 'Understand your habits with simple categories and thoughtful insights.',
  },
  {
    icon: '✓',
    title: 'Make room for goals',
    description: 'Build a budget that works for real life and keep your next goal in reach.',
  },
];

function Home() {
  return (
    <div className="home-page">
      <Header />
      <main>
        <section className="hero" id="get-started">
          <div className="hero-copy">
            <p className="eyebrow"><span aria-hidden="true" /> A little more clarity, every day</p>
            <h1>Your money,<br /><span>in good shape.</span></h1>
            <p className="hero-description">
              A calmer way to track spending, find your rhythm, and feel good about what comes next.
            </p>
            <div className="hero-actions">
              <a className="button button-primary" href="#features">Take control <span aria-hidden="true">→</span></a>
              <a className="text-link" href="#how-it-works">See how it works</a>
            </div>
            <div className="social-proof">
              <div className="avatar-stack" aria-hidden="true"><span>J</span><span>M</span><span>A</span></div>
              <p><strong>A better money habit</strong><br />starts with one small step.</p>
            </div>
          </div>

          <div className="preview-wrap" aria-label="Illustration of an expense summary">
            <div className="floating-note note-top"><span className="note-icon">↗</span><span><strong>Looking good!</strong><small>Spending is on track</small></span></div>
            <div className="expense-card">
              <div className="card-heading">
                <div><p className="card-label">YOUR BALANCE</p><p className="balance">$4,280<span>.50</span></p></div>
                <span className="month-pill">This month⌄</span>
              </div>
              <div className="chart-area">
                <div className="chart-guides"><span>$5k</span><span>$3k</span><span>$1k</span></div>
                <div className="chart-bars" aria-hidden="true">
                  {[48, 65, 53, 78, 61, 88, 70, 56, 76, 62, 92, 73].map((height, index) => (
                    <span className={index === 10 ? 'bar bar-highlight' : 'bar'} style={{ height: `${height}%` }} key={index} />
                  ))}
                </div>
                <div className="chart-months"><span>JAN</span><span>FEB</span><span>MAR</span><span>APR</span></div>
              </div>
              <div className="card-footer">
                <span><i className="legend-dot income-dot" /> Income <strong>$5,240</strong></span>
                <span><i className="legend-dot spend-dot" /> Spent <strong>$2,816</strong></span>
              </div>
            </div>
            <div className="floating-note note-bottom"><span className="spend-icon">⌂</span><span><small>Dining & coffee</small><strong>$248.00 <em>−12%</em></strong></span></div>
            <span className="hero-sparkle sparkle-one" aria-hidden="true">✳</span>
            <span className="hero-sparkle sparkle-two" aria-hidden="true">✳</span>
          </div>
        </section>

        <section className="features-section" id="features">
          <div className="section-heading">
            <p className="eyebrow">MONEY, MADE SIMPLE</p>
            <h2>Small steps. <span>Big peace of mind.</span></h2>
          </div>
          <div className="feature-grid">
            {features.map((feature) => (
              <article className="feature-card" key={feature.title}>
                <span className="feature-icon" aria-hidden="true">{feature.icon}</span>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="closing-section" id="how-it-works">
          <div>
            <p className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</p>
            <h2>Feel more at ease with your money.</h2>
          </div>
          <a className="button button-light" href="#get-started">Let’s get started <span aria-hidden="true">→</span></a>
        </section>
      </main>
      <footer className="site-footer"><a className="brand" href="/" aria-label="Pennywise home"><span className="brand-mark" aria-hidden="true">$</span><span>Pennywise</span></a><p>Make every little choice count.</p></footer>
    </div>
  );
}

export default Home;
