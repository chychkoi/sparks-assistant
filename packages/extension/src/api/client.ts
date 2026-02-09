const API_BASE = 'http://128.140.13.117:3001/api';

async function getTokens(): Promise<{ accessToken: string; refreshToken: string } | null> {
  return new Promise((resolve) => {
    chrome.storage.local.get(['accessToken', 'refreshToken'], (result) => {
      if (result.accessToken && result.refreshToken) {
        resolve({ accessToken: result.accessToken, refreshToken: result.refreshToken });
      } else {
        resolve(null);
      }
    });
  });
}

async function setTokens(accessToken: string, refreshToken: string): Promise<void> {
  return new Promise((resolve) => {
    chrome.storage.local.set({ accessToken, refreshToken }, resolve);
  });
}

async function clearTokens(): Promise<void> {
  return new Promise((resolve) => {
    chrome.storage.local.remove(['accessToken', 'refreshToken'], resolve);
  });
}

async function refreshAccessToken(): Promise<string | null> {
  const tokens = await getTokens();
  if (!tokens?.refreshToken) return null;

  try {
    const response = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: tokens.refreshToken }),
    });

    if (!response.ok) {
      await clearTokens();
      return null;
    }

    const data = await response.json();
    await setTokens(data.accessToken, data.refreshToken);
    return data.accessToken;
  } catch {
    return null;
  }
}

export async function apiRequest(path: string, options: RequestInit = {}): Promise<any> {
  const tokens = await getTokens();
  if (!tokens?.accessToken) throw new Error('Not authenticated');

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${tokens.accessToken}`,
    'X-Device-Label': 'extension',
    ...((options.headers as Record<string, string>) || {}),
  };

  let response = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (response.status === 401) {
    const newToken = await refreshAccessToken();
    if (!newToken) throw new Error('Session expired');
    headers.Authorization = `Bearer ${newToken}`;
    response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: { message: 'Request failed' } }));
    throw new Error(error.error?.message || 'Request failed');
  }

  return response.json();
}

export async function login(email: string, password: string): Promise<any> {
  const response = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Device-Label': 'extension' },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: { message: 'Login failed' } }));
    throw new Error(error.error?.message || 'Login failed');
  }

  const data = await response.json();
  await setTokens(data.accessToken, data.refreshToken);
  return data;
}

export async function logout(): Promise<void> {
  const tokens = await getTokens();
  if (tokens?.refreshToken) {
    try {
      await fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokens.accessToken}`,
        },
        body: JSON.stringify({ refreshToken: tokens.refreshToken }),
      });
    } catch {
      // Ignore
    }
  }
  await clearTokens();
}

export async function isAuthenticated(): Promise<boolean> {
  const tokens = await getTokens();
  return !!tokens?.accessToken;
}

export { setTokens, clearTokens, getTokens };
