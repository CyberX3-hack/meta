import { useState } from 'react';
import api from '../api';

export default function ChannelSidebar({ server, channels, selectedChannel, onSelectChannel, onChannelCreated }) {
  const [showCreateChannel, setShowCreateChannel] = useState(false);
  const [newChannelName, setNewChannelName] = useState('');
  const [showInvite, setShowInvite] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCreateChannel = async (e) => {
    e.preventDefault();
    if (!newChannelName.trim()) return;
    try {
      const res = await api.post(`/servers/${server.id}/channels`, { name: newChannelName });
      onChannelCreated(res.data);
      setNewChannelName('');
      setShowCreateChannel(false);
    } catch (err) {
      console.error('Failed to create channel:', err);
    }
  };

  const copyInviteCode = () => {
    navigator.clipboard.writeText(server?.invite_code || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!server) return null;

  return (
    <div className="channel-sidebar">
      <div className="channel-sidebar-header" onClick={() => setShowInvite(!showInvite)}>
        <h3>{server.name}</h3>
        <svg width="18" height="18" viewBox="0 0 24 24">
          <path fill="currentColor" d="M7 10l5 5 5-5z"/>
        </svg>
      </div>

      {showInvite && (
        <div className="invite-section">
          <p className="invite-label">Invite Code</p>
          <div className="invite-code-box">
            <code>{server.invite_code}</code>
            <button onClick={copyInviteCode} className="copy-btn">
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>
      )}

      <div className="channels-list">
        <div className="channel-category">
          <div className="category-header">
            <svg width="12" height="12" viewBox="0 0 24 24">
              <path fill="currentColor" d="M7 10l5 5 5-5z"/>
            </svg>
            <span>TEXT CHANNELS</span>
            <button
              className="add-channel-btn"
              onClick={() => setShowCreateChannel(!showCreateChannel)}
              title="Create Channel"
            >+</button>
          </div>

          {showCreateChannel && (
            <form onSubmit={handleCreateChannel} className="create-channel-form">
              <input
                type="text"
                value={newChannelName}
                onChange={e => setNewChannelName(e.target.value)}
                placeholder="new-channel"
                autoFocus
              />
              <button type="submit" disabled={!newChannelName.trim()}>Create</button>
            </form>
          )}

          {channels.filter(c => c.type === 'text').map(channel => (
            <div
              key={channel.id}
              className={`channel-item ${selectedChannel?.id === channel.id ? 'active' : ''}`}
              onClick={() => onSelectChannel(channel)}
            >
              <span className="channel-hash">#</span>
              <span className="channel-name">{channel.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
