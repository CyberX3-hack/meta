import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api';

export default function DMSidebar() {
  const [conversations, setConversations] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    loadConversations();
  }, []);

  const loadConversations = async () => {
    try {
      const res = await api.get('/dm/conversations');
      setConversations(res.data);
    } catch (err) {
      console.error('Failed to load conversations:', err);
    }
  };

  const handleSearch = async (q) => {
    setSearchQuery(q);
    if (q.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    try {
      const res = await api.get(`/users/search?q=${encodeURIComponent(q)}`);
      setSearchResults(res.data);
    } catch (err) {
      console.error('Search failed:', err);
    }
  };

  const startDM = (userId) => {
    setSearchQuery('');
    setSearchResults([]);
    navigate(`/channels/@me/${userId}`);
  };

  return (
    <div className="channel-sidebar dm-sidebar">
      <div className="channel-sidebar-header">
        <input
          type="text"
          placeholder="Find or start a conversation"
          className="dm-search"
          value={searchQuery}
          onChange={e => handleSearch(e.target.value)}
        />
      </div>

      {searchResults.length > 0 && (
        <div className="search-results">
          {searchResults.map(u => (
            <div key={u.id} className="dm-item" onClick={() => startDM(u.id)}>
              <img src={u.avatar} alt="" className="dm-avatar" />
              <span>{u.username}</span>
              <div className={`status-dot-sm ${u.status}`}></div>
            </div>
          ))}
        </div>
      )}

      <div className="dm-section-header">
        <span>DIRECT MESSAGES</span>
      </div>

      <div className="dm-list">
        {conversations.map(conv => (
          <div
            key={conv.id}
            className="dm-item"
            onClick={() => startDM(conv.id)}
          >
            <img src={conv.avatar} alt="" className="dm-avatar" />
            <span>{conv.username}</span>
          </div>
        ))}
        {conversations.length === 0 && (
          <p className="dm-empty">No conversations yet. Search for users above!</p>
        )}
      </div>

      <div className="user-panel">
        <div className="user-panel-info">
          <img src={user?.avatar} alt="" className="user-panel-avatar" />
          <div className="user-panel-text">
            <span className="user-panel-name">{user?.username}</span>
            <span className="user-panel-status">Online</span>
          </div>
        </div>
        <button className="logout-btn" onClick={logout} title="Log Out">
          <svg width="20" height="20" viewBox="0 0 24 24">
            <path fill="currentColor" d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/>
          </svg>
        </button>
      </div>
    </div>
  );
}
