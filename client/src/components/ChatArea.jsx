import { useState, useEffect, useRef } from 'react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import api from '../api';

export default function ChatArea({ channel, showMembers, onToggleMembers }) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [typingUsers, setTypingUsers] = useState([]);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const socket = useSocket();
  const { user } = useAuth();

  useEffect(() => {
    if (channel) {
      loadMessages();
      setMessages([]);
    }
  }, [channel?.id]);

  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (message) => {
      if (message.channel_id === channel?.id) {
        setMessages(prev => [...prev, message]);
        scrollToBottom();
      }
    };

    const handleMessageEdited = (data) => {
      setMessages(prev => prev.map(m =>
        m.id === data.id ? { ...m, content: data.content, edited_at: data.edited_at } : m
      ));
    };

    const handleMessageDeleted = (data) => {
      if (data.channelId === channel?.id) {
        setMessages(prev => prev.filter(m => m.id !== data.id));
      }
    };

    const handleTyping = (data) => {
      if (data.channelId === channel?.id) {
        if (data.isTyping) {
          setTypingUsers(prev => {
            if (prev.find(u => u.userId === data.userId)) return prev;
            return [...prev, { userId: data.userId, username: data.username }];
          });
        } else {
          setTypingUsers(prev => prev.filter(u => u.userId !== data.userId));
        }
      }
    };

    socket.on('message:new', handleNewMessage);
    socket.on('message:edited', handleMessageEdited);
    socket.on('message:deleted', handleMessageDeleted);
    socket.on('typing:update', handleTyping);

    return () => {
      socket.off('message:new', handleNewMessage);
      socket.off('message:edited', handleMessageEdited);
      socket.off('message:deleted', handleMessageDeleted);
      socket.off('typing:update', handleTyping);
    };
  }, [socket, channel?.id]);

  const loadMessages = async () => {
    try {
      const res = await api.get(`/channels/${channel.id}/messages`);
      setMessages(res.data);
      setTimeout(scrollToBottom, 100);
    } catch (err) {
      console.error('Failed to load messages:', err);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !socket) return;

    socket.emit('message:send', {
      channelId: channel.id,
      content: newMessage.trim(),
    });

    socket.emit('typing:stop', { channelId: channel.id });
    setNewMessage('');
  };

  const handleTypingStart = () => {
    if (!socket) return;

    socket.emit('typing:start', { channelId: channel.id });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing:stop', { channelId: channel.id });
    }, 3000);
  };

  const handleDelete = (messageId) => {
    if (!socket) return;
    socket.emit('message:delete', { messageId, channelId: channel.id });
  };

  const formatTime = (dateStr) => {
    const date = new Date(dateStr);
    const today = new Date();
    const isToday = date.toDateString() === today.toDateString();
    const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return isToday ? `Today at ${timeStr}` : `${date.toLocaleDateString()} ${timeStr}`;
  };

  const shouldShowHeader = (msg, idx) => {
    if (idx === 0) return true;
    const prev = messages[idx - 1];
    if (prev.author_id !== msg.author_id) return true;
    const timeDiff = new Date(msg.created_at) - new Date(prev.created_at);
    return timeDiff > 5 * 60 * 1000;
  };

  return (
    <div className="chat-area">
      <div className="chat-header">
        <div className="chat-header-left">
          <span className="channel-hash-lg">#</span>
          <h3>{channel.name}</h3>
        </div>
        <div className="chat-header-right">
          <button
            className={`header-btn ${showMembers ? 'active' : ''}`}
            onClick={onToggleMembers}
            title="Toggle Member List"
          >
            <svg width="24" height="24" viewBox="0 0 24 24">
              <path fill="currentColor" d="M14 8.00598C14 10.211 12.206 12.006 10 12.006C7.795 12.006 6 10.211 6 8.00598C6 5.80098 7.795 4.00598 10 4.00598C12.206 4.00598 14 5.80098 14 8.00598ZM2 19.006C2 15.473 5.29 13.006 10 13.006C14.711 13.006 18 15.473 18 19.006V20.006H2V19.006ZM20 20.006H22V19.006C22 16.4498 20.2085 14.4503 17.2164 13.3382C19.1312 14.4797 20 16.3371 20 19.006V20.006Z"/>
              <path fill="currentColor" d="M14 8.00598C14 10.211 12.206 12.006 10 12.006C7.795 12.006 6 10.211 6 8.00598C6 5.80098 7.795 4.00598 10 4.00598C12.206 4.00598 14 5.80098 14 8.00598Z"/>
            </svg>
          </button>
        </div>
      </div>

      <div className="messages-container">
        <div className="channel-welcome">
          <div className="channel-welcome-icon">#</div>
          <h2>Welcome to #{channel.name}!</h2>
          <p>This is the start of the #{channel.name} channel.</p>
        </div>

        {messages.map((msg, idx) => (
          <div key={msg.id} className={`message ${shouldShowHeader(msg, idx) ? 'with-header' : 'compact'}`}>
            {shouldShowHeader(msg, idx) ? (
              <>
                <img src={msg.avatar} alt="" className="message-avatar" />
                <div className="message-content">
                  <div className="message-header">
                    <span className="message-author">{msg.username}</span>
                    <span className="message-time">{formatTime(msg.created_at)}</span>
                  </div>
                  <div className="message-text">
                    {msg.content}
                    {msg.edited_at && <span className="edited-tag">(edited)</span>}
                  </div>
                </div>
              </>
            ) : (
              <>
                <span className="compact-time">{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                <div className="message-content">
                  <div className="message-text">
                    {msg.content}
                    {msg.edited_at && <span className="edited-tag">(edited)</span>}
                  </div>
                </div>
              </>
            )}
            {msg.author_id === user?.id && (
              <div className="message-actions">
                <button onClick={() => handleDelete(msg.id)} title="Delete">
                  <svg width="16" height="16" viewBox="0 0 24 24">
                    <path fill="currentColor" d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
                  </svg>
                </button>
              </div>
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {typingUsers.length > 0 && (
        <div className="typing-indicator">
          <div className="typing-dots">
            <span></span><span></span><span></span>
          </div>
          <span>
            {typingUsers.map(u => u.username).join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...
          </span>
        </div>
      )}

      <form className="message-form" onSubmit={handleSend}>
        <div className="message-input-wrapper">
          <button type="button" className="attach-btn" title="Attach file">
            <svg width="24" height="24" viewBox="0 0 24 24">
              <path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/>
            </svg>
          </button>
          <input
            type="text"
            value={newMessage}
            onChange={(e) => {
              setNewMessage(e.target.value);
              handleTypingStart();
            }}
            placeholder={`Message #${channel.name}`}
            autoFocus
          />
        </div>
      </form>
    </div>
  );
}
