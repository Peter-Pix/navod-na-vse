import { sqliteTable, text, integer, real, primaryKey, index } from 'drizzle-orm/sqlite-core';

// ============================================================
// USERS & AUTH
// ============================================================
export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  username: text('username').notNull().unique(),
  email: text('email').notNull().unique(),
  password: text('password'), // hashed (bcrypt) — null for OAuth users
  googleId: text('google_id').unique(),
  avatarUrl: text('avatar_url'),
  plan: text('plan', { enum: ['free', 'premium'] }).notNull().default('free'),
  isAdmin: integer('is_admin', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

// Daily credit tracking for freemium model
export const userCredits = sqliteTable('user_credits', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull().references(() => users.id),
  date: text('date').notNull(), // YYYY-MM-DD
  usedCount: integer('used_count').notNull().default(0),
  maxCount: integer('max_count').notNull().default(5), // free = 5, premium = 999999
}, (table) => ({
  userDateIdx: index('user_date_idx').on(table.userId, table.date),
}));

// ============================================================
// KNOWLEDGE GRAPH
// ============================================================
export const nodes = sqliteTable('nodes', {
  id: text('id').primaryKey(), // UUID
  type: text('type').notNull(), // 'MANUAL' | 'CONCEPT' | 'TOOL' | 'CATEGORY' | 'PERSON'
  name: text('name').notNull(),
  content: text('content'), // JSON string
  metadata: text('metadata'), // JSON string
  embedding: text('embedding'), // JSON array for RAG
  isPublic: integer('is_public', { mode: 'boolean' }).notNull().default(true),
  status: text('status', { enum: ['draft', 'published', 'archived'] }).notNull().default('published'),
  score: integer('score').notNull().default(0),
  viewCount: integer('view_count').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const edges = sqliteTable('edges', {
  id: text('id').primaryKey(),
  fromNodeId: text('from_node_id').notNull().references(() => nodes.id),
  toNodeId: text('to_node_id').notNull().references(() => nodes.id),
  relationType: text('relation_type').notNull(),
  weight: real('weight').default(1.0),
  metadata: text('metadata'),
}, (table) => ({
  fromIdx: index('from_node_idx').on(table.fromNodeId),
  toIdx: index('to_node_idx').on(table.toNodeId),
}));

export const taxonomy = sqliteTable('taxonomy', {
  id: text('id').primaryKey(),
  nodeId: text('node_id').notNull().references(() => nodes.id),
  parentId: text('parent_id').references(() => nodes.id),
  level: integer('level').default(0),
});

// ============================================================
// VOTING & FEEDBACK
// ============================================================
export const nodeVotes = sqliteTable('node_votes', {
  userId: integer('user_id').notNull().references(() => users.id),
  nodeId: text('node_id').notNull().references(() => nodes.id),
  value: integer('value').notNull(), // 1 = upvote, -1 = downvote
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
}, (table) => ({
  pk: primaryKey({ columns: [table.userId, table.nodeId] }),
}));

export const comments = sqliteTable('comments', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').references(() => users.id),
  nodeId: text('node_id').references(() => nodes.id),
  text: text('text').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

// ============================================================
// VERSIONING (for future collaborative editing)
// ============================================================
export const nodeVersions = sqliteTable('node_versions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  nodeId: text('node_id').notNull().references(() => nodes.id),
  content: text('content').notNull(),
  editedBy: integer('edited_by').references(() => users.id),
  reason: text('reason'),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

// ============================================================
// TAGS
// ============================================================
export const tags = sqliteTable('tags', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
});

export const nodeTags = sqliteTable('node_tags', {
  nodeId: text('node_id').notNull().references(() => nodes.id),
  tagId: integer('tag_id').notNull().references(() => tags.id),
}, (table) => ({
  pk: primaryKey({ columns: [table.nodeId, table.tagId] }),
}));

// ============================================================
// LEGACY (for backward compatibility during migration)
// ============================================================
export const manuals = sqliteTable('manuals', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  content: text('content').notNull(),
  marketing: text('marketing'),
  stats: text('stats'),
  userId: integer('user_id').references(() => users.id),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const manualTags = sqliteTable('manual_tags', {
  manualId: integer('manual_id').references(() => manuals.id),
  tagId: integer('tag_id').references(() => tags.id),
});

export const likes = sqliteTable('likes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').references(() => users.id),
  manualId: integer('manual_id'),
});
