import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useAuthStore } from '../../store/useAuthStore';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { tamperingDetectionService } from '../../services/TamperingDetectionService';

// Mock firebase/auth
vi.mock('firebase/auth', () => ({
  auth: { currentUser: null },
  getAuth: vi.fn().mockReturnValue({ currentUser: null }),
  GoogleAuthProvider: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(),
}));

// Mock tampering detection service methods if needed, or use real implementations
vi.mock('../../services/TamperingDetectionService', () => ({
  tamperingDetectionService: {
    createChecksum: vi.fn().mockImplementation(async (data: string) => `chk_${data}`),
    verifyChecksum: vi.fn().mockImplementation(async (data: string, chk: string) => chk === `chk_${data}`),
    logTamperingAttempt: vi.fn(),
  },
}));

describe('E2E Workflow: User Login & Session Management', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    // Reset Zustand store state
    useAuthStore.setState({
      role: 'none',
      isAuthenticated: false,
      isLoading: false,
      error: null,
      roleChecksum: '',
    });
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('completes manager login workflow with valid credentials', async () => {
    const mockUserCredential = {
      user: {
        uid: 'admin-123',
        email: 'admin@khairat.com',
      },
    };
    (signInWithEmailAndPassword as any).mockResolvedValueOnce(mockUserCredential);

    const store = useAuthStore.getState();
    expect(store.isAuthenticated).toBe(false);
    expect(store.role).toBe('none');

    // Execute login
    const success = await store.login('manager', 'admin@khairat.com', 'Pass123456');

    expect(success).toBe(true);
    expect(signInWithEmailAndPassword).toHaveBeenCalledWith(
      expect.anything(),
      'admin@khairat.com',
      'Pass123456'
    );

    const updatedStore = useAuthStore.getState();
    expect(updatedStore.isAuthenticated).toBe(true);
    expect(updatedStore.role).toBe('manager');
    expect(updatedStore.error).toBeNull();
    expect(updatedStore.roleChecksum).toBe('chk_manager:admin@khairat.com');

    // Check localStorage persistence
    expect(localStorage.getItem('kf_app_role')).toBe('manager');
    expect(localStorage.getItem('kf_app_role_chk')).toBe('chk_manager:admin@khairat.com');
  });

  it('handles invalid credentials with clear error messaging and security logging', async () => {
    (signInWithEmailAndPassword as any).mockRejectedValueOnce(new Error('auth/wrong-password'));

    const store = useAuthStore.getState();
    const success = await store.login('manager', 'wrong@khairat.com', 'invalid');

    expect(success).toBe(false);
    expect(tamperingDetectionService.logTamperingAttempt).toHaveBeenCalledWith(
      'UserCredentials',
      expect.stringContaining('wrong@khairat.com')
    );

    const updatedStore = useAuthStore.getState();
    expect(updatedStore.isAuthenticated).toBe(false);
    expect(updatedStore.role).toBe('none');
    expect(updatedStore.error).toBe('البريد الإلكتروني أو كلمة المرور غير صحيحة');
  });

  it('verifies state integrity and detects client-side tampering', async () => {
    // 1. Set valid state
    useAuthStore.setState({
      role: 'manager',
      isAuthenticated: true,
      roleChecksum: 'chk_manager',
    });

    (tamperingDetectionService.verifyChecksum as any).mockResolvedValueOnce(true);
    let isIntegrityValid = await useAuthStore.getState().verifyStateIntegrity();
    expect(isIntegrityValid).toBe(true);

    // 2. Simulate tampered checksum
    useAuthStore.setState({
      role: 'manager',
      roleChecksum: 'tampered_checksum_key',
    });
    (tamperingDetectionService.verifyChecksum as any).mockResolvedValueOnce(false);

    isIntegrityValid = await useAuthStore.getState().verifyStateIntegrity();
    expect(isIntegrityValid).toBe(false);

    expect(tamperingDetectionService.logTamperingAttempt).toHaveBeenCalledWith(
      'UserCredentials/AuthStore',
      expect.stringContaining('State role tampering detected')
    );

    const resetStore = useAuthStore.getState();
    expect(resetStore.isAuthenticated).toBe(false);
    expect(resetStore.role).toBe('none');
    expect(resetStore.error).toContain('تم اكتشاف محاولة تعديل غير مصرح بها');
  });

  it('completes logout workflow and purges credentials from local storage', async () => {
    (signOut as any).mockResolvedValueOnce(undefined);

    // Set initial logged in state
    useAuthStore.setState({
      role: 'manager',
      isAuthenticated: true,
      roleChecksum: 'chk_manager',
    });
    localStorage.setItem('kf_app_role', 'manager');
    localStorage.setItem('kf_app_role_chk', 'chk_manager');

    // Execute logout
    await useAuthStore.getState().logout();

    expect(signOut).toHaveBeenCalled();

    const updatedStore = useAuthStore.getState();
    expect(updatedStore.isAuthenticated).toBe(false);
    expect(updatedStore.role).toBe('none');
    expect(updatedStore.roleChecksum).toBe('');
    expect(localStorage.getItem('kf_app_role')).toBeNull();
    expect(localStorage.getItem('kf_app_role_chk')).toBeNull();
  });

  it('allows dynamic role changing and updates checksum and storage accordingly', async () => {
    const store = useAuthStore.getState();
    await store.setRole('worker');

    const updatedStore = useAuthStore.getState();
    expect(updatedStore.role).toBe('worker');
    expect(updatedStore.isAuthenticated).toBe(true);
    expect(localStorage.getItem('kf_app_role')).toBe('worker');

    // Change back to none
    await store.setRole('none');
    const resetStore = useAuthStore.getState();
    expect(resetStore.role).toBe('none');
    expect(resetStore.isAuthenticated).toBe(false);
    expect(localStorage.getItem('kf_app_role')).toBeNull();
  });
});
