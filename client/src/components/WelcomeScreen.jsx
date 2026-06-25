import { useAuth } from '../context/AuthContext';

export default function WelcomeScreen() {
  const { user } = useAuth();

  return (
    <div className="chat-area welcome-screen">
      <div className="welcome-content">
        <div className="welcome-icon">
          <svg width="80" height="80" viewBox="0 0 24 24">
            <path fill="#5865F2" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
          </svg>
        </div>
        <h1>Welcome, {user?.username}!</h1>
        <p className="welcome-subtitle">Here are some tips to get started:</p>
        <div className="welcome-cards">
          <div className="welcome-card">
            <div className="welcome-card-icon">
              <svg width="40" height="40" viewBox="0 0 24 24"><path fill="#5865F2" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/></svg>
            </div>
            <h3>Create a Server</h3>
            <p>Click the + button in the sidebar to create your own server and invite friends.</p>
          </div>
          <div className="welcome-card">
            <div className="welcome-card-icon">
              <svg width="40" height="40" viewBox="0 0 24 24"><path fill="#3BA55C" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>
            </div>
            <h3>Join a Server</h3>
            <p>Got an invite code? Use it to join your friends' servers.</p>
          </div>
          <div className="welcome-card">
            <div className="welcome-card-icon">
              <svg width="40" height="40" viewBox="0 0 24 24"><path fill="#ED4245" d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z"/></svg>
            </div>
            <h3>Start Chatting</h3>
            <p>Send messages in channels and direct messages to your friends.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
