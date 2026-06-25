import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import CreateServerModal from './CreateServerModal';

export default function ServerSidebar({ servers, selectedServer, onSelectServer, onServerCreated, onServerJoined, onGoHome }) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const { user } = useAuth();

  return (
    <div className="server-sidebar">
      <div
        className={`server-icon home-icon ${!selectedServer ? 'active' : ''}`}
        onClick={onGoHome}
        title="Direct Messages"
      >
        <svg width="28" height="20" viewBox="0 0 28 20">
          <path fill="currentColor" d="M23.0212 1.67671C21.3107 0.879656 19.5079 0.318797 17.6584 0C17.4062 0.461742 17.1749 0.934541 16.9708 1.4184C15.003 1.12145 12.9974 1.12145 11.0292 1.4184C10.8251 0.934541 10.5765 0.461744 10.3415 0C8.49019 0.322199 6.68494 0.885372 4.97458 1.68516C0.715757 7.94646 -0.438738 14.0512 0.137809 20.0652C2.18418 21.5438 4.48203 22.6802 6.9366 23.4216C7.47124 22.7135 7.95481 21.9684 8.3627 21.1926C7.59588 20.9143 6.85747 20.5698 6.15678 20.1625C6.34502 20.0279 6.52921 19.8888 6.70746 19.7497C12.0581 22.2275 17.9559 22.2275 23.2684 19.7497C23.4508 19.8929 23.635 20.032 23.8192 20.1625C23.1142 20.5741 22.3757 20.9186 21.6046 21.1969C22.0171 21.9727 22.4964 22.7178 23.0394 23.4259C25.4983 22.6845 27.7999 21.5481 29.8502 20.0652C30.5168 13.013 28.8513 7.05368 23.0212 1.67671Z" />
        </svg>
      </div>

      <div className="server-separator"></div>

      {servers.map(server => (
        <div
          key={server.id}
          className={`server-icon ${selectedServer?.id === server.id ? 'active' : ''}`}
          onClick={() => onSelectServer(server)}
          title={server.name}
        >
          {server.icon ? (
            <img src={server.icon} alt={server.name} />
          ) : (
            <span>{server.name.charAt(0).toUpperCase()}</span>
          )}
        </div>
      ))}

      <div
        className="server-icon add-server"
        onClick={() => setShowCreateModal(true)}
        title="Add a Server"
      >
        <svg width="24" height="24" viewBox="0 0 24 24">
          <path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/>
        </svg>
      </div>

      {showCreateModal && (
        <CreateServerModal
          onClose={() => setShowCreateModal(false)}
          onCreated={onServerCreated}
          onJoined={onServerJoined}
        />
      )}
    </div>
  );
}
