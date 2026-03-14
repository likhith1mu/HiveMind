import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { getProfile, getPosts } from '../api';
import { useAuth } from '../context/AuthContext';
import './ProfilePage.css';

const JOB_STATUS_LABELS = {
  employed: { label: 'Employed', color: 'var(--success)' },
  freelance: { label: 'Freelancer', color: 'var(--primary)' },
  student: { label: 'Student', color: 'var(--accent2)' },
  open_to_work: { label: 'Open to Work', color: 'var(--warning)' },
  unemployed: { label: 'Seeking', color: 'var(--text3)' },
};

export default function ProfilePage() {
  const { username } = useParams();
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('about');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await getProfile(username);
        setProfile(res.data);
        const postsRes = await getPosts({ limit: 10 });
        // Filter posts for this user client-side (or add backend filter)
        setPosts(postsRes.data.filter(p => p.author_username === username));
      } catch {}
      finally { setLoading(false); }
    };
    load();
  }, [username]);

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;
  if (!profile) return <div className="container" style={{padding:'60px 0',textAlign:'center'}}><p>User not found</p></div>;
  if (!profile.is_public && user?.username !== username) {
    return <div className="container" style={{padding:'60px 0',textAlign:'center'}}><p>This profile is private</p></div>;
  }

  const isOwn = user?.username === username;
  const status = JOB_STATUS_LABELS[profile.job_status];

  return (
    <div className="profile-page">
      {/* Banner */}
      <div className="profile-banner">
        <div className="banner-gradient" />
      </div>

      <div className="container">
        <div className="profile-layout">
          {/* Left column */}
          <aside className="profile-left">
            <div className="profile-avatar-wrap">
              {profile.avatar_url
                ? <img src={profile.avatar_url} alt={username} className="profile-avatar-img" />
                : <div className="profile-avatar-placeholder">{username[0].toUpperCase()}</div>
              }
              {status && (
                <span className="status-badge" style={{background:`${status.color}22`, color: status.color, border: `1px solid ${status.color}44`}}>
                  {status.label}
                </span>
              )}
            </div>

            <div className="profile-name-block">
              <h1>{profile.full_name || username}</h1>
              <span className="profile-username">@{username}</span>
              {profile.job_title && <p className="profile-job">{profile.job_title}{profile.company ? ` at ${profile.company}` : ''}</p>}
              {profile.location && <p className="profile-location">📍 {profile.location}</p>}
            </div>

            {profile.bio && <p className="profile-bio">{profile.bio}</p>}

            {isOwn && (
              <Link to="/profile/edit" className="btn btn-outline" style={{width:'100%',justifyContent:'center',marginTop:8}}>
                ✏️ Edit Profile
              </Link>
            )}

            {/* Social links */}
            {profile.social_links && Object.keys(profile.social_links).length > 0 && (
              <div className="social-links">
                {Object.entries(profile.social_links).map(([k, v]) => v && (
                  <a key={k} href={v} target="_blank" rel="noopener noreferrer" className="social-link">
                    {k.charAt(0).toUpperCase() + k.slice(1)}
                  </a>
                ))}
              </div>
            )}

            {/* Stats */}
            <div className="profile-stats">
              <div className="pstat"><strong>{posts.length}</strong><span>Posts</span></div>
              <div className="pstat"><strong>{profile.skills?.length || 0}</strong><span>Skills</span></div>
            </div>
          </aside>

          {/* Right column */}
          <div className="profile-right">
            <div className="profile-tabs">
              {['about','posts'].map(t => (
                <button key={t} className={`profile-tab ${tab===t?'active':''}`} onClick={() => setTab(t)}>
                  {t.charAt(0).toUpperCase()+t.slice(1)}
                </button>
              ))}
            </div>

            {tab === 'about' && (
              <div className="about-grid">
                {profile.skills?.length > 0 && (
                  <section className="about-section">
                    <h3>🛠 Skills</h3>
                    <div className="chips">{profile.skills.map(s => <span key={s} className="chip">{s}</span>)}</div>
                  </section>
                )}
                {profile.interests?.length > 0 && (
                  <section className="about-section">
                    <h3>⭐ Interests</h3>
                    <div className="chips">{profile.interests.map(i => <span key={i} className="chip chip-accent">{i}</span>)}</div>
                  </section>
                )}
                {profile.hobbies?.length > 0 && (
                  <section className="about-section">
                    <h3>🎯 Hobbies</h3>
                    <div className="chips">{profile.hobbies.map(h => <span key={h} className="chip chip-dim">{h}</span>)}</div>
                  </section>
                )}
                {profile.education?.length > 0 && (
                  <section className="about-section full-width">
                    <h3>🎓 Education</h3>
                    <div className="edu-list">
                      {profile.education.map((edu, i) => (
                        <div key={i} className="edu-item">
                          <strong>{edu.degree} in {edu.field}</strong>
                          <span>{edu.institution}</span>
                          {edu.year && <span className="text-dim">{edu.year}</span>}
                        </div>
                      ))}
                    </div>
                  </section>
                )}
                {profile.address && (
                  <section className="about-section full-width">
                    <h3>📬 Address</h3>
                    <p style={{color:'var(--text2)',fontSize:14}}>{profile.address}</p>
                  </section>
                )}
              </div>
            )}

            {tab === 'posts' && (
              <div>
                {posts.length === 0 ? (
                  <div className="empty-state" style={{padding:'40px'}}>
                    <span>💬</span><p>No posts yet</p>
                  </div>
                ) : (
                  <div className="profile-posts">
                    {posts.map(p => (
                      <Link key={p.id} to={`/community/${p.id}`} className="profile-post-item">
                        <div>
                          <span className="tag" style={{marginBottom:4}}>{p.category}</span>
                          {p.is_solved && <span className="tag tag-success" style={{marginLeft:6}}>Solved</span>}
                          <h4>{p.title}</h4>
                          <p className="text-dim" style={{fontSize:13}}>{p.body?.slice(0,100)}...</p>
                        </div>
                        <div style={{display:'flex',gap:12,fontSize:12,color:'var(--text3)',marginTop:8}}>
                          <span>▲ {p.upvotes}</span>
                          <span>💬 {p.comment_count}</span>
                          <span>{formatDistanceToNow(new Date(p.created_at), {addSuffix:true})}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
