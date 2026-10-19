import { useState } from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';

const mutations = vi.hoisted(() => ({
  login: { mutateAsync: vi.fn() },
  refresh: { mutateAsync: vi.fn() },
  logout: { mutate: vi.fn() },
}));

vi.mock('@/shared/api/generated/auth-controller/auth-controller', () => ({
  useLogin: () => mutations.login,
  useRefreshtoken: () => mutations.refresh,
  useLogout: () => mutations.logout,
}));

function AuthHarness() {
  const { user, token, isAuthenticated, login, refreshToken } = useAuth();
  const [loginResult, setLoginResult] = useState('not called');

  return (
    <section>
      <output data-testid="token">{token ?? 'no-token'}</output>
      <output data-testid="authenticated">{String(isAuthenticated)}</output>
      <output data-testid="user">{user?.email ?? 'no-user'}</output>
      <output data-testid="login-result">{loginResult}</output>
      <button
        onClick={() => {
          void login('donor@example.com', 'secret').then((result) =>
            setLoginResult(result?.email ?? 'null')
          );
        }}
      >
        login
      </button>
      <button onClick={() => void refreshToken()}>refresh</button>
    </section>
  );
}

function renderAuth() {
  return render(
    <AuthProvider>
      <AuthHarness />
    </AuthProvider>
  );
}

const user = {
  id: 42,
  email: 'donor@example.com',
  firstName: 'Donor',
  lastName: 'One',
  bloodGroup: 'O_POSITIVE',
  role: 'DONOR',
  status: 'ACTIVE',
};

beforeEach(() => {
  localStorage.clear();
  mutations.login.mutateAsync.mockReset();
  mutations.refresh.mutateAsync.mockReset();
  mutations.logout.mutate.mockReset();
  // AuthContext.logout clears the session from `onSettled`, just as the generated mutation does.
  mutations.logout.mutate.mockImplementation((_variables, callbacks) => {
    callbacks?.onSettled?.();
  });
});

describe('AuthContext API response unwrapping', () => {
  it('login reads the ApiResponse body and stores the access token and session', async () => {
    // Generated hooks receive customInstance's unwrapped Axios body:
    // { success, message, data: { accessToken, refreshToken, user } }.
    mutations.login.mutateAsync.mockResolvedValue({
      success: true,
      message: 'signed in',
      data: { accessToken: 'access-1', refreshToken: 'refresh-1', user },
    });

    renderAuth();
    fireEvent.click(screen.getByRole('button', { name: 'login' }));

    await waitFor(() => expect(screen.getByTestId('login-result')).toHaveTextContent(user.email));
    expect(mutations.login.mutateAsync).toHaveBeenCalledWith({
      data: { email: 'donor@example.com', password: 'secret' },
    });

    // The token must be stored from response.data.accessToken. response.data.data would be one
    // level too deep and silently skip these writes, which was the production login bug.
    expect(localStorage.getItem('token')).toBe('access-1');
    expect(localStorage.getItem('refreshToken')).toBe('refresh-1');
    expect(JSON.parse(localStorage.getItem('user') ?? 'null')).toEqual(user);
    expect(screen.getByTestId('token')).toHaveTextContent('access-1');
    expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
  });

  it('refreshToken unwraps the ApiResponse and stores the new access and rotated refresh token', async () => {
    localStorage.setItem('token', 'old-access');
    localStorage.setItem('refreshToken', 'old-refresh');
    mutations.refresh.mutateAsync.mockResolvedValue({
      success: true,
      message: 'refreshed',
      data: { accessToken: 'access-2', refreshToken: 'refresh-2', user },
    });

    renderAuth();
    fireEvent.click(screen.getByRole('button', { name: 'refresh' }));

    await waitFor(() => expect(screen.getByTestId('token')).toHaveTextContent('access-2'));
    expect(mutations.refresh.mutateAsync).toHaveBeenCalledWith({
      data: { refreshToken: 'old-refresh' },
    });
    expect(localStorage.getItem('token')).toBe('access-2');
    expect(localStorage.getItem('refreshToken')).toBe('refresh-2');
    expect(JSON.parse(localStorage.getItem('user') ?? 'null')).toEqual(user);
    expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
  });

  it('clears the stored session and auth state when refreshToken rejects', async () => {
    localStorage.setItem('token', 'old-access');
    localStorage.setItem('refreshToken', 'revoked-refresh');
    localStorage.setItem('user', JSON.stringify(user));
    mutations.refresh.mutateAsync.mockRejectedValue(new Error('refresh token revoked'));

    renderAuth();
    fireEvent.click(screen.getByRole('button', { name: 'refresh' }));

    await waitFor(() => expect(mutations.logout.mutate).toHaveBeenCalled());
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(screen.getByTestId('token')).toHaveTextContent('no-token');
    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
  });

  it('clears the stored session when refresh returns a body without an access token', async () => {
    localStorage.setItem('token', 'old-access');
    localStorage.setItem('refreshToken', 'old-refresh');
    localStorage.setItem('user', JSON.stringify(user));
    mutations.refresh.mutateAsync.mockResolvedValue({
      success: true,
      message: 'empty payload',
      data: {},
    });

    renderAuth();
    fireEvent.click(screen.getByRole('button', { name: 'refresh' }));

    await waitFor(() => expect(mutations.logout.mutate).toHaveBeenCalled());
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
  });

  it('clears the stored session when no refresh token is available', async () => {
    localStorage.setItem('token', 'old-access');
    localStorage.setItem('user', JSON.stringify(user));

    renderAuth();
    fireEvent.click(screen.getByRole('button', { name: 'refresh' }));

    await waitFor(() => expect(mutations.logout.mutate).toHaveBeenCalled());
    expect(mutations.refresh.mutateAsync).not.toHaveBeenCalled();
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
  });
});
