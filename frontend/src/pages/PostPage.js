import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import { getPost, votePost, addComment, acceptSolution, deletePost } from '../api';
import { useAuth } from '../context/AuthContext';
import './PostPage.css';

export default function PostPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchPost = async () => {
    try {
      const res = await getPost(id);
      setPost(res.data);
    } catch { toast.error('Post not found'); navigate('/community'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchPost(); }, [id]);

  const handleVote = async (type) => {
    if (!user) { toast.error('Login to vote'); return; }
    try {
      const res = await votePost(id, type);
      setPost(prev => ({ ...prev, upvotes: res.data.upvotes }));
    } catch { toast.error('Vote failed'); }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmitting(true);
    try {
      const res = await addComment(id, { body: comment });
      setPost(prev => ({ ...prev, comments: [...prev.comments, res.data] }));
      setComment('');
      toast.success('Comment posted!');
    } catch { toast.error('Failed to post comment'); }
    finally { setSubmitting(false); }
  };

  const handleAccept = async (commentId) => {
    try {
      await acceptSolution(id, commentId);
      setPost(prev => ({
        ...prev, is_solved: true,
        comments: prev.comments.map(c => ({ ...c, is_accepted: c.id === commentId }))
      }));
      toast.success('Solution accepted!');
    } catch { toast.error('Failed to accept solution'); }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this post?')) return;
    try {
      await deletePost(id);
      toast.success('Post deleted');
      navigate('/community');
    } catch { toast.error('Failed to delete'); }
  };

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;
  if (!post) return null;

  const isOwner = user?.id === post.user_id;

  return (
    <div className="post-page">
      <div className="container">
        <Link to="/community" className="back-link">← Back to Community</Link>

        <div className="post-layout">
          <div className="post-main">
            {/* Post */}
            <article className="post-full card">
              <div className="post-full-header">
                <div className="post-meta-row">
                  <span className="tag">{post.category}</span>
                  {post.is_solved && <span className="tag tag-success">✓ Solved</span>}
                  {post.tags?.map(t => <span key={t} className="tag tag-accent">{t}</span>)}
                </div>
                <h1 className="post-full-title">{post.title}</h1>
                <div className="post-full-meta">
                  <Link to={`/profile/${post.author_username}`} className="author-link">
                    <div className="avatar" style={{width:32,height:32,fontSize:13}}>
                      {post.author_avatar
                        ? <img src={post.author_avatar} alt="" style={{width:'100%',height:'100%',borderRadius:'50%',objectFit:'cover'}} />
                        : post.author_username?.[0]?.toUpperCase()
                      }
                    </div>
                    <span>{post.author_name || post.author_username}</span>
                    {post.author_job && <span className="text-dim">· {post.author_job}</span>}
                  </Link>
                  <span className="text-dim">
                    {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                  </span>
                  <span className="text-dim">👁 {post.views}</span>
                  {isOwner && (
                    <button className="btn btn-danger btn-sm" style={{marginLeft:'auto'}} onClick={handleDelete}>
                      Delete
                    </button>
                  )}
                </div>
              </div>

              <div className="post-body">{post.body}</div>

              <div className="post-actions">
                <button className="vote-btn" onClick={() => handleVote(1)}>▲ Upvote</button>
                <strong className="vote-num">{post.upvotes}</strong>
                <button className="vote-btn down" onClick={() => handleVote(-1)}>▼</button>
              </div>
            </article>

            {/* Comments */}
            <div className="comments-section">
              <h2>{post.comments?.length || 0} Answer{post.comments?.length !== 1 ? 's' : ''}</h2>

              {post.comments?.map(c => (
                <div key={c.id} className={`comment-card card ${c.is_accepted ? 'accepted' : ''}`}>
                  {c.is_accepted && <div className="accepted-banner">✓ Accepted Solution</div>}
                  <div className="comment-header">
                    <Link to={`/profile/${c.author_username}`} className="author-link">
                      <div className="avatar" style={{width:28,height:28,fontSize:11}}>
                        {c.author_username?.[0]?.toUpperCase()}
                      </div>
                      <span>{c.author_name || c.author_username}</span>
                    </Link>
                    <span className="text-dim">{formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}</span>
                    {isOwner && !post.is_solved && (
                      <button className="btn btn-sm" style={{marginLeft:'auto',background:'rgba(0,212,170,0.15)',color:'var(--success)',border:'1px solid rgba(0,212,170,0.3)'}}
                        onClick={() => handleAccept(c.id)}>
                        ✓ Accept Solution
                      </button>
                    )}
                  </div>
                  <div className="comment-body">{c.body}</div>
                  <div className="comment-votes">▲ {c.upvotes} helpful</div>
                </div>
              ))}

              {/* Reply form */}
              {user ? (
                <form className="reply-form card" onSubmit={handleComment}>
                  <h3>Your Answer</h3>
                  <textarea className="input" rows={5} placeholder="Write your answer or solution..."
                    value={comment} onChange={e => setComment(e.target.value)} required />
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? 'Posting...' : 'Post Answer'}
                  </button>
                </form>
              ) : (
                <div className="login-to-reply card">
                  <p>Know the answer? <Link to="/login">Sign in</Link> to post your solution.</p>
                </div>
              )}
            </div>
          </div>

          {/* Right sidebar */}
          <aside className="post-sidebar">
            <div className="sidebar-card">
              <h4>About the Author</h4>
              <Link to={`/profile/${post.author_username}`} className="author-mini">
                <div className="avatar" style={{width:44,height:44,fontSize:18}}>
                  {post.author_username?.[0]?.toUpperCase()}
                </div>
                <div>
                  <strong>{post.author_name || post.author_username}</strong>
                  {post.author_job && <span className="text-dim">{post.author_job}</span>}
                </div>
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
