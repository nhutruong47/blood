import axios, { type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { AXIOS_INSTANCE } from '@/shared/api/axios-instance';

export interface FakeResponse {
  status?: number;
  data?: unknown;
}

export type RouteHandler = (
  config: InternalAxiosRequestConfig
) => FakeResponse | Promise<FakeResponse>;

export interface FakeAdapter {
  /** Every request the adapter saw, in order. */
  calls: InternalAxiosRequestConfig[];
  /** Count of requests whose URL contains `<needle>`. */
  countMatching(needle: string): number;
  reset(): void;
}

/**
 * Install a deterministic adapter in place of the real network transport on BOTH the shared
 * {@link AXIOS_INSTANCE} (used by the generated client) and the axios default export (used by the
 * `axios.post` refresh call inside axios-instance.ts).
 *
 * The interceptors stay real: only the socket is replaced. That is what lets these tests catch the
 * 401 -> refresh -> retry and the shared in-flight refresh behaviour.
 */
export function installFakeAdapter(handler: RouteHandler): FakeAdapter {
  const calls: InternalAxiosRequestConfig[] = [];

  const adapter = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
    calls.push(config);
    const result = await handler(config);
    const status = result.status ?? 200;

    if (status >= 400) {
      const error = new Error(`Request failed with status code ${status}`) as Error & {
        isAxiosError: boolean;
        config: InternalAxiosRequestConfig;
        response: AxiosResponse;
      };
      error.isAxiosError = true;
      error.config = config;
      error.response = {
        data: result.data,
        status,
        statusText: 'Error',
        headers: {},
        config,
      } as AxiosResponse;
      throw error;
    }

    return {
      data: result.data,
      status,
      statusText: 'OK',
      headers: {},
      config,
    } as AxiosResponse;
  };

  AXIOS_INSTANCE.defaults.adapter = adapter;
  axios.defaults.adapter = adapter;

  return {
    calls,
    countMatching: (needle: string) =>
      calls.filter((c) => typeof c.url === 'string' && c.url.includes(needle)).length,
    reset: () => {
      calls.length = 0;
    },
  };
}

/** Remove the fake transport so no adapter state leaks into another test. */
export function clearFakeAdapter(): void {
  AXIOS_INSTANCE.defaults.adapter = undefined as unknown as typeof AXIOS_INSTANCE.defaults.adapter;
  axios.defaults.adapter = undefined as unknown as typeof axios.defaults.adapter;
}

/** The ApiResponse envelope the backend wraps every payload in. */
export function apiBody<T>(data: T, message = 'ok') {
  return { success: true, message, data };
}
