// Admin API utility with automatic logout on 401 errors
export async function adminApiCall(url: string, options: RequestInit = {}) {
  const token = localStorage.getItem('adminToken');
  
  if (!token) {
    // Redirect to login if no token
    window.location.href = '/sys-adm-x7k9m2p3q8z5/login';
    throw new Error('No admin token found');
  }

  const response = await fetch(url, {
    ...options,
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (response.status === 401) {
    // Token is invalid, clear it and redirect to login
    localStorage.removeItem('adminToken');
    window.location.href = '/sys-adm-x7k9m2p3q8z5/login';
    throw new Error('Authentication failed - redirecting to login');
  }

  return response;
}

export async function adminApiCallJson<T = any>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await adminApiCall(url, options);
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`HTTP ${response.status}: ${error}`);
  }
  
  return response.json();
}
