import { pgTable, serial, varchar, text, integer, timestamp, boolean, jsonb, uniqueIndex, index } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  role: varchar("role", { length: 30 }).notNull().default("PLAYER"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const players = pgTable("players", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  nickname: varchar("nickname", { length: 60 }).notNull().unique(),
  avatarUrl: text("avatar_url"),
  bio: text("bio"),
  totalXp: integer("total_xp").notNull().default(0),
  level: integer("level").notNull().default(1),
  title: varchar("title", { length: 60 }).notNull().default("ROOKIE"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const disciplines = pgTable("disciplines", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 60 }).notNull().unique(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  color: varchar("color", { length: 20 }).notNull().default("#C8FF00"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const seasons = pgTable("seasons", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  year: integer("year").notNull(),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  status: varchar("status", { length: 20 }).notNull().default("SCHEDULED"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const races = pgTable("races", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),
  disciplineId: integer("discipline_id").notNull().references(() => disciplines.id),
  seasonId: integer("season_id").notNull().references(() => seasons.id),
  dateTime: timestamp("date_time").notNull(),
  description: text("description"),
  format: varchar("format", { length: 120 }),
  location: varchar("location", { length: 200 }),
  circuit: varchar("circuit", { length: 200 }),
  vehicle: varchar("vehicle", { length: 200 }),
  mode: varchar("mode", { length: 120 }),
  status: varchar("status", { length: 20 }).notNull().default("SCHEDULED"),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const raceResults = pgTable("race_results", {
  id: serial("id").primaryKey(),
  raceId: integer("race_id").notNull().references(() => races.id, { onDelete: "cascade" }),
  playerId: integer("player_id").notNull().references(() => players.id, { onDelete: "cascade" }),
  position: integer("position").notNull(),
  points: integer("points").notNull(),
  xpAwarded: integer("xp_awarded").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => [
  uniqueIndex("race_results_race_player_unique").on(t.raceId, t.playerId),
  uniqueIndex("race_results_race_position_unique").on(t.raceId, t.position),
]);

export const xpTransactions = pgTable("xp_transactions", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").notNull().references(() => players.id, { onDelete: "cascade" }),
  amount: integer("amount").notNull(),
  reason: varchar("reason", { length: 30 }).notNull(),
  description: text("description").notNull(),
  raceId: integer("race_id").references(() => races.id),
  challengeId: integer("challenge_id").references(() => challenges.id),
  achievementId: integer("achievement_id").references(() => achievements.id),
  adminId: integer("admin_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [
  index("xp_transactions_player_idx").on(t.playerId),
  index("xp_transactions_race_idx").on(t.raceId),
]);

export const levelRules = pgTable("level_rules", {
  level: integer("level").primaryKey(),
  xpRequired: integer("xp_required").notNull(),
});

export const competitionPointRules = pgTable("competition_point_rules", {
  position: integer("position").primaryKey(),
  points: integer("points").notNull(),
});

export const challenges = pgTable("challenges", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description").notNull(),
  type: varchar("type", { length: 40 }).notNull().default("PARTICIPATION"),
  targetValue: integer("target_value").notNull().default(1),
  disciplineId: integer("discipline_id").references(() => disciplines.id),
  rewardXp: integer("reward_xp").notNull().default(50),
  deadline: timestamp("deadline"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const challengeCompletions = pgTable("challenge_completions", {
  id: serial("id").primaryKey(),
  challengeId: integer("challenge_id").notNull().references(() => challenges.id, { onDelete: "cascade" }),
  playerId: integer("player_id").notNull().references(() => players.id, { onDelete: "cascade" }),
  progress: integer("progress").notNull().default(0),
  completedAt: timestamp("completed_at"),
  rewardGiven: boolean("reward_given").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [
  uniqueIndex("challenge_completions_unique").on(t.challengeId, t.playerId),
]);

export const achievements = pgTable("achievements", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  name: varchar("name", { length: 150 }).notNull(),
  description: text("description").notNull(),
  icon: varchar("icon", { length: 20 }).notNull().default("🏆"),
  conditionType: varchar("condition_type", { length: 40 }).notNull(),
  conditionValue: integer("condition_value").notNull().default(1),
  rewardXp: integer("reward_xp").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const playerAchievements = pgTable("player_achievements", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").notNull().references(() => players.id, { onDelete: "cascade" }),
  achievementId: integer("achievement_id").notNull().references(() => achievements.id, { onDelete: "cascade" }),
  unlockedAt: timestamp("unlocked_at").defaultNow().notNull(),
}, (t) => [
  uniqueIndex("player_achievements_unique").on(t.playerId, t.achievementId),
]);

export const adminRoles = pgTable("admin_roles", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 80 }).notNull().unique(),
  permissions: jsonb("permissions").notNull().default({}),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  adminId: integer("admin_id").references(() => users.id),
  action: varchar("action", { length: 120 }).notNull(),
  entityType: varchar("entity_type", { length: 80 }).notNull(),
  entityId: integer("entity_id"),
  details: jsonb("details"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [
  index("audit_logs_created_idx").on(t.createdAt),
]);

export const passwordResets = pgTable("password_resets", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: varchar("token_hash", { length: 255 }).notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
