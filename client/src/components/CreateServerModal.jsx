import { useState } from 'react';
import api from '../api';

export default function CreateServerModal({ onClose, onCreated, onJoined }) {
  const [mode, setMode] = useState('choose');
  const [name, setName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/servers', { name });
      onCreated(res.data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create server');
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/servers/join', { inviteCode });
      onJoined(res.data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to join server');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        {mode === 'choose' && (
          <>
            <div className="modal-header">
              <h2>Create or Join a Server</h2>
              <p>Your server is where you and your friends hang out.</p>
              <button className="modal-close" onClick={onClose}>&times;</button>
            </div>
            <div className="modal-body">
              <button className="modal-option" onClick={() => setMode('create')}>
                <div className="option-icon">
                  <svg width="48" height="48" viewBox="0 0 24 24"><path fill="#5865F2" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/></svg>
                </div>
                <span>Create My Own</span>
                <svg width="20" height="20" viewBox="0 0 24 24"><path fill="#b5bac1" d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6z"/></svg>
              </button>
              <button className="modal-option" onClick={() => setMode('join')}>
                <div className="option-icon">
                  <svg width="48" height="48" viewBox="0 0 24 24"><path fill="#3BA55C" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>
                </div>
                <span>Join a Server</span>
                <svg width="20" height="20" viewBox="0 0 24 24"><path fill="#b5bac1" d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6z"/></svg>
              </button>
            </div>
          </>
        )}

        {mode === 'create' && (
          <>
            <div className="modal-header">
              <h2>Create Your Server</h2>
              <p>Give your new server a personality with a name.</p>
              <button className="modal-close" onClick={onClose}>&times;</button>
            </div>
            <div className="modal-body">
              {error && <div className="auth-error">{error}</div>}
              <form onSubmit={handleCreate}>
                <div className="form-group">
                  <label>SERVER NAME</label>
                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="My Awesome Server"
                    required
                    autoFocus
                  />
                </div>
                <div className="modal-actions">
                  <button type="button" className="btn-secondary" onClick={() => setMode('choose')}>Back</button>
                  <button type="submit" className="btn-primary" disabled={loading || !name.trim()}>
                    {loading ? 'Creating...' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </>
        )}

        {mode === 'join' && (
          <>
            <div className="modal-header">
              <h2>Join a Server</h2>
              <p>Enter an invite code to join an existing server.</p>
              <button className="modal-close" onClick={onClose}>&times;</button>
            </div>
            <div className="modal-body">
              {error && <div className="auth-error">{error}</div>}
              <form onSubmit={handleJoin}>
                <div className="form-group">
                  <label>INVITE CODE</label>
                  <input
                    type="text"
                    value={inviteCode}
                    onChange={e => setInviteCode(e.target.value)}
                    placeholder="Enter invite code"
                    required
                    autoFocus
                  />
                </div>
                <div className="modal-actions">
                  <button type="button" className="btn-secondary" onClick={() => setMode('choose')}>Back</button>
                  <button type="submit" className="btn-primary" disabled={loading || !inviteCode.trim()}>
                    {loading ? 'Joining...' : 'Join Server'}
                  </button>
                </div>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
