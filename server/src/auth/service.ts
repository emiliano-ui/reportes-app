import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { appDb } from "../db/appDb";
import { env } from "../env";

export type Role = "admin" | "user";

export interface AppUser {
  id: number;
  username: string;
  role: Role;
}

interface UserRow {
  id: number;
  username: string;
  password_hash: string;
  role: Role;
}

const COOKIE_NAME = "reportes_session";
const TOKEN_TTL = "12h";

export function findUserByUsername(username: string): UserRow | undefined {
  return appDb.prepare("SELECT * FROM users WHERE username = ?").get(username) as UserRow | undefined;
}

export function verifyPassword(plain: string, hash: string): boolean {
  return bcrypt.compareSync(plain, hash);
}

export function hashPassword(plain: string): string {
  return bcrypt.hashSync(plain, 10);
}

export function createUser(username: string, password: string, role: Role): AppUser {
  const password_hash = hashPassword(password);
  const info = appDb
    .prepare("INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)")
    .run(username, password_hash, role);
  return { id: Number(info.lastInsertRowid), username, role };
}

export function signToken(user: AppUser): string {
  return jwt.sign({ id: user.id, username: user.username, role: user.role }, env.jwtSecret, {
    expiresIn: TOKEN_TTL,
  });
}

export function verifyToken(token: string): AppUser | null {
  try {
    const decoded = jwt.verify(token, env.jwtSecret) as AppUser;
    return { id: decoded.id, username: decoded.username, role: decoded.role };
  } catch {
    return null;
  }
}

export const cookieName = COOKIE_NAME;

export function listUsers(): AppUser[] {
  return appDb.prepare("SELECT id, username, role FROM users ORDER BY username").all() as AppUser[];
}

export function deleteUser(id: number): void {
  appDb.prepare("DELETE FROM users WHERE id = ?").run(id);
}

export function countAdmins(): number {
  const row = appDb.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'admin'").get() as { c: number };
  return row.c;
}
