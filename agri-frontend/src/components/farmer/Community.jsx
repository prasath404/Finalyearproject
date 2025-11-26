import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import Navbar from '../common/Navbar';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import axios from '../../api/axios';
import { 
  FaPlus, 
  FaHeart, 
  FaComment, 
  FaShare,
  FaTrash 
} from 'react-icons/fa';
import '../../styles/farmer/Community.css';

const Community = () => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [newPost, setNewPost] = useState({
    content: '',
    category: 'General',
    image: null
  });

  // Fetch community feed
  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      const response = await axios.get('/community/feed');
      if (response.data.success) {
        setPosts(response.data.posts || response.data.data || []);
      }
    } catch (error) {
      console.error('Fetch posts error:', error);
      toast.error('Failed to load community posts');
    } finally {
      setLoading(false);
    }
  };

  // Create new post
  const handleCreatePost = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!newPost.content.trim()) {
      toast.error('Post content cannot be empty');
      return;
    }

    if (newPost.content.length > 2000) {
      toast.error('Post content must be less than 2000 characters');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('content', newPost.content.trim());
      formData.append('category', newPost.category);
      
      if (newPost.image) {
        formData.append('image', newPost.image);
      }

      const response = await axios.post('/community/posts', formData);

      if (response.data.success) {
        toast.success('Post created successfully!');
        setShowCreatePost(false);
        setNewPost({ content: '', category: 'General', image: null });
        fetchPosts();
      }
    } catch (error) {
      console.error('Create post error:', error);
      const errorMsg = error.response?.data?.message || 
                       error.response?.data?.error || 
                       'Failed to create post';
      toast.error(errorMsg);
    }
  };

  // Like/Unlike post
  const handleLike = async (postId) => {
    try {
      await axios.post(`/community/posts/${postId}/like`);
      fetchPosts();
    } catch (error) {
      console.error('Like error:', error);
      toast.error('Failed to like post');
    }
  };

  // Add comment
  const handleComment = async (postId, commentText) => {
    if (!commentText.trim()) return;

    if (commentText.length > 500) {
      toast.error('Comment must be less than 500 characters');
      return;
    }

    try {
      await axios.post(`/community/posts/${postId}/comments`, {
        text: commentText.trim()
      });
      toast.success('Comment added');
      fetchPosts();
    } catch (error) {
      console.error('Comment error:', error);
      toast.error('Failed to add comment');
    }
  };

  // Delete post
  const handleDelete = async (postId) => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;

    try {
      await axios.delete(`/community/posts/${postId}`);
      toast.success('Post deleted');
      setPosts(posts.filter(p => p._id !== postId));
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Failed to delete post');
    }
  };

  if (loading) {
    return (
      <div className="community-page">
        <Navbar />
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading community...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="community-page">
      <Navbar />
      
      <div className="community-container">
        {/* Header */}
        <div className="community-header">
          <h1>
            {language === 'ta' ? 'சமூக மன்றம்' : 'Community Forum'}
          </h1>
          <button 
            className="btn-create-post"
            onClick={() => setShowCreatePost(!showCreatePost)}
          >
            <FaPlus />
            {language === 'ta' ? 'புதிய இடுகை' : 'New Post'}
          </button>
        </div>

        {/* Create Post Form */}
        {showCreatePost && (
          <form className="create-post-form" onSubmit={handleCreatePost}>
            <select
              value={newPost.category}
              onChange={(e) => setNewPost({...newPost, category: e.target.value})}
              required
            >
              <option value="General">General</option>
              <option value="Question">Question</option>
              <option value="Tip">Farming Tip</option>
              <option value="Success Story">Success Story</option>
              <option value="Market Update">Market Update</option>
            </select>

            <textarea
              placeholder={language === 'ta' ? 'உங்கள் எண்ணங்களை பகிரவும்...' : 'Share your thoughts...'}
              value={newPost.content}
              onChange={(e) => setNewPost({...newPost, content: e.target.value})}
              required
              rows="4"
              maxLength="2000"
            />
            <small className="char-count">
              {newPost.content.length}/2000 characters
            </small>

            <input
              type="file"
              accept="image/*"
              onChange={(e) => setNewPost({...newPost, image: e.target.files[0]})}
            />

            <div className="form-actions">
              <button type="submit" className="btn-submit">
                {language === 'ta' ? 'பதிவிடு' : 'Post'}
              </button>
              <button 
                type="button" 
                className="btn-cancel"
                onClick={() => {
                  setShowCreatePost(false);
                  setNewPost({ content: '', category: 'General', image: null });
                }}
              >
                {language === 'ta' ? 'ரத்து' : 'Cancel'}
              </button>
            </div>
          </form>
        )}

        {/* Posts Feed */}
        <div className="posts-feed">
          {posts.length === 0 ? (
            <div className="empty-state">
              <p>{language === 'ta' ? 'இன்னும் இடுகைகள் இல்லை' : 'No posts yet'}</p>
            </div>
          ) : (
            posts.map((post) => (
              <PostCard 
                key={post._id}
                post={post}
                language={language}
                currentUser={user}
                onLike={handleLike}
                onDelete={handleDelete}
                onComment={handleComment}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

// Separate Post Card Component for better performance
const PostCard = ({ post, language, currentUser, onLike, onDelete, onComment }) => {
  const [showCommentInput, setShowCommentInput] = useState(false);
  const [commentText, setCommentText] = useState('');

  const handleSubmitComment = (e) => {
    e.preventDefault();
    if (commentText.trim()) {
      onComment(post._id, commentText);
      setCommentText('');
      setShowCommentInput(false);
    }
  };

  const isLiked = post.likes?.some(userId => userId === currentUser?.id);

  return (
    <div className="post-card">
      <div className="post-header">
        <div className="author-info">
          <strong>{post.authorId?.name || 'Anonymous'}</strong>
          <span className="category-badge">{post.category}</span>
        </div>
        <span className="post-time">
          {new Date(post.createdAt).toLocaleDateString()}
        </span>
      </div>

      <div className="post-content">
        <p>{post.content}</p>
        {post.image && (
          <img src={post.image} alt="Post" className="post-image" />
        )}
      </div>

      <div className="post-actions">
        <button 
          className={`action-btn ${isLiked ? 'liked' : ''}`}
          onClick={() => onLike(post._id)}
        >
          <FaHeart className={isLiked ? 'liked' : ''} />
          <span>{post.likes?.length || 0}</span>
        </button>

        <button 
          className="action-btn"
          onClick={() => setShowCommentInput(!showCommentInput)}
        >
          <FaComment />
          <span>{post.comments?.length || 0}</span>
        </button>

        {/* Delete button only for post author */}
        {post.authorId?._id === currentUser?.id && (
          <button 
            className="action-btn delete-btn"
            onClick={() => onDelete(post._id)}
          >
            <FaTrash />
          </button>
        )}
      </div>

      {/* Comment Input */}
      {showCommentInput && (
        <form className="comment-input-form" onSubmit={handleSubmitComment}>
          <input
            type="text"
            placeholder={language === 'ta' ? 'உங்கள் கருத்தை எழுதுக...' : 'Write a comment...'}
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            maxLength="500"
          />
          <button type="submit">
            {language === 'ta' ? 'பதிவிடு' : 'Post'}
          </button>
        </form>
      )}

      {/* Comments section */}
      {post.comments && post.comments.length > 0 && (
        <div className="comments-section">
          {post.comments.map((comment, idx) => (
            <div key={idx} className="comment">
              <strong>{comment.userId?.name || 'User'}</strong>
              <p>{comment.text}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Community;
