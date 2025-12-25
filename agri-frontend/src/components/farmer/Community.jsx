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
  FaTrash,
  FaImage,
  FaTimes,
  FaCheckCircle,
  FaUserCircle
} from 'react-icons/fa';
import '../../styles/farmer/Community.css';

const Community = () => {
  const { language, t } = useLanguage();
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [newPost, setNewPost] = useState({
    content: '',
    category: 'General',
    image: null,
    imagePreview: null
  });

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      const response = await axios.get('/community/feed');
      if (response.data.success) {
        setPosts(response.data.data || response.data.posts || []);
      }
    } catch (error) {
      console.error('Fetch posts error:', error);
      toast.error(language === 'ta' ? 'இடுகைகளை ஏற்ற முடியவில்லை' : 'Failed to load posts');
    } finally {
      setLoading(false);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error(language === 'ta' ? 'படம் 5MB க்கு மேல் இருக்கக்கூடாது' : 'Image must be less than 5MB');
        return;
      }
      setNewPost({
        ...newPost,
        image: file,
        imagePreview: URL.createObjectURL(file)
      });
    }
  };

  const removeImage = () => {
    setNewPost({
      ...newPost,
      image: null,
      imagePreview: null
    });
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    
    if (!newPost.content.trim()) {
      toast.error(language === 'ta' ? 'உள்ளடக்கம் காலியாக இருக்கக்கூடாது' : 'Content cannot be empty');
      return;
    }

    if (newPost.content.length > 2000) {
      toast.error(language === 'ta' ? 'உள்ளடக்கம் 2000 எழுத்துக்களுக்கு மேல் இருக்கக்கூடாது' : 'Content must be less than 2000 characters');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('content', newPost.content.trim());
      formData.append('category', newPost.category);
      
      if (newPost.image) {
        formData.append('image', newPost.image);
      }

      const response = await axios.post('/community/posts', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.success) {
        toast.success(language === 'ta' ? 'இடுகை வெற்றிகரமாக உருவாக்கப்பட்டது!' : 'Post created successfully!');
        setShowCreatePost(false);
        setNewPost({ content: '', category: 'General', image: null, imagePreview: null });
        fetchPosts();
      }
    } catch (error) {
      console.error('Create post error:', error);
      const errorMsg = error.response?.data?.message || 
                       error.response?.data?.error || 
                       (language === 'ta' ? 'இடுகை உருவாக்க முடியவில்லை' : 'Failed to create post');
      toast.error(errorMsg);
    }
  };

  const handleLike = async (postId) => {
    try {
      await axios.post(`/community/posts/${postId}/like`);
      fetchPosts();
    } catch (error) {
      console.error('Like error:', error);
      toast.error(language === 'ta' ? 'விரும்பு செயல்படுத்த முடியவில்லை' : 'Failed to like post');
    }
  };

  const handleComment = async (postId, commentText) => {
    if (!commentText.trim()) return;

    if (commentText.length > 500) {
      toast.error(language === 'ta' ? 'கருத்து 500 எழுத்துக்களுக்கு மேல் இருக்கக்கூடாது' : 'Comment must be less than 500 characters');
      return;
    }

    try {
      await axios.post(`/community/posts/${postId}/comments`, {
        text: commentText.trim()
      });
      toast.success(language === 'ta' ? 'கருத்து சேர்க்கப்பட்டது' : 'Comment added');
      fetchPosts();
    } catch (error) {
      console.error('Comment error:', error);
      toast.error(language === 'ta' ? 'கருத்து சேர்க்க முடியவில்லை' : 'Failed to add comment');
    }
  };

  const handleDelete = async (postId) => {
    if (!window.confirm(language === 'ta' ? 'இந்த இடுகையை நிச்சயமாக நீக்க விரும்புகிறீர்களா?' : 'Are you sure you want to delete this post?')) return;

    try {
      await axios.delete(`/community/posts/${postId}`);
      toast.success(language === 'ta' ? 'இடுகை நீக்கப்பட்டது' : 'Post deleted');
      setPosts(posts.filter(p => p._id !== postId));
    } catch (error) {
      console.error('Delete error:', error);
      toast.error(language === 'ta' ? 'இடுகை நீக்க முடியவில்லை' : 'Failed to delete post');
    }
  };

  if (loading) {
    return (
      <div className="community-page">
        <Navbar />
        <div className="loading-container">
          <div className="spinner"></div>
          <p>{language === 'ta' ? 'ஏற்றுகிறது..."' : 'Loading...'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="community-page">
      <Navbar />
      
      <div className="community-container">
        {/* Modern Header */}
        <div className="community-header-modern">
          <div className="header-content-modern">
            <h1>
              {language === 'ta' ? 'சமூக மன்றம்' : 'Community Forum'}
            </h1>
            <p className="subtitle">
              {language === 'ta' 
                ? 'விவசாயிகளுடன் உங்கள் அனுபவங்களைப் பகிர்ந்து கொள்ளுங்கள்' 
                : 'Share your experiences with fellow farmers'}
            </p>
          </div>
          <button 
            className="btn-create-post-modern"
            onClick={() => setShowCreatePost(!showCreatePost)}
          >
            <FaPlus />
            <span>{language === 'ta' ? 'புதிய இடுகை' : 'New Post'}</span>
          </button>
        </div>

        {/* Modern Create Post Form */}
        {showCreatePost && (
          <div className="create-post-modal">
            <div className="modal-content">
              <div className="modal-header">
                <h2>{language === 'ta' ? 'புதிய இடுகை உருவாக்கு' : 'Create New Post'}</h2>
                <button className="close-btn" onClick={() => {
                  setShowCreatePost(false);
                  setNewPost({ content: '', category: 'General', image: null, imagePreview: null });
                }}>
                  <FaTimes />
                </button>
              </div>
              
              <form className="create-post-form-modern" onSubmit={handleCreatePost}>
                <div className="form-group-modern">
                  <label>{language === 'ta' ? 'வகை' : 'Category'}</label>
                  <select
                    value={newPost.category}
                    onChange={(e) => setNewPost({...newPost, category: e.target.value})}
                    className="select-modern"
                    required
                  >
                    <option value="General">{language === 'ta' ? 'பொது' : 'General'}</option>
                    <option value="Question">{language === 'ta' ? 'கேள்வி' : 'Question'}</option>
                    <option value="Tip">{language === 'ta' ? 'விவசாய உதவிக்குறிப்பு' : 'Farming Tip'}</option>
                    <option value="Success Story">{language === 'ta' ? 'வெற்றிக் கதை' : 'Success Story'}</option>
                    <option value="Market Update">{language === 'ta' ? 'சந்தை புதுப்பிப்பு' : 'Market Update'}</option>
                  </select>
                </div>

                <div className="form-group-modern">
                  <textarea
                    placeholder={language === 'ta' ? 'உங்கள் எண்ணங்களை பகிரவும்...' : 'Share your thoughts...'}
                    value={newPost.content}
                    onChange={(e) => setNewPost({...newPost, content: e.target.value})}
                    className="textarea-modern"
                    required
                    rows="6"
                    maxLength="2000"
                  />
                  <div className="char-count-modern">
                    {newPost.content.length}/2000 {language === 'ta' ? 'எழுத்துக்கள்' : 'characters'}
                  </div>
                </div>

                {/* Image Upload Section */}
                <div className="image-upload-section">
                  {newPost.imagePreview ? (
                    <div className="image-preview-container">
                      <img src={newPost.imagePreview} alt="Preview" className="image-preview" />
                      <button type="button" className="remove-image-btn" onClick={removeImage}>
                        <FaTimes />
                      </button>
                    </div>
                  ) : (
                    <label className="upload-label-modern">
                      <FaImage className="upload-icon" />
                      <span>{language === 'ta' ? 'படம் பதிவேற்று' : 'Upload Photo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageChange}
                        className="file-input-hidden"
                      />
                    </label>
                  )}
                </div>

                <div className="form-actions-modern">
                  <button type="submit" className="btn-submit-modern">
                    <FaCheckCircle />
                    <span>{language === 'ta' ? 'பதிவிடு' : 'Post'}</span>
                  </button>
                  <button 
                    type="button" 
                    className="btn-cancel-modern"
                    onClick={() => {
                      setShowCreatePost(false);
                      setNewPost({ content: '', category: 'General', image: null, imagePreview: null });
                    }}
                  >
                    <span>{language === 'ta' ? 'ரத்து' : 'Cancel'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modern Posts Feed */}
        <div className="posts-feed-modern">
          {posts.length === 0 ? (
            <div className="empty-state-modern">
              <FaUserCircle className="empty-icon" />
              <p>{language === 'ta' ? 'இன்னும் இடுகைகள் இல்லை' : 'No posts yet'}</p>
              <button 
                className="btn-primary-modern"
                onClick={() => setShowCreatePost(true)}
              >
                {language === 'ta' ? 'முதல் இடுகையை உருவாக்கு' : 'Create First Post'}
              </button>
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

// Modern Post Card Component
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

  const isLiked = post.likes?.some(userId => userId === currentUser?.id || userId?._id === currentUser?.id);
  
  // Handle image URL - check if it's a full URL or relative path
  let imageUrl = null;
  if (post.image) {
    if (post.image.startsWith('http://') || post.image.startsWith('https://')) {
      imageUrl = post.image;
    } else if (post.image.startsWith('/')) {
      // Relative path from backend
      const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      imageUrl = `${apiBase.replace('/api', '')}${post.image}`;
    } else {
      imageUrl = post.image;
    }
  }

  return (
    <div className="post-card-modern">
      <div className="post-header-modern">
        <div className="author-info-modern">
          <div className="author-avatar">
            <FaUserCircle />
          </div>
          <div className="author-details">
            <strong className="author-name">{post.authorId?.name || 'Anonymous'}</strong>
            <span className="author-location">
              {post.authorId?.location?.village || ''} {post.authorId?.location?.district ? `, ${post.authorId.location.district}` : ''}
            </span>
          </div>
        </div>
        <div className="post-meta">
          <span className="category-badge-modern">{post.category}</span>
          <span className="post-time-modern">
            {new Date(post.createdAt).toLocaleDateString(language === 'ta' ? 'ta-IN' : 'en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric'
            })}
          </span>
        </div>
      </div>

      <div className="post-content-modern">
        <p>{post.content}</p>
        {post.image && (
          <div className="post-image-container">
            <img src={imageUrl} alt="Post" className="post-image-modern" />
          </div>
        )}
      </div>

      <div className="post-actions-modern">
        <button 
          className={`action-btn-modern ${isLiked ? 'liked' : ''}`}
          onClick={() => onLike(post._id)}
        >
          <FaHeart className={isLiked ? 'liked-icon' : ''} />
          <span>{post.likes?.length || 0}</span>
        </button>

        <button 
          className="action-btn-modern"
          onClick={() => setShowCommentInput(!showCommentInput)}
        >
          <FaComment />
          <span>{post.comments?.length || 0}</span>
        </button>

        {post.authorId?._id === currentUser?.id && (
          <button 
            className="action-btn-modern delete-btn-modern"
            onClick={() => onDelete(post._id)}
            title={language === 'ta' ? 'நீக்கு' : 'Delete'}
          >
            <FaTrash />
          </button>
        )}
      </div>

      {/* Comment Input */}
      {showCommentInput && (
        <form className="comment-input-form-modern" onSubmit={handleSubmitComment}>
          <input
            type="text"
            placeholder={language === 'ta' ? 'உங்கள் கருத்தை எழுதுக...' : 'Write a comment...'}
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            maxLength="500"
            className="comment-input-modern"
          />
          <button type="submit" className="comment-submit-btn">
            {language === 'ta' ? 'பதிவிடு' : 'Post'}
          </button>
        </form>
      )}

      {/* Comments section */}
      {post.comments && post.comments.length > 0 && (
        <div className="comments-section-modern">
          {post.comments.map((comment, idx) => (
            <div key={idx} className="comment-modern">
              <div className="comment-avatar">
                <FaUserCircle />
              </div>
              <div className="comment-content">
                <strong className="comment-author">{comment.userId?.name || 'User'}</strong>
                <p className="comment-text">{comment.text}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Community;
