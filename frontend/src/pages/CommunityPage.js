import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import io from 'socket.io-client';
import toast from 'react-hot-toast';
import { getPosts, createPost } from '../api';
import { useAuth } from '../context/AuthContext';
import './CommunityPage.css';

const CATEGORIES = ['all','general','tech','career','education','health','finance','creative','other'];
const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || '';

export default function CommunityPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Posts state
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('newest');
  const [search, setSearch] = useState('');

  // New post modal
  const [showNew, setShowNew] = useState(false);
  const [newPost, setNewPost] = useState({ title: '', body: '', category: 'general', tags: '' });
  const [posting, setPosting] = useState(false);

  // Live chat state
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const socketRef = useRef(null);
  const chatEndRef = useRef(null);
  const typingTimer = useRef(null);

  // Load posts
  useEffect(() => {
    const fetchPosts = async () => {
      setLoading(true);
      try {
        const params = { category, sort };
        if (search) params.search = search;
        const res = await getPosts(params);
        setPosts(res.data);
      } catch { toast.error('Failed to load posts'); }
      finally { setLoading(false); }
    };
    const t = setTimeout(fetchPosts, search ? 400 : 0);
    return () => clearTimeout(t);
  }, [category, sort, search]);

  // Socket.IO setup
  useEffect(() => {
    socketRef.current = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    const s = socketRef.current;

    s.on('chat:history', (history) => setMessages(history));
    s.on('chat:message', (msg) => setMessages(prev => [...prev, msg]));
    s.on('user:joined', ({ username }) => {
      setMessages(prev => [...prev, { id: Date.now(), system: true, text: `${username} joined the chat` }]);
    });
    s.on('user:left', ({ username }) => {
      setMessages(prev => [...prev, { id: Date.now(), system: true, text: `${username} left` }]);
    });
    s.on('chat:typing', ({ username, isTyping }) => {
      setTypingUsers(prev => isTyping ? [...new Set([...prev, username])] : prev.filter(u => u !== username));
    });

    if (user) s.emit('user:join', { username: user.username, avatar: user.avatar_url });

    return () => s.disconnect();
  }, [user]);

  useEffect(() => {
    if (chatOpen) chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, chatOpen]);

  const sendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim() || !user) return;
    socketRef.current.emit('chat:message', { text: chatInput });
    setChatInput('');
    socketRef.current.emit('chat:typing', false);
  };

  const handleTyping = (val) => {
    setChatInput(val);
    if (!user) return;
    socketRef.current.emit('chat:typing', true);
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => socketRef.current.emit('chat:typing', false), 1500);
  };

  const submitPost = async (e) => {
    e.preventDefault();
    if (!newPost.title.trim() || !newPost.body.trim()) return;
    setPosting(true);
    try {
      const tags = newPost.tags.split(',').map(t => t.trim()).filter(Boolean);
      const res = await createPost({ ...newPost, tags });
      toast.success('Post created!');
      setShowNew(false);
      setNewPost({ title: '', body: '', category: 'general', tags: '' });
      navigate(`/community/${res.data.id}`);
    } catch { toast.error('Failed to create post'); }
    finally { setPosting(false); }
  };

  return (
    <div className="community-page">
      <div className="container">
        <div className="community-layout">
          {/* Main content */}
          <div className="posts-area">
            <div className="posts-header">
              <div>
                <h1>Community</h1>
                <p className="text-dim">Ask questions, share solutions, help each other</p>
              </div>
              {user && (
                <button className="btn btn-primary" onClick={() => setShowNew(true)}>
                  + New Post
                </button>
              )}
            </div>

            {/* Filters */}
            <div className="posts-filters">
              <input className="input search-input" placeholder="🔍 Search posts..."
                value={search} onChange={e => setSearch(e.target.value)} />
              <select className="input filter-select" value={sort} onChange={e => setSort(e.target.value)}>
                <option value="newest">Newest</option>
                <option value="top">Top Voted</option>
                <option value="unsolved">Unsolved</option>
                <option value="oldest">Oldest</option>
              </select>
            </div>

            <div className="category-tabs">
              {CATEGORIES.map(c => (
                <button key={c} className={`cat-tab ${category === c ? 'active' : ''}`}
                  onClick={() => setCategory(c)}>
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="posts-loading">
                {[1,2,3].map(i => <div key={i} className="post-skeleton" />)}
              </div>
            ) : posts.length === 0 ? (
              <div className="empty-state">
                <span>💬</span>
                <p>No posts yet. Be the first to ask!</p>
                {user && <button className="btn btn-primary" onClick={() => setShowNew(true)}>Create Post</button>}
              </div>
            ) : (
              <div className="posts-list">
                {posts.map(post => <PostCard key={post.id} post={post} />)}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <aside className="community-sidebar">
            <div className="sidebar-card">
              <h3>💬 Live Chat</h3>
              <p className="text-dim">Chat with the community in real time</p>
              <button className="btn btn-outline" style={{width:'100%',marginTop:12,justifyContent:'center'}}
                onClick={() => setChatOpen(true)}>
                Open Chat
              </button>
            </div>
            <div className="sidebar-card">
              <h3>📋 Categories</h3>
              <div className="sidebar-cats">
                {CATEGORIES.filter(c => c !== 'all').map(c => (
                  <button key={c} className={`sidebar-cat ${category===c?'active':''}`}
                    onClick={() => setCategory(c)}>
                    {c.charAt(0).toUpperCase()+c.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            {!user && (
              <div className="sidebar-card sidebar-cta">
                <p>Join HiveMind to post questions and help others</p>
                <Link to="/register" className="btn btn-primary" style={{justifyContent:'center',width:'100%',marginTop:12}}>
                  Sign Up Free
                </Link>
              </div>
            )}
          </aside>
        </div>
      </div>

      {/* New Post Modal */}
      {showNew && (
        <div className="modal-overlay" onClick={() => setShowNew(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create Post</h2>
              <button className="modal-close" onClick={() => setShowNew(false)}>✕</button>
            </div>
            <form onSubmit={submitPost}>
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input className="input" placeholder="What's your question or topic?"
                  value={newPost.title} onChange={e => setNewPost({...newPost, title: e.target.value})} required />
              </div>
              <div className="form-group">
                <label className="form-label">Body *</label>
                <textarea className="input" rows={6} placeholder="Describe your question in detail..."
                  value={newPost.body} onChange={e => setNewPost({...newPost, body: e.target.value})} required />
              </div>
              <div className="grid-2" style={{gap:16}}>
                <div className="form-group" style={{marginBottom:0}}>
                  <label className="form-label">Category</label>
                  <select className="input" value={newPost.category} onChange={e => setNewPost({...newPost, category: e.target.value})}>
                    {CATEGORIES.filter(c => c !== 'all').map(c => (
                      <option key={c} value={c}>{c.charAt(0).toUpperCase()+c.slice(1)}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group" style={{marginBottom:0}}>
                  <label className="form-label">Tags (comma separated)</label>
                  <input className="input" placeholder="react, career, advice"
                    value={newPost.tags} onChange={e => setNewPost({...newPost, tags: e.target.value})} />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowNew(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={posting}>
                  {posting ? 'Posting...' : 'Post Question'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Live Chat Panel */}
      {chatOpen && (
        <div className="chat-panel">
          <div className="chat-header">
            <div>
              <strong>Community Chat</strong>
              <span className="online-dot">●</span>
              <span className="text-dim" style={{fontSize:12}}>Live</span>
            </div>
            <button className="modal-close" onClick={() => setChatOpen(false)}>✕</button>
          </div>
          <div className="chat-messages">
            {messages.map(msg => (
              msg.system ? (
                <div key={msg.id} className="chat-system">{msg.text}</div>
              ) : (
                <div key={msg.id} className={`chat-msg ${msg.username === user?.username ? 'own' : ''}`}>
                  <div className="chat-avatar avatar" style={{width:28,height:28,fontSize:12}}>
                    {msg.username?.[0]?.toUpperCase()}
                  </div>
                  <div className="chat-bubble">
                    <span className="chat-username">{msg.username}</span>
                    <p>{msg.text}</p>
                    <span className="chat-time">
                      {formatDistanceToNow(new Date(msg.timestamp), { addSuffix: true })}
                    </span>
                  </div>
                </div>
              )
            ))}
            {typingUsers.length > 0 && (
              <div className="chat-typing">{typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...</div>
            )}
            <div ref={chatEndRef} />
          </div>
          {user ? (
            <form className="chat-input-row" onSubmit={sendChat}>
              <input className="input" placeholder="Type a message..."
                value={chatInput} onChange={e => handleTyping(e.target.value)} />
              <button type="submit" className="btn btn-primary btn-sm">Send</button>
            </form>
          ) : (
            <div className="chat-login-prompt">
              <Link to="/login" className="btn btn-primary btn-sm">Login to chat</Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PostCard({ post }) {
  return (
    <Link to={`/community/${post.id}`} className="post-card">
      <div className="post-card-left">
        <div className="vote-count">
          <span>▲</span>
          <strong>{post.upvotes}</strong>
        </div>
        <div className={`answer-count ${post.is_solved ? 'solved' : ''}`}>
          <span>💬</span>
          <strong>{post.comment_count}</strong>
        </div>
      </div>
      <div className="post-card-body">
        <div className="post-card-meta">
          <span className="tag">{post.category}</span>
          {post.is_solved && <span className="tag tag-success">✓ Solved</span>}
          {post.tags?.slice(0,3).map(t => <span key={t} className="tag tag-accent">{t}</span>)}
        </div>
        <h3 className="post-title">{post.title}</h3>
        <p className="post-preview">{post.body?.slice(0, 120)}...</p>
        <div className="post-card-footer">
          <span className="post-author">
            <div className="avatar" style={{width:20,height:20,fontSize:10,display:'inline-flex',alignItems:'center',justifyContent:'center',borderRadius:'50%',background:'var(--surface2)',color:'var(--primary)'}}>
              {post.author_username?.[0]?.toUpperCase()}
            </div>
            {post.author_name || post.author_username}
          </span>
          <span className="text-dim" style={{fontSize:12}}>
            {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
          </span>
          <span className="text-dim" style={{fontSize:12}}>👁 {post.views}</span>
        </div>
      </div>
    </Link>
  );
}
