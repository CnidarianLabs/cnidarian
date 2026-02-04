import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LoginButton } from '../../src/components/auth/login-button';
import { UserMenu } from '../../src/components/auth/user-menu';
import { AuthGuard } from '../../src/components/auth/auth-guard';

// Mock useAuth hook
const mockLogin = vi.fn();
const mockLogout = vi.fn();
let mockAuthState = {
  ready: true,
  authenticated: false,
  user: null as any,
  login: mockLogin,
  logout: mockLogout,
  getAccessToken: vi.fn().mockResolvedValue(null),
  isLoggingIn: false,
};

vi.mock('../../src/hooks/useAuth', () => ({
  useAuth: () => mockAuthState,
}));

describe('LoginButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuthState = {
      ready: true,
      authenticated: false,
      user: null,
      login: mockLogin,
      logout: mockLogout,
      getAccessToken: vi.fn().mockResolvedValue(null),
      isLoggingIn: false,
    };
  });

  it('renders sign in button', () => {
    render(<LoginButton />);

    expect(screen.getByText('Sign In')).toBeInTheDocument();
  });

  it('calls login on click', () => {
    render(<LoginButton />);

    fireEvent.click(screen.getByRole('button'));

    expect(mockLogin).toHaveBeenCalled();
  });

  it('is disabled when not ready', () => {
    mockAuthState.ready = false;
    render(<LoginButton />);

    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('shows loading state when logging in', () => {
    mockAuthState.isLoggingIn = true;
    render(<LoginButton />);

    expect(screen.getByText('Signing in...')).toBeInTheDocument();
  });

  it('applies primary variant styles', () => {
    render(<LoginButton variant="primary" />);

    const button = screen.getByRole('button');
    expect(button.className).toContain('bg-indigo-600');
  });

  it('applies secondary variant styles', () => {
    render(<LoginButton variant="secondary" />);

    const button = screen.getByRole('button');
    expect(button.className).toContain('bg-gray-100');
  });

  it('applies ghost variant styles', () => {
    render(<LoginButton variant="ghost" />);

    const button = screen.getByRole('button');
    expect(button.className).toContain('hover:bg-gray-100');
  });
});

describe('UserMenu', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuthState = {
      ready: true,
      authenticated: true,
      user: {
        id: 'user-123',
        email: 'test@example.com',
        wallet: null,
        linkedAccounts: [{ type: 'email', email: 'test@example.com' }],
      },
      login: mockLogin,
      logout: mockLogout,
      getAccessToken: vi.fn().mockResolvedValue('token'),
      isLoggingIn: false,
    };
  });

  it('renders nothing when not authenticated', () => {
    mockAuthState.authenticated = false;
    mockAuthState.user = null;
    const { container } = render(<UserMenu />);

    expect(container.firstChild).toBeNull();
  });

  it('shows user email when authenticated', () => {
    render(<UserMenu />);

    expect(screen.getByText('test@example.com')).toBeInTheDocument();
  });

  it('shows initials avatar', () => {
    render(<UserMenu />);

    expect(screen.getByText('T')).toBeInTheDocument();
  });

  it('opens dropdown on click', () => {
    render(<UserMenu />);

    fireEvent.click(screen.getByRole('button'));

    expect(screen.getByText('Settings')).toBeInTheDocument();
    expect(screen.getByText('Account')).toBeInTheDocument();
    expect(screen.getByText('Sign Out')).toBeInTheDocument();
  });

  it('calls logout when sign out clicked', () => {
    render(<UserMenu />);

    fireEvent.click(screen.getByRole('button'));
    fireEvent.click(screen.getByText('Sign Out'));

    expect(mockLogout).toHaveBeenCalled();
  });

  it('shows wallet address when no email', () => {
    mockAuthState.user = {
      id: 'user-123',
      email: undefined,
      wallet: {
        address: '0x1234567890abcdef1234567890abcdef12345678',
        chainId: 1,
      },
      linkedAccounts: [
        {
          type: 'wallet',
          address: '0x1234567890abcdef1234567890abcdef12345678',
        },
      ],
    };
    render(<UserMenu />);

    expect(screen.getByText('0x1234...5678')).toBeInTheDocument();
  });

  it('shows linked account badges', () => {
    mockAuthState.user = {
      id: 'user-123',
      email: 'test@example.com',
      wallet: null,
      linkedAccounts: [
        { type: 'email', email: 'test@example.com' },
        { type: 'google' },
      ],
    };
    render(<UserMenu />);

    fireEvent.click(screen.getByRole('button'));

    expect(screen.getByText('email')).toBeInTheDocument();
    expect(screen.getByText('google')).toBeInTheDocument();
  });
});

describe('AuthGuard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuthState = {
      ready: true,
      authenticated: false,
      user: null,
      login: mockLogin,
      logout: mockLogout,
      getAccessToken: vi.fn().mockResolvedValue(null),
      isLoggingIn: false,
    };
  });

  it('shows loading when not ready', () => {
    mockAuthState.ready = false;
    render(
      <AuthGuard>
        <div>Protected Content</div>
      </AuthGuard>
    );

    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    // Should show loading spinner (Loader2 icon)
  });

  it('shows login prompt when not authenticated', () => {
    render(
      <AuthGuard>
        <div>Protected Content</div>
      </AuthGuard>
    );

    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    expect(screen.getByText('Authentication Required')).toBeInTheDocument();
    expect(screen.getByText('Sign In')).toBeInTheDocument();
  });

  it('shows children when authenticated', () => {
    mockAuthState.authenticated = true;
    mockAuthState.user = { id: 'user-123' };
    render(
      <AuthGuard>
        <div>Protected Content</div>
      </AuthGuard>
    );

    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('shows custom fallback when provided', () => {
    render(
      <AuthGuard fallback={<div>Custom Fallback</div>}>
        <div>Protected Content</div>
      </AuthGuard>
    );

    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    expect(screen.getByText('Custom Fallback')).toBeInTheDocument();
  });

  it('does not show loading when showLoading is false', () => {
    mockAuthState.ready = false;
    render(
      <AuthGuard showLoading={false} fallback={<div>Fallback</div>}>
        <div>Protected Content</div>
      </AuthGuard>
    );

    // When not ready and showLoading is false, shows fallback immediately
    expect(screen.getByText('Fallback')).toBeInTheDocument();
  });
});
