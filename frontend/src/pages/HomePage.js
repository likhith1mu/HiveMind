import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './HomePage.css';

const FEATURES = [
  { icon: '👤', title: 'Rich Profiles', desc: 'Showcase your skills, education, job history, and personal interests to the community.' },
  { icon: '💬', title: 'Community Q&A', desc: 'Post questions and get answers from people who\'ve been there. Mark solutions and upvote great answers.' },
  { icon: '⚡', title: 'Live Chat', desc: 'Real-time community chat built in — no external apps needed. Just connect and talk.' },
  { icon: '🔍', title: 'Member Discovery', desc: 'Find people with the skills you need. Filter by expertise, job status, or interests.' },
];

export default function HomePage() {
  const { user } = useAuth();

  return (
    <div className="home">
      {/* Hero */}
      <section className="hero">
        <div className="hero-bg">
          <div className="hero-orb orb1" />
          <div className="hero-orb orb2" />
          <div className="hero-grid" />
        </div>
        <div className="container hero-content">
          <div className="hero-badge">
            <span className="badge-dot" />
            Community Platform
          </div>
          <h1 className="hero-title">
            Think Together.<br />
            <span className="gradient-text">Grow Together.</span>
          </h1>
          <p className="hero-subtitle">
            HiveMind is where curious people connect — share expertise, ask questions,
            discover talent, and build something bigger together.
          </p>
          <div className="hero-cta">
            {user ? (
              <>
                <Link to="/community" className="btn btn-primary">Browse Community</Link>
                <Link to={`/profile/${user.username}`} className="btn btn-outline">My Profile</Link>
              </>
            ) : (
              <>
                <Link to="/register" className="btn btn-primary">Join HiveMind</Link>
                <Link to="/community" className="btn btn-outline">Explore</Link>
              </>
            )}
          </div>
          <div className="hero-stats">
            <div className="stat"><strong>Community</strong><span>Q&A Forum</span></div>
            <div className="stat-div" />
            <div className="stat"><strong>Real-time</strong><span>Live Chat</span></div>
            <div className="stat-div" />
            <div className="stat"><strong>Rich</strong><span>Profiles</span></div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="features-section">
        <div className="container">
          <h2 className="section-title">Everything you need</h2>
          <div className="features-grid">
            {FEATURES.map((f, i) => (
              <div key={i} className="feature-card">
                <div className="feature-icon">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      {!user && (
        <section className="cta-section">
          <div className="container">
            <div className="cta-card">
              <h2>Ready to join the hive?</h2>
              <p>Create your profile and start connecting with a community of builders and thinkers.</p>
              <Link to="/register" className="btn btn-primary">Get Started — It's Free</Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
