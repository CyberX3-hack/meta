import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import api from '../api';

export default function DMChat() {
  const { userId } = useParams();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [otherUser, setOtherUser] = useState(null);
  const messagesEndRef = useRef(null);
  const socket = useSocket();
  const { user } = useAuth();

  useEffect(() => {
    if (userId) {
      loadMessages();
      loadUser();
    }
  }, [userId]);

  useEffect(() => {
    if (!socket) return;

    const handleDM = (message) => {
      if (
        (message.sender_id === userId && message.receiver_id === user?.id) ||
        (message.sender_id === user?.id && message.receiver_id === userId)
      ) {
        setMessages(prev => [...prev, message]);
        setTimeout(scrollToBottom, 100);
      }
    };

    socket.on('dm:new', handleDM);
    return () => socket.off('dm:new', handleDM);
  }, [socket, userId, user?.id]);

  const loadMessages = async () => {
    try {
      const res = await api.get(`/dm/${userId}/messages`);
      setMessages(res.data);
      setTimeout(scrollToBottom, 100);
    } catch (err) {
      console.error('Failed to load DMs:', err);
    }
  };

  const loadUser = async () => {
    try {
      const res = await api.get(`/users/search?q=`);
      // Just use info from messages or a direct lookup
    } catch (err) {
      // silently fail
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !socket) return;

    socket.emit('dm:send', {
      receiverId: userId,
      content: newMessage.trim(),
    });

    setNewMessage('');
  };

  const formatTime = (dateStr) => {
    const date = new Date(dateStr);
    const today = new Date();
    const isToday = date.toDateString() === today.toDateString();
    const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return isToday ? `Today at ${timeStr}` : `${date.toLocaleDateString()} ${timeStr}`;
  };

  return (
    <div className="chat-area">
      <div className="chat-header">
        <div className="chat-header-left">
          <span className="dm-header-icon">@</span>
          <h3>{messages.length > 0 ? (messages[0].sender_id === user?.id ? 'Direct Message' : messages[0].username) : 'Direct Message'}</h3>
        </div>
      </div>

      <div className="messages-container">
        <div className="channel-welcome">
          <h2>Direct Message</h2>
          <p>This is the beginning of your direct message history.</p>
        </div>

        {messages.map((msg) => (
          <div key={msg.id} className="message with-header">
            <img src={msg.avatar} alt="" className="message-avatar" />
            <div className="message-content">
              <div className="message-header">
                <span className="message-author">{msg.username}</span>
                <span className="message-time">{formatTime(msg.created_at)}</span>
              </div>
              <div className="message-text">{msg.content}</div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <form className="message-form" onSubmit={handleSend}>
        <div className="message-input-wrapper">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Send a message"
            autoFocus
          />
        </div>
      </form>
    </div>
  );
}
