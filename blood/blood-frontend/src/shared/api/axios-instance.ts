import axios, { type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';

/**
 * Origin of the API. Defaults to the local backend for development; set VITE_API_BASE_URL in the
 * deployment environment so a built bundle is not hard-wired to localhost.
 */
export const API_BASE_URL: string =
  (import.meta.env?.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:8080';

export const TOKEN_STORAGE_KEY = 'token';
export const REFRESH_TOKEN_STORAGE_KEY = 'refreshToken';
export const USER_STORAGE_KEY = 'user';

export const AXIOS_INSTANCE = axios.create({
  baseURL: API_BASE_URL,
});

interface RetriableConfig extends InternalAxiosRequestConfig {
  _retriedAfterRefresh?: boolean;
}

export function clearStoredSession(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}

/**
 * Access tokens are short lived, so a 401 usually just means "refresh and retry" rather than
 * "signed out". Concurrent 401s share one in-flight refresh so the refresh token is rotated once,
 * not once per failed request (a second rotation would be rejected as token reuse).
 */
let refreshInFlight: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
  if (!refreshToken) {
    return null;
  }

  if (!refreshInFlight) {
    refreshInFlight = axios
      .post(`${API_BASE_URL}/api/refresh`, { refreshToken })
      .then((response) => {
        const payload = response.data?.data;
        if (!payload?.accessToken) {
          return null;
        }
        localStorage.setItem(TOKEN_STORAGE_KEY, payload.accessToken);
        if (payload.refreshToken) {
          localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, payload.refreshToken);
        }
        if (payload.user) {
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(payload.user));
        }
        return payload.accessToken as string;
      })
      .catch(() => {
        clearStoredSession();
        return null;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }

  return refreshInFlight;
}

// Request interceptor: attach the bearer token when one is stored.
AXIOS_INSTANCE.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: on 401, refresh once and replay the original request.
AXIOS_INSTANCE.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error?.config as RetriableConfig | undefined;
    const status = error?.response?.status;
    const isRefreshCall = typeof config?.url === 'string' && config.url.includes('/api/refresh');

    if (status === 401 && config && !config._retriedAfterRefresh && !isRefreshCall) {
      config._retriedAfterRefresh = true;
      const newToken = await refreshAccessToken();
      if (newToken) {
        config.headers.Authorization = `Bearer ${newToken}`;
        return AXIOS_INSTANCE(config);
      }
      clearStoredSession();
    }

    return Promise.reject(error);
  }
);

// Extended AxiosRequestConfig to support 'body' property used by Orval
type ExtendedAxiosRequestConfig = AxiosRequestConfig & {
  body?: unknown;
};

// This custom instance wraps axios so orval can use it
export const customInstance = <T>(
  config: ExtendedAxiosRequestConfig | string,
  options?: ExtendedAxiosRequestConfig
): Promise<T> => {
  const source = axios.CancelToken.source();

  // Normalize config - handle both string URL and config object
  let requestConfig: ExtendedAxiosRequestConfig;

  if (typeof config === 'string') {
    requestConfig = { url: config, ...options };
  } else {
    requestConfig = { ...config, ...options };
  }

  // Orval uses 'body' but axios uses 'data'
  if (requestConfig.body !== undefined && requestConfig.data === undefined) {
    requestConfig.data = requestConfig.body;
    delete requestConfig.body;
  }

  const promise = AXIOS_INSTANCE({
    ...requestConfig,
    cancelToken: source.token,
  }).then(({ data }) => data);

  // @ts-ignore
  promise.cancel = () => {
    source.cancel('Query was cancelled');
  };

  return promise as Promise<T>;
};
