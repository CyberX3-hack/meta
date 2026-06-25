const { uuidv4, messageQueries, dmQueries, userQueries, memberQueries, serverQueries } = require('./database');
const { authenticateSocket } = require('./auth');

const onlineUsers = new Map();

function setupSocket(io) {
  io.use(authenticateSocket);

  io.on('connection', (socket) => {
    const userId = socket.user.id;
    onlineUsers.set(userId, socket.id);
    userQueries.updateStatus.run('online', userId);
    io.emit('user:status', { userId, status: 'online' });

    console.log(`User connected: ${socket.user.username}`);

    // Join server rooms
    socket.on('server:join', (serverId) => {
      socket.join(`server:${serverId}`);
    });

    socket.on('server:leave', (serverId) => {
      socket.leave(`server:${serverId}`);
    });

    // Join channel room
    socket.on('channel:join', (channelId) => {
      socket.join(`channel:${channelId}`);
    });

    socket.on('channel:leave', (channelId) => {
      socket.leave(`channel:${channelId}`);
    });

    // Channel messages
    socket.on('message:send', (data) => {
      const { channelId, content } = data;
      if (!content || !content.trim()) return;

      const id = uuidv4();
      messageQueries.create.run(id, content.trim(), userId, channelId);

      const user = userQueries.findById.get(userId);
      const message = {
        id,
        content: content.trim(),
        author_id: userId,
        channel_id: channelId,
        username: user.username,
        avatar: user.avatar,
        created_at: new Date().toISOString(),
      };

      io.to(`channel:${channelId}`).emit('message:new', message);
    });

    socket.on('message:edit', (data) => {
      const { messageId, content } = data;
      if (!content || !content.trim()) return;

      messageQueries.update.run(content.trim(), messageId, userId);
      io.emit('message:edited', { id: messageId, content: content.trim(), edited_at: new Date().toISOString() });
    });

    socket.on('message:delete', (data) => {
      const { messageId, channelId } = data;
      messageQueries.delete.run(messageId, userId);
      io.to(`channel:${channelId}`).emit('message:deleted', { id: messageId, channelId });
    });

    // Typing indicators
    socket.on('typing:start', (data) => {
      const user = userQueries.findById.get(userId);
      socket.to(`channel:${data.channelId}`).emit('typing:update', {
        userId,
        username: user.username,
        channelId: data.channelId,
        isTyping: true,
      });
    });

    socket.on('typing:stop', (data) => {
      socket.to(`channel:${data.channelId}`).emit('typing:update', {
        userId,
        channelId: data.channelId,
        isTyping: false,
      });
    });

    // Direct messages
    socket.on('dm:send', (data) => {
      const { receiverId, content } = data;
      if (!content || !content.trim()) return;

      const id = uuidv4();
      dmQueries.create.run(id, content.trim(), userId, receiverId);

      const user = userQueries.findById.get(userId);
      const message = {
        id,
        content: content.trim(),
        sender_id: userId,
        receiver_id: receiverId,
        username: user.username,
        avatar: user.avatar,
        created_at: new Date().toISOString(),
      };

      socket.emit('dm:new', message);
      const receiverSocketId = onlineUsers.get(receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('dm:new', message);
      }
    });

    // Server created notification
    socket.on('server:created', (server) => {
      socket.join(`server:${server.id}`);
    });

    // Member joined notification
    socket.on('server:member_joined', (data) => {
      io.to(`server:${data.serverId}`).emit('member:joined', {
        serverId: data.serverId,
        user: userQueries.findById.get(userId),
      });
    });

    socket.on('disconnect', () => {
      onlineUsers.delete(userId);
      userQueries.updateStatus.run('offline', userId);
      io.emit('user:status', { userId, status: 'offline' });
      console.log(`User disconnected: ${socket.user.username}`);
    });
  });
}

module.exports = { setupSocket, onlineUsers };
