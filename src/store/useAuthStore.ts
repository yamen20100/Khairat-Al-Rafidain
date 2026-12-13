import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { signInWithEmailAndPassword, signOut as firebaseSignOut } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { tamperingDetectionService } from '../services/TamperingDetectionService';

export interface KeyMetadata {
  keyId: string;
  createdAt: number;
  version: number;
  algorithm: string;
}

export interface AuthState {
  role: 'manager' | 'worker' | 'none';
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  keyMetadata: KeyMetadata;
  keyHistory: KeyMetadata[];
  roleChecksum?: string;
  // Actions
  login: (inputRole: 'manager' | 'worker', emailInput: string, passwordInput: string) => Promise<boolean>;
  logout: () => Promise<void>;
  setRole: (role: 'manager' | 'worker' | 'none') => void;
  setError: (error: string | null) => void;
  updateKeyMetadata: (active: KeyMetadata, history?: KeyMetadata[]) => void;
  verifyStateIntegrity: () => Promise<boolean>;
}

export const useAuthStore = create<AuthState>()(
  devtools(
    persist(
      (set, get) => ({
        role: (localStorage.getItem('kf_app_role') as 'manager' | 'worker' | 'none') || 'none',
        isAuthenticated: localStorage.getItem('kf_app_role') === 'manager' || localStorage.getItem('kf_app_role') === 'worker',
        isLoading: false,
        error: null,
        keyMetadata: {
          keyId: 'KID-2026-V1',
          createdAt: Date.now(),
          version: 2,
          algorithm: 'AES-256-GCM + HMAC-SHA256',
        },
        keyHistory: [],
        roleChecksum: '',

        login: async (inputRole: 'manager' | 'worker', emailInput: string, passwordInput: string) => {
          set({ isLoading: true, error: null });
          try {
            // Verify securely on Firebase Servers
            await signInWithEmailAndPassword(auth, emailInput, passwordInput);
            
            const roleChecksum = await tamperingDetectionService.createChecksum(`${inputRole}:${emailInput}`);
            set({ role: inputRole, isAuthenticated: true, isLoading: false, roleChecksum });
            localStorage.setItem('kf_app_role', inputRole);
            localStorage.setItem('kf_app_role_chk', roleChecksum);
            return true;
          } catch (err: any) {
            console.error("Firebase Login Error:", err);
            tamperingDetectionService.logTamperingAttempt(
              'UserCredentials',
              `Authentication failure or potential brute-force attempt for email: [${emailInput}]`
            );
            set({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة', isLoading: false });
            return false;
          }
        },
        
        logout: async () => {
          try {
             await firebaseSignOut(auth);
          } catch(e) {
             console.error("Firebase SignOut Error", e);
          }
          set({ role: 'none', isAuthenticated: false, error: null, roleChecksum: '' });
          localStorage.removeItem('kf_app_role');
          localStorage.removeItem('kf_app_role_chk');
        },
        
        setRole: async (role) => {
          const roleChecksum = await tamperingDetectionService.createChecksum(role);
          set({ role, isAuthenticated: role !== 'none', roleChecksum });
          if (role !== 'none') {
            localStorage.setItem('kf_app_role', role);
            localStorage.setItem('kf_app_role_chk', roleChecksum);
          } else {
            localStorage.removeItem('kf_app_role');
            localStorage.removeItem('kf_app_role_chk');
          }
        },

        verifyStateIntegrity: async () => {
          const { role, roleChecksum } = get();
          if (role === 'none') return true;
          if (!roleChecksum) return true;

          const isValid = await tamperingDetectionService.verifyChecksum(role, roleChecksum);
          if (!isValid) {
            tamperingDetectionService.logTamperingAttempt(
              'UserCredentials/AuthStore',
              `State role tampering detected! Stored role checksum mismatch.`
            );
            set({ role: 'none', isAuthenticated: false, error: 'تم اكتشاف محاولة تعديل غير مصرح بها. يرجى تسجيل الدخول مجدداً.' });
            return false;
          }
          return true;
        },

        setError: (error) => set({ error }),
        updateKeyMetadata: (active, history) => set((state) => ({
          keyMetadata: active,
          keyHistory: history || state.keyHistory,
        })),
      }),
      {
        name: 'kf_auth_store',
        partialize: (state) => ({
          role: state.role,
          isAuthenticated: state.isAuthenticated,
          keyMetadata: state.keyMetadata,
          keyHistory: state.keyHistory,
          roleChecksum: state.roleChecksum,
        }),
      }
    )
  )
);
