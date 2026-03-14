import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { updateProfile, getMe } from '../api';
import { useAuth } from '../context/AuthContext';
import './EditProfilePage.css';

const JOB_STATUSES = ['employed','freelance','student','open_to_work','unemployed'];

export default function EditProfilePage() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('basic');

  const [form, setForm] = useState({
    full_name: '', bio: '', location: '', address: '', website: '',
    phone: '', job_title: '', company: '', job_status: 'employed',
    skills: '', interests: '', hobbies: '',
    avatar_url: '', is_public: true,
    education: [{ degree: '', field: '', institution: '', year: '' }],
    social_links: { linkedin: '', github: '', twitter: '', website: '' }
  });

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getMe();
        const d = res.data;
        setForm({
          full_name: d.full_name || '',
          bio: d.bio || '',
          location: d.location || '',
          address: d.address || '',
          website: d.website || '',
          phone: d.phone || '',
          job_title: d.job_title || '',
          company: d.company || '',
          job_status: d.job_status || 'employed',
          skills: (d.skills || []).join(', '),
          interests: (d.interests || []).join(', '),
          hobbies: (d.hobbies || []).join(', '),
          avatar_url: d.avatar_url || '',
          is_public: d.is_public !== false,
          education: d.education?.length ? d.education : [{ degree: '', field: '', institution: '', year: '' }],
          social_links: d.social_links || { linkedin: '', github: '', twitter: '' }
        });
      } catch {}
    };
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        skills: form.skills.split(',').map(s => s.trim()).filter(Boolean),
        interests: form.interests.split(',').map(s => s.trim()).filter(Boolean),
        hobbies: form.hobbies.split(',').map(s => s.trim()).filter(Boolean),
        education: form.education.filter(e => e.degree || e.institution),
      };
      await updateProfile(payload);
      const res = await getMe();
      setUser(res.data);
      toast.success('Profile saved!');
      navigate(`/profile/${user.username}`);
    } catch { toast.error('Failed to save profile'); }
    finally { setSaving(false); }
  };

  const setField = (key, val) => setForm(f => ({ ...f, [key]: val }));
  const setSocial = (k, v) => setForm(f => ({ ...f, social_links: { ...f.social_links, [k]: v } }));
  const setEdu = (idx, key, val) => {
    const ed = [...form.education];
    ed[idx] = { ...ed[idx], [key]: val };
    setField('education', ed);
  };
  const addEdu = () => setField('education', [...form.education, { degree:'', field:'', institution:'', year:'' }]);
  const removeEdu = (idx) => setField('education', form.education.filter((_,i) => i !== idx));

  const TABS = ['basic','work','skills','education','social','privacy'];

  return (
    <div className="edit-profile-page">
      <div className="container">
        <div className="edit-header">
          <h1>Edit Profile</h1>
          <p className="text-dim">Update your public profile information</p>
        </div>

        <div className="edit-layout">
          <nav className="edit-nav">
            {TABS.map(t => (
              <button key={t} className={`edit-nav-item ${activeTab===t?'active':''}`} onClick={() => setActiveTab(t)}>
                {{ basic:'👤 Basic Info', work:'💼 Work', skills:'🛠 Skills', education:'🎓 Education', social:'🔗 Social', privacy:'🔒 Privacy' }[t]}
              </button>
            ))}
          </nav>

          <form className="edit-form card" onSubmit={handleSave}>
            {activeTab === 'basic' && (
              <div>
                <h2>Basic Information</h2>
                <div className="form-group">
                  <label className="form-label">Avatar URL</label>
                  <input className="input" placeholder="https://..." value={form.avatar_url} onChange={e => setField('avatar_url', e.target.value)} />
                  {form.avatar_url && <img src={form.avatar_url} alt="preview" style={{width:60,height:60,borderRadius:'50%',marginTop:8,objectFit:'cover'}} />}
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input className="input" placeholder="Jane Doe" value={form.full_name} onChange={e => setField('full_name', e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="input" placeholder="+1 234 567 8900" value={form.phone} onChange={e => setField('phone', e.target.value)} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Bio</label>
                  <textarea className="input" rows={3} placeholder="Tell the community about yourself..." value={form.bio} onChange={e => setField('bio', e.target.value)} />
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Location (City, Country)</label>
                    <input className="input" placeholder="New York, USA" value={form.location} onChange={e => setField('location', e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Website</label>
                    <input className="input" placeholder="https://yoursite.com" value={form.website} onChange={e => setField('website', e.target.value)} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Full Address</label>
                  <textarea className="input" rows={2} placeholder="Street, City, State, Country" value={form.address} onChange={e => setField('address', e.target.value)} />
                </div>
              </div>
            )}

            {activeTab === 'work' && (
              <div>
                <h2>Work & Career</h2>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Job Title</label>
                    <input className="input" placeholder="Software Engineer" value={form.job_title} onChange={e => setField('job_title', e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Company</label>
                    <input className="input" placeholder="Acme Corp" value={form.company} onChange={e => setField('company', e.target.value)} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Job Status</label>
                  <div className="status-grid">
                    {JOB_STATUSES.map(s => (
                      <button key={s} type="button"
                        className={`status-option ${form.job_status===s?'active':''}`}
                        onClick={() => setField('job_status', s)}>
                        {s.replace('_',' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'skills' && (
              <div>
                <h2>Skills & Interests</h2>
                <div className="form-group">
                  <label className="form-label">Skills (comma separated)</label>
                  <input className="input" placeholder="JavaScript, Python, Project Management, Design..." value={form.skills} onChange={e => setField('skills', e.target.value)} />
                  <span style={{fontSize:12,color:'var(--text3)'}}>Separate with commas: "React, Node.js, SQL"</span>
                </div>
                <div className="form-group">
                  <label className="form-label">Interests (comma separated)</label>
                  <input className="input" placeholder="AI, Climate Tech, Open Source..." value={form.interests} onChange={e => setField('interests', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Hobbies (comma separated)</label>
                  <input className="input" placeholder="Photography, Hiking, Chess..." value={form.hobbies} onChange={e => setField('hobbies', e.target.value)} />
                </div>
              </div>
            )}

            {activeTab === 'education' && (
              <div>
                <h2>Education</h2>
                {form.education.map((edu, i) => (
                  <div key={i} className="edu-entry">
                    <div className="edu-entry-header">
                      <strong>Entry {i+1}</strong>
                      {form.education.length > 1 && (
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => removeEdu(i)}>Remove</button>
                      )}
                    </div>
                    <div className="grid-2">
                      <div className="form-group">
                        <label className="form-label">Degree</label>
                        <input className="input" placeholder="B.Sc., M.Sc., PhD..." value={edu.degree} onChange={e => setEdu(i,'degree',e.target.value)} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Field of Study</label>
                        <input className="input" placeholder="Computer Science" value={edu.field} onChange={e => setEdu(i,'field',e.target.value)} />
                      </div>
                    </div>
                    <div className="grid-2">
                      <div className="form-group">
                        <label className="form-label">Institution</label>
                        <input className="input" placeholder="MIT, Stanford..." value={edu.institution} onChange={e => setEdu(i,'institution',e.target.value)} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Year</label>
                        <input className="input" placeholder="2020" value={edu.year} onChange={e => setEdu(i,'year',e.target.value)} />
                      </div>
                    </div>
                  </div>
                ))}
                <button type="button" className="btn btn-outline btn-sm" onClick={addEdu}>+ Add Education</button>
              </div>
            )}

            {activeTab === 'social' && (
              <div>
                <h2>Social Links</h2>
                {['linkedin','github','twitter','youtube','instagram'].map(k => (
                  <div key={k} className="form-group">
                    <label className="form-label">{k.charAt(0).toUpperCase()+k.slice(1)}</label>
                    <input className="input" placeholder={`https://${k}.com/yourprofile`}
                      value={form.social_links[k] || ''} onChange={e => setSocial(k, e.target.value)} />
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'privacy' && (
              <div>
                <h2>Privacy</h2>
                <div className="privacy-option">
                  <div>
                    <strong>Public Profile</strong>
                    <p className="text-dim">Allow anyone to view your profile</p>
                  </div>
                  <label className="toggle">
                    <input type="checkbox" checked={form.is_public} onChange={e => setField('is_public', e.target.checked)} />
                    <span className="toggle-slider" />
                  </label>
                </div>
              </div>
            )}

            <div className="edit-actions">
              <button type="button" className="btn btn-ghost" onClick={() => navigate(-1)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : '💾 Save Profile'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
