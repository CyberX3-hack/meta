const express = require('express');
const bcrypt = require('bcryptjs');
const { uuidv4, generateInviteCode, userQueries, serverQueries, channelQueries, messageQueries, memberQueries, dmQueries } = require('./database');
const { generateToken, authenticateToken } = require('./auth');

const router = express.Router();

// Auth Routes
router.post('/auth/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const existingEmail = userQueries.findByEmail.get(email);
    if (existingEmail) {
      return res.status(400).json({ error: 'Email already in use' });
    }

    const existingUsername = userQueries.findByUsername.get(username);
    if (existingUsername) {
      return res.status(400).json({ error: 'Username already taken' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const id = uuidv4();
    const avatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=5865F2&color=fff&bold=true`;

    userQueries.create.run(id, username, email, hashedPassword, avatar);

    const user = userQueries.findById.get(id);
    const token = generateToken(user);

    res.status(201).json({ user, token });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const user = userQueries.findByEmail.get(email);
    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    const token = generateToken(user);
    const safeUser = userQueries.findById.get(user.id);

    res.json({ user: safeUser, token });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/auth/me', authenticateToken, (req, res) => {
  const user = userQueries.findById.get(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

// Server Routes
router.get('/servers', authenticateToken, (req, res) => {
  const servers = serverQueries.getUserServers.all(req.user.id);
  res.json(servers);
});

router.post('/servers', authenticateToken, (req, res) => {
  try {
    const { name, icon } = req.body;
    if (!name) return res.status(400).json({ error: 'Server name is required' });

    const id = uuidv4();
    const inviteCode = generateInviteCode();
    const serverIcon = icon || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=5865F2&color=fff&bold=true&size=96`;

    serverQueries.create.run(id, name, serverIcon, req.user.id, inviteCode);
    memberQueries.add.run(id, req.user.id, 'owner');

    const generalChannelId = uuidv4();
    channelQueries.create.run(generalChannelId, 'general', 'text', id);

    const server = serverQueries.findById.get(id);
    res.status(201).json(server);
  } catch (err) {
    console.error('Create server error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/servers/:serverId', authenticateToken, (req, res) => {
  const member = memberQueries.isMember.get(req.params.serverId, req.user.id);
  if (!member) return res.status(403).json({ error: 'Not a member of this server' });

  const server = serverQueries.findById.get(req.params.serverId);
  if (!server) return res.status(404).json({ error: 'Server not found' });

  res.json(server);
});

router.post('/servers/join', authenticateToken, (req, res) => {
  try {
    const { inviteCode } = req.body;
    if (!inviteCode) return res.status(400).json({ error: 'Invite code is required' });

    const server = serverQueries.findByInviteCode.get(inviteCode.toUpperCase());
    if (!server) return res.status(404).json({ error: 'Invalid invite code' });

    const existing = memberQueries.isMember.get(server.id, req.user.id);
    if (existing) return res.status(400).json({ error: 'Already a member' });

    memberQueries.add.run(server.id, req.user.id, 'member');
    res.json(server);
  } catch (err) {
    console.error('Join server error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.delete('/servers/:serverId', authenticateToken, (req, res) => {
  const result = serverQueries.delete.run(req.params.serverId, req.user.id);
  if (result.changes === 0) return res.status(403).json({ error: 'Not authorized' });
  res.json({ message: 'Server deleted' });
});

// Channel Routes
router.get('/servers/:serverId/channels', authenticateToken, (req, res) => {
  const member = memberQueries.isMember.get(req.params.serverId, req.user.id);
  if (!member) return res.status(403).json({ error: 'Not a member' });

  const channels = channelQueries.getServerChannels.all(req.params.serverId);
  res.json(channels);
});

router.post('/servers/:serverId/channels', authenticateToken, (req, res) => {
  try {
    const { name, type } = req.body;
    if (!name) return res.status(400).json({ error: 'Channel name is required' });

    const member = memberQueries.isMember.get(req.params.serverId, req.user.id);
    if (!member || (member.role !== 'owner' && member.role !== 'admin')) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const id = uuidv4();
    const channelName = name.toLowerCase().replace(/\s+/g, '-');
    channelQueries.create.run(id, channelName, type || 'text', req.params.serverId);

    const channel = channelQueries.findById.get(id);
    res.status(201).json(channel);
  } catch (err) {
    console.error('Create channel error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Message Routes
router.get('/channels/:channelId/messages', authenticateToken, (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  const offset = parseInt(req.query.offset) || 0;
  const messages = messageQueries.getChannelMessages.all(req.params.channelId, limit, offset);
  res.json(messages.reverse());
});

// Member Routes
router.get('/servers/:serverId/members', authenticateToken, (req, res) => {
  const member = memberQueries.isMember.get(req.params.serverId, req.user.id);
  if (!member) return res.status(403).json({ error: 'Not a member' });

  const members = serverQueries.getMembers.all(req.params.serverId);
  res.json(members);
});

// User Search
router.get('/users/search', authenticateToken, (req, res) => {
  const { q } = req.query;
  if (!q) return res.json([]);
  const users = userQueries.search.all(`%${q}%`, req.user.id);
  res.json(users);
});

// DM Routes
router.get('/dm/conversations', authenticateToken, (req, res) => {
  const conversations = dmQueries.getConversations.all(req.user.id, req.user.id, req.user.id);
  const users = conversations.map(c => userQueries.findById.get(c.other_user_id)).filter(Boolean);
  res.json(users);
});

router.get('/dm/:userId/messages', authenticateToken, (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  const offset = parseInt(req.query.offset) || 0;
  const messages = dmQueries.getMessages.all(
    req.user.id, req.params.userId,
    req.params.userId, req.user.id,
    limit, offset
  );
  res.json(messages.reverse());
});

module.exports = router;
