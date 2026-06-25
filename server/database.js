const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const dbPath = process.env.DB_PATH || path.join(__dirname, '..', 'discord.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    avatar TEXT DEFAULT '',
    status TEXT DEFAULT 'online',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS servers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    icon TEXT DEFAULT '',
    owner_id TEXT NOT NULL,
    invite_code TEXT UNIQUE NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS channels (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT DEFAULT 'text',
    server_id TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (server_id) REFERENCES servers(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    content TEXT NOT NULL,
    author_id TEXT NOT NULL,
    channel_id TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    edited_at DATETIME,
    FOREIGN KEY (author_id) REFERENCES users(id),
    FOREIGN KEY (channel_id) REFERENCES channels(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS server_members (
    server_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    role TEXT DEFAULT 'member',
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (server_id, user_id),
    FOREIGN KEY (server_id) REFERENCES servers(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS direct_messages (
    id TEXT PRIMARY KEY,
    content TEXT NOT NULL,
    sender_id TEXT NOT NULL,
    receiver_id TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sender_id) REFERENCES users(id),
    FOREIGN KEY (receiver_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS friends (
    user_id TEXT NOT NULL,
    friend_id TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, friend_id),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (friend_id) REFERENCES users(id)
  );
`);

function generateInviteCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

const userQueries = {
  create: db.prepare(`INSERT INTO users (id, username, email, password, avatar) VALUES (?, ?, ?, ?, ?)`),
  findByEmail: db.prepare(`SELECT * FROM users WHERE email = ?`),
  findByUsername: db.prepare(`SELECT * FROM users WHERE username = ?`),
  findById: db.prepare(`SELECT id, username, email, avatar, status, created_at FROM users WHERE id = ?`),
  updateStatus: db.prepare(`UPDATE users SET status = ? WHERE id = ?`),
  search: db.prepare(`SELECT id, username, avatar, status FROM users WHERE username LIKE ? AND id != ? LIMIT 20`),
};

const serverQueries = {
  create: db.prepare(`INSERT INTO servers (id, name, icon, owner_id, invite_code) VALUES (?, ?, ?, ?, ?)`),
  findById: db.prepare(`SELECT * FROM servers WHERE id = ?`),
  findByInviteCode: db.prepare(`SELECT * FROM servers WHERE invite_code = ?`),
  getUserServers: db.prepare(`
    SELECT s.*, sm.role FROM servers s
    JOIN server_members sm ON s.id = sm.server_id
    WHERE sm.user_id = ?
  `),
  getMembers: db.prepare(`
    SELECT u.id, u.username, u.avatar, u.status, sm.role FROM users u
    JOIN server_members sm ON u.id = sm.user_id
    WHERE sm.server_id = ?
  `),
  delete: db.prepare(`DELETE FROM servers WHERE id = ? AND owner_id = ?`),
};

const channelQueries = {
  create: db.prepare(`INSERT INTO channels (id, name, type, server_id) VALUES (?, ?, ?, ?)`),
  findById: db.prepare(`SELECT * FROM channels WHERE id = ?`),
  getServerChannels: db.prepare(`SELECT * FROM channels WHERE server_id = ? ORDER BY created_at`),
  delete: db.prepare(`DELETE FROM channels WHERE id = ?`),
};

const messageQueries = {
  create: db.prepare(`INSERT INTO messages (id, content, author_id, channel_id) VALUES (?, ?, ?, ?)`),
  getChannelMessages: db.prepare(`
    SELECT m.*, u.username, u.avatar FROM messages m
    JOIN users u ON m.author_id = u.id
    WHERE m.channel_id = ?
    ORDER BY m.created_at DESC
    LIMIT ? OFFSET ?
  `),
  delete: db.prepare(`DELETE FROM messages WHERE id = ? AND author_id = ?`),
  update: db.prepare(`UPDATE messages SET content = ?, edited_at = CURRENT_TIMESTAMP WHERE id = ? AND author_id = ?`),
};

const memberQueries = {
  add: db.prepare(`INSERT OR IGNORE INTO server_members (server_id, user_id, role) VALUES (?, ?, ?)`),
  remove: db.prepare(`DELETE FROM server_members WHERE server_id = ? AND user_id = ?`),
  isMember: db.prepare(`SELECT * FROM server_members WHERE server_id = ? AND user_id = ?`),
};

const dmQueries = {
  create: db.prepare(`INSERT INTO direct_messages (id, content, sender_id, receiver_id) VALUES (?, ?, ?, ?)`),
  getMessages: db.prepare(`
    SELECT dm.*, u.username, u.avatar FROM direct_messages dm
    JOIN users u ON dm.sender_id = u.id
    WHERE (dm.sender_id = ? AND dm.receiver_id = ?) OR (dm.sender_id = ? AND dm.receiver_id = ?)
    ORDER BY dm.created_at DESC
    LIMIT ? OFFSET ?
  `),
  getConversations: db.prepare(`
    SELECT DISTINCT
      CASE WHEN dm.sender_id = ? THEN dm.receiver_id ELSE dm.sender_id END as other_user_id
    FROM direct_messages dm
    WHERE dm.sender_id = ? OR dm.receiver_id = ?
  `),
};

module.exports = {
  db,
  uuidv4,
  generateInviteCode,
  userQueries,
  serverQueries,
  channelQueries,
  messageQueries,
  memberQueries,
  dmQueries,
};
