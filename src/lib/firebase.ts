import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, signOut } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import type { TraderProfile } from '../types.ts';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);

let memorySessionToken: string | null = null;

export function setSessionToken(token: string | null): void {
  memorySessionToken = token;
}

export async function manualSignIn(
  email: string,
  password: string,
): Promise<{ token: string; user: TraderProfile }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim(), password }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    token?: string;
    user?: TraderProfile;
    error?: string;
  };
  if (!res.ok || !data.token || !data.user) {
    throw new Error(data.error ?? 'Invalid email or password.');
  }
  memorySessionToken = data.token;
  return { token: data.token, user: data.user };
}

export async function manualSignUp(params: {
  email: string;
  password: string;
  displayName: string;
  broker: string;
  tradingCapital: number;
}): Promise<{ token: string; user: TraderProfile }> {
  const res = await fetch('/api/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: params.email.trim(),
      password: params.password,
      displayName: params.displayName.trim(),
      broker: params.broker,
      tradingCapital: params.tradingCapital,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    token?: string;
    user?: TraderProfile;
    error?: string;
  };
  if (!res.ok || !data.token || !data.user) {
    throw new Error(data.error ?? 'Unable to create trader account.');
  }
  memorySessionToken = data.token;
  return { token: data.token, user: data.user };
}

export const logOut = async () => {
  memorySessionToken = null;
  if (auth.currentUser) {
    await signOut(auth);
  }
};

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);

  if (memorySessionToken) {
    headers.set('Authorization', `Bearer ${memorySessionToken}`);
  } else {
    await auth.authStateReady();
    const user = auth.currentUser;
    if (!user) {
      throw new Error('Please sign in to access your trading journal.');
    }
    const token = await user.getIdToken();
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}
