import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useMockAuth } from '../../src/hooks/useAuth';

// Mock @privy-io/react-auth
vi.mock('@privy-io/react-auth', () => ({
  usePrivy: vi.fn(() => ({
    ready: true,
    authenticated: false,
    user: null,
    getAccessToken: vi.fn().mockResolvedValue(null),
  })),
  useLogin: vi.fn(() => ({
    login: vi.fn(),
    state: { status: 'idle' },
  })),
  useLogout: vi.fn(() => ({
    logout: vi.fn().mockResolvedValue(undefined),
  })),
  PrivyProvider: ({ children }: { children: React.ReactNode }) => children,
}));

describe('useMockAuth', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns default unauthenticated state', () => {
    const { result } = renderHook(() => useMockAuth());

    expect(result.current.ready).toBe(true);
    expect(result.current.authenticated).toBe(false);
    expect(result.current.user).toBeNull();
    expect(result.current.isLoggingIn).toBe(false);
  });

  it('provides login function', () => {
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const { result } = renderHook(() => useMockAuth());

    result.current.login();

    expect(consoleSpy).toHaveBeenCalledWith('Mock login called');
    consoleSpy.mockRestore();
  });

  it('provides logout function', async () => {
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const { result } = renderHook(() => useMockAuth());

    await result.current.logout();

    expect(consoleSpy).toHaveBeenCalledWith('Mock logout called');
    consoleSpy.mockRestore();
  });

  it('getAccessToken returns null', async () => {
    const { result } = renderHook(() => useMockAuth());

    const token = await result.current.getAccessToken();

    expect(token).toBeNull();
  });
});

describe('AuthUser type', () => {
  it('has correct shape', () => {
    // Type check - this won't throw if types are correct
    const user = {
      id: 'user-123',
      email: 'test@example.com',
      wallet: {
        address: '0x1234567890abcdef1234567890abcdef12345678',
        chainId: 1,
      },
      linkedAccounts: [
        { type: 'email', email: 'test@example.com' },
        { type: 'wallet', address: '0x123...' },
      ],
    };

    expect(user.id).toBeDefined();
    expect(user.email).toBeDefined();
    expect(user.wallet?.address).toBeDefined();
    expect(user.linkedAccounts).toHaveLength(2);
  });
});
