import crypto from 'node:crypto';
import type { AstroCookies } from 'astro';

export type UserRole = 'super_admin' | 'admin' | 'editor';

export type Permission =
  | 'manage_articles'
  | 'delete_articles'
  | 'manage_trending'
  | 'manage_live'
  | 'manage_settings'
  | 'manage_users'
  | 'manage_ads'
  | 'manage_interviews'
  | 'manage_programs'
  | 'manage_categories'
  | 'manage_about'
  | 'manage_contacts';

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  editor: 'Editor',
};

const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  super_admin: [
    'manage_articles',
    'delete_articles',
    'manage_trending',
    'manage_live',
    'manage_settings',
    'manage_users',
    'manage_ads',
    'manage_interviews',
    'manage_programs',
    'manage_categories',
    'manage_about',
    'manage_contacts',
  ],
  admin: [
    'manage_articles',
    'delete_articles',
    'manage_trending',
    'manage_live',
    'manage_settings',
    'manage_ads',
    'manage_interviews',
    'manage_programs',
    'manage_categories',
    'manage_about',
    'manage_contacts',
  ],
  editor: ['manage_articles', 'manage_trending', 'manage_interviews'],
};

export function can(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

const SESSION_COOKIE = 'c5_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function getSessionSecret(): string {
  return process.env.CANAL5_SESSION_SECRET || 'canal5-dev-secret-change-in-production';
}

export function hashPassword(password: string, existingSalt?: string): string {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  exp: number;
}

export function signSession(payload: Omit<SessionPayload, 'exp'>): string {
  const full: SessionPayload = { ...payload, exp: Date.now() + SESSION_TTL_MS };
  const data = Buffer.from(JSON.stringify(full), 'utf-8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(data)
    .digest('base64url');
  return `${data}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = crypto
    .createHmac('sha256', getSessionSecret())
    .update(data)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf-8')) as SessionPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getSession(cookies: AstroCookies): SessionPayload | null {
  const token = cookies.get(SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}

export function setSessionCookie(cookies: AstroCookies, payload: Omit<SessionPayload, 'exp'>): void {
  const token = signSession(payload);
  cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_MS / 1000,
  });
}

export function clearSessionCookie(cookies: AstroCookies): void {
  cookies.delete(SESSION_COOKIE, { path: '/' });
}
