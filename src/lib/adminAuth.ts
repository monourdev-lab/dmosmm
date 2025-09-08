/**
 * Admin Authentication Utilities
 * Helper functions for managing admin authentication tokens and API requests
 */

// Get the admin token from localStorage
export function getAdminToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('adminToken');
}

// Set the admin token in localStorage
export function setAdminToken(token: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem('adminToken', token);
}

// Remove the admin token from localStorage
export function removeAdminToken(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('adminToken');
}

// Check if admin token exists and is not expired
export function isAdminTokenValid(): boolean {
  const token = getAdminToken();
  if (!token) return false;

  try {
    const tokenParts = token.split('.');
    if (tokenParts.length !== 3) return false;

    const payload = JSON.parse(atob(tokenParts[1]));
    
    // Check if token is expired
    if (payload.exp && payload.exp < Date.now() / 1000) {
      return false;
    }

    // Check if user has admin role
    return payload.role === 'ADMIN' || payload.role === 'SUPER_ADMIN';
  } catch (error) {
    console.error('Error validating admin token:', error);
    return false;
  }
}

// Get admin user info from token
export function getAdminUserFromToken() {
  const token = getAdminToken();
  if (!token) return null;

  try {
    const tokenParts = token.split('.');
    if (tokenParts.length !== 3) return null;

    const payload = JSON.parse(atob(tokenParts[1]));
    
    return {
      id: payload.userId,
      email: payload.email,
      name: payload.name || payload.email.split('@')[0],
      role: payload.role
    };
  } catch (error) {
    console.error('Error decoding admin token:', error);
    return null;
  }
}

// Create headers with admin authorization
export function createAdminHeaders(additionalHeaders: Record<string, string> = {}): HeadersInit {
  const token = getAdminToken();
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...additionalHeaders
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return headers;
}

// Make an authenticated admin API request
export async function adminFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const token = getAdminToken();
  
  if (!token) {
    throw new Error('No admin token found');
  }

  const headers = createAdminHeaders(
    options.headers as Record<string, string> || {}
  );

  return fetch(url, {
    ...options,
    headers
  });
}

// Make an authenticated admin API request with JSON response
export async function adminFetchJSON<T = any>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await adminFetch(url, options);
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Network error' }));
    throw new Error(`HTTP ${response.status}: ${errorData.error || response.statusText}`);
  }
  
  return response.json();
}

// Login admin and store token
export async function adminLogin(email: string, password: string): Promise<any> {
  const response = await fetch('/api/sys-adm-x7k9m2p3q8z5/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json();

  if (response.ok) {
    setAdminToken(data.data.token);
    return data.data;
  } else {
    throw new Error(data.error || 'Login failed');
  }
}

// Logout admin and remove token
export function adminLogout(): void {
  removeAdminToken();
  if (typeof window !== 'undefined') {
    window.location.href = '/sys-adm-x7k9m2p3q8z5/login';
  }
}

// Debug function to log token info
export function debugAdminToken(): void {
  if (typeof window === 'undefined') return;
  
  const token = getAdminToken();
  console.log('=== Admin Token Debug ===');
  console.log('Token exists:', !!token);
  console.log('Token valid:', isAdminTokenValid());
  
  if (token) {
    console.log('Token:', token.substring(0, 50) + '...');
    console.log('User info:', getAdminUserFromToken());
    
    try {
      const tokenParts = token.split('.');
      const payload = JSON.parse(atob(tokenParts[1]));
      console.log('Token payload:', payload);
      console.log('Expires at:', new Date(payload.exp * 1000).toLocaleString());
      console.log('Is expired:', payload.exp < Date.now() / 1000);
    } catch (error) {
      console.error('Error decoding token:', error);
    }
  }
}
