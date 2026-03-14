import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { listProfiles } from '../api';
import './MembersPage.css';

const JOB_STATUS_COLORS = {
  employed: 'var(--success)', freelance: 'var(--primary)',
  student: 'var(--accent2)', open_to_work: 'var(--warning)', unemployed: 'var(--text3)'
};

export default function MembersPage() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [skill, setSkill] = useState('');

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      try {
        const res = await listProfiles({ search: search || undefined, skill: skill || undefined });
        setMembers(res.data);
      } catch {}
      finally { setLoading(false); }
    };
    const t = setTimeout(fetch, search ? 400 : 0);
    return () => clearTimeout(t);
  }, [search, skill]);

  return (
    <div className="members-page">
      <div className="container">
        <div className="members-header">
          <div>
            <h1>Community Members</h1>
            <p className="text-dim">Discover talented people in our community</p>
          </div>
        </div>

        <div className="members-filters">
          <input className="input" placeholder="🔍 Search by name, username, or bio..."
            value={search} onChange={e => setSearch(e.target.value)} style={{flex:1}} />
          <input className="input" placeholder="Filter by skill (e.g. Python)"
            value={skill} onChange={e => setSkill(e.target.value)} style={{width:200}} />
        </div>

        {loading ? (
          <div className="members-grid">
            {[1,2,3,4,5,6].map(i => <div key={i} className="member-skeleton" />)}
          </div>
        ) : members.length === 0 ? (
          <div className="empty-state"><span>👥</span><p>No members found</p></div>
        ) : (
          <div className="members-grid">
            {members.map(m => <MemberCard key={m.id} member={m} />)}
          </div>
        )}
      </div>
    </div>
  );
}

function MemberCard({ member }) {
  const statusColor = JOB_STATUS_COLORS[member.job_status] || 'var(--text3)';
  return (
    <Link to={`/profile/${member.username}`} className="member-card">
      <div className="member-avatar-wrap">
        {member.avatar_url
          ? <img src={member.avatar_url} alt={member.username} className="member-avatar" />
          : <div className="member-avatar-placeholder">{member.username[0].toUpperCase()}</div>
        }
      </div>
      <div className="member-info">
        <h3>{member.full_name || member.username}</h3>
        <span className="member-username">@{member.username}</span>
        {member.job_title && <p className="member-job">{member.job_title}{member.company ? ` · ${member.company}` : ''}</p>}
        {member.location && <p className="member-location">📍 {member.location}</p>}
        {member.bio && <p className="member-bio">{member.bio.slice(0, 80)}{member.bio.length > 80 ? '...' : ''}</p>}
        {member.skills?.length > 0 && (
          <div className="member-skills">
            {member.skills.slice(0, 4).map(s => <span key={s} className="chip" style={{fontSize:11,padding:'3px 8px'}}>{s}</span>)}
            {member.skills.length > 4 && <span style={{fontSize:11,color:'var(--text3)'}}>+{member.skills.length - 4}</span>}
          </div>
        )}
      </div>
      {member.job_status && (
        <div className="member-status" style={{background:`${statusColor}20`,color:statusColor,border:`1px solid ${statusColor}40`}}>
          {member.job_status.replace('_',' ').replace(/\b\w/g, l => l.toUpperCase())}
        </div>
      )}
    </Link>
  );
}
