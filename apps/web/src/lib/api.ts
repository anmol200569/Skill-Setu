import { supabase, isSupabaseConfigured } from './supabase';

export const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

export async function getAuthHeaders(): Promise<HeadersInit> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };

  if (!isSupabaseConfigured) {
    return headers;
  }

  try {
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  } catch (err) {
    console.warn('Could not retrieve Supabase session for auth headers:', err);
  }

  return headers;
}

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = 'ApiError') {
    super(message);
    this.status = status;
    this.code = code;
    this.name = 'ApiError';
  }
}

export async function apiClient<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const authHeaders = await getAuthHeaders();

  const url = endpoint.startsWith('http')
    ? endpoint
    : `${API_BASE_URL}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;

  const config: RequestInit = {
    ...options,
    headers: {
      ...authHeaders,
      ...(options.headers || {})
    }
  };

  // If sending FormData (file uploads), remove Content-Type so browser sets boundary
  if (options.body instanceof FormData) {
    const h = config.headers as Record<string, string>;
    delete h['Content-Type'];
  }

  let response: Response;
  try {
    response = await fetch(url, config);
  } catch {
    throw new ApiError(
      'Unable to reach the Skill Setu server. Please check your internet connection and try again.',
      0,
      'NetworkError'
    );
  }

  if (!response.ok) {
    let errorDetail = 'Request failed. Please try again.';
    let errorCode = 'ApiError';
    try {
      const errorJson = await response.json();
      errorCode = errorJson.error || errorCode;
      errorDetail = errorJson.message || errorJson.error || response.statusText || errorDetail;
    } catch {
      errorDetail = response.statusText || errorDetail;
    }
    throw new ApiError(errorDetail, response.status, errorCode);
  }

  // Handle blob or json
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/pdf')) {
    return (await response.blob()) as unknown as T;
  }

  return response.json();
}
