'use client';

import useSWR from 'swr';
import { useCallback, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { apiPost, ApiError } from '@/lib/api';
import type {
  MagicLinkRequest,
  MagicLinkVerifyRequest,
  UserResponse,
} from '@repo/contracts';

interface UseUserOptions {
  redirectOnUnauthenticated?: boolean;
}

interface UseUserReturn {
  user: UserResponse | undefined;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: ApiError | undefined;
  mutate: () => void;
}

// Routes where we should NOT redirect on 401
const AUTH_ROUTES = ['/login', '/auth'];

function isAuthRoute(pathname: string): boolean {
  return AUTH_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

export function useUser(options: UseUserOptions = {}): UseUserReturn {
  const { redirectOnUnauthenticated = true } = options;
  const router = useRouter();
  const pathname = usePathname();

  // IMPORTANT: SWR key is '/auth/me' (used later in mutate)
  const { data, error, isLoading, mutate } = useSWR<UserResponse, ApiError>(
    '/auth/me',
  );

  useEffect(() => {
    if (
      redirectOnUnauthenticated &&
      error?.status === 401 &&
      !isAuthRoute(pathname)
    ) {
      const loginUrl = `/login?redirect=${encodeURIComponent(pathname)}`;
      router.replace(loginUrl);
    }
  }, [error, redirectOnUnauthenticated, router, pathname]);

  return {
    user: data,
    isLoading,
    isAuthenticated: !!data && !error,
    error,
    mutate,
  };
}

export function useAuth() {
  const router = useRouter();
  const pathname = usePathname();
  const { mutate } = useSWR<UserResponse, ApiError>('/auth/me');

  const requestMagicLink = useCallback(async (data: MagicLinkRequest) => {
    return apiPost<{ success: boolean }>('/auth/magic-link', data);
  }, []);

  const verifyMagicLink = useCallback(
    async (data: MagicLinkVerifyRequest) => {
      const result = await apiPost<{ user: UserResponse }>(
        '/auth/magic-link/verify',
        data,
      );

      // ✅ refresh user from /auth/me
      await mutate();

      // Optional: if you want to redirect after login
      const params = new URLSearchParams(window.location.search);
      const redirect = params.get('redirect');
      if (redirect) router.replace(redirect);

      return result;
    },
    [mutate, router],
  );

  const logout = useCallback(async () => {
    try {
      await apiPost<{ success: boolean }>('/auth/logout');
    } catch (e: any) {
      // ✅ If session already expired, treat logout as success
      if (e?.status !== 401) throw e;
    } finally {
      // ✅ Immediately clear cached user without revalidating
      await mutate(undefined, { revalidate: false });

      // ✅ Send user to login (keep redirect param so they can come back)
      const loginUrl = `/login?redirect=${encodeURIComponent(pathname)}`;
      router.replace(loginUrl);
      router.refresh();
    }
  }, [mutate, router, pathname]);

  return {
    requestMagicLink,
    verifyMagicLink,
    logout,
  };
}
