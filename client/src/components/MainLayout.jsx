import { useState, useEffect } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import ServerSidebar from './ServerSidebar';
import ChannelSidebar from './ChannelSidebar';
import ChatArea from './ChatArea';
import MemberSidebar from './MemberSidebar';
import DMSidebar from './DMSidebar';
import DMChat from './DMChat';
import WelcomeScreen from './WelcomeScreen';
import api from '../api';
import { useSocket } from '../context/SocketContext';

export default function MainLayout() {
  const [servers, setServers] = useState([]);
  const [selectedServer, setSelectedServer] = useState(null);
  const [channels, setChannels] = useState([]);
  const [selectedChannel, setSelectedChannel] = useState(null);
  const [members, setMembers] = useState([]);
  const [showMembers, setShowMembers] = useState(true);
  const socket = useSocket();
  const navigate = useNavigate();

  useEffect(() => {
    loadServers();
  }, []);

  useEffect(() => {
    if (selectedServer) {
      loadChannels(selectedServer.id);
      loadMembers(selectedServer.id);
      if (socket) {
        socket.emit('server:join', selectedServer.id);
      }
    }
    return () => {
      if (socket && selectedServer) {
        socket.emit('server:leave', selectedServer.id);
      }
    };
  }, [selectedServer, socket]);

  useEffect(() => {
    if (socket && selectedChannel) {
      socket.emit('channel:join', selectedChannel.id);
      return () => {
        socket.emit('channel:leave', selectedChannel.id);
      };
    }
  }, [selectedChannel, socket]);

  useEffect(() => {
    if (!socket) return;

    const handleStatus = (data) => {
      setMembers(prev => prev.map(m =>
        m.id === data.userId ? { ...m, status: data.status } : m
      ));
    };

    const handleMemberJoined = (data) => {
      if (selectedServer && data.serverId === selectedServer.id) {
        loadMembers(selectedServer.id);
      }
    };

    socket.on('user:status', handleStatus);
    socket.on('member:joined', handleMemberJoined);

    return () => {
      socket.off('user:status', handleStatus);
      socket.off('member:joined', handleMemberJoined);
    };
  }, [socket, selectedServer]);

  const loadServers = async () => {
    try {
      const res = await api.get('/servers');
      setServers(res.data);
    } catch (err) {
      console.error('Failed to load servers:', err);
    }
  };

  const loadChannels = async (serverId) => {
    try {
      const res = await api.get(`/servers/${serverId}/channels`);
      setChannels(res.data);
      if (res.data.length > 0 && !selectedChannel) {
        setSelectedChannel(res.data[0]);
      }
    } catch (err) {
      console.error('Failed to load channels:', err);
    }
  };

  const loadMembers = async (serverId) => {
    try {
      const res = await api.get(`/servers/${serverId}/members`);
      setMembers(res.data);
    } catch (err) {
      console.error('Failed to load members:', err);
    }
  };

  const handleSelectServer = (server) => {
    setSelectedServer(server);
    setSelectedChannel(null);
    navigate(`/channels/${server.id}`);
  };

  const handleSelectChannel = (channel) => {
    setSelectedChannel(channel);
    navigate(`/channels/${selectedServer.id}/${channel.id}`);
  };

  const handleServerCreated = (server) => {
    setServers(prev => [...prev, server]);
    handleSelectServer(server);
    if (socket) {
      socket.emit('server:created', server);
    }
  };

  const handleServerJoined = (server) => {
    setServers(prev => [...prev, server]);
    handleSelectServer(server);
    if (socket) {
      socket.emit('server:member_joined', { serverId: server.id });
    }
  };

  const handleChannelCreated = (channel) => {
    setChannels(prev => [...prev, channel]);
  };

  const handleGoHome = () => {
    setSelectedServer(null);
    setSelectedChannel(null);
    navigate('/channels/@me');
  };

  return (
    <div className="main-layout">
      <ServerSidebar
        servers={servers}
        selectedServer={selectedServer}
        onSelectServer={handleSelectServer}
        onServerCreated={handleServerCreated}
        onServerJoined={handleServerJoined}
        onGoHome={handleGoHome}
      />

      <Routes>
        <Route path="@me" element={
          <>
            <DMSidebar />
            <WelcomeScreen />
          </>
        } />
        <Route path="@me/:userId" element={
          <>
            <DMSidebar />
            <DMChat />
          </>
        } />
        <Route path=":serverId/:channelId?" element={
          <>
            <ChannelSidebar
              server={selectedServer}
              channels={channels}
              selectedChannel={selectedChannel}
              onSelectChannel={handleSelectChannel}
              onChannelCreated={handleChannelCreated}
            />
            {selectedChannel ? (
              <>
                <ChatArea
                  channel={selectedChannel}
                  showMembers={showMembers}
                  onToggleMembers={() => setShowMembers(!showMembers)}
                />
                {showMembers && <MemberSidebar members={members} />}
              </>
            ) : (
              <div className="chat-area">
                <div className="no-channel">
                  <h2>Select a channel</h2>
                  <p>Pick a channel from the sidebar to start chatting</p>
                </div>
              </div>
            )}
          </>
        } />
      </Routes>
    </div>
  );
}
