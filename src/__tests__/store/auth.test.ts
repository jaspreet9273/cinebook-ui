import { describe, it, expect, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useAuthStore, useUser, useIsAuth, useIsAdmin } from "@/store/auth";
import type { User } from "@/types";

const mockUser: User = {
  userId: "usr-001",
  name: "Jaspreet Singh",
  email: "jaspreet@cinebook.dev",
  role: "user",
  isVerified: false,
  createdAt: new Date().toISOString(),
};

const adminUser: User = { ...mockUser, role: "admin" };

beforeEach(() => {
  act(() => {
    useAuthStore.getState().clearAuth();
  });
  localStorage.clear();
});

describe("useAuthStore — setAuth", () => {
  it("sets user, tokens and isAuth on login", () => {
    act(() => {
      useAuthStore
        .getState()
        .setAuth(mockUser, "access-token", "refresh-token");
    });
    const state = useAuthStore.getState();
    expect(state.user).toEqual(mockUser);
    expect(state.accessToken).toBe("access-token");
    expect(state.refreshToken).toBe("refresh-token");
    expect(state.isAuth).toBe(true);
  });

  it("persists accessToken to localStorage", () => {
    act(() => {
      useAuthStore
        .getState()
        .setAuth(mockUser, "access-token", "refresh-token");
    });
    expect(localStorage.getItem("accessToken")).toBe("access-token");
  });

  it("persists refreshToken to localStorage", () => {
    act(() => {
      useAuthStore
        .getState()
        .setAuth(mockUser, "access-token", "refresh-token");
    });
    expect(localStorage.getItem("refreshToken")).toBe("refresh-token");
  });
});

describe("useAuthStore — clearAuth", () => {
  it("clears state on logout", () => {
    act(() => {
      useAuthStore
        .getState()
        .setAuth(mockUser, "access-token", "refresh-token");
      useAuthStore.getState().clearAuth();
    });
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.isAuth).toBe(false);
    expect(state.accessToken).toBeNull();
  });

  it("removes tokens from localStorage on logout", () => {
    act(() => {
      useAuthStore
        .getState()
        .setAuth(mockUser, "access-token", "refresh-token");
      useAuthStore.getState().clearAuth();
    });
    expect(localStorage.getItem("accessToken")).toBeNull();
    expect(localStorage.getItem("refreshToken")).toBeNull();
  });
});

describe("useAuthStore — updateUser", () => {
  it("merges partial updates into user", () => {
    act(() => {
      useAuthStore.getState().setAuth(mockUser, "token", "refresh");
      useAuthStore.getState().updateUser({ name: "New Name" });
    });
    expect(useAuthStore.getState().user?.name).toBe("New Name");
    expect(useAuthStore.getState().user?.email).toBe(mockUser.email);
  });

  it("does nothing if no user is set", () => {
    act(() => {
      useAuthStore.getState().updateUser({ name: "Ghost" });
    });
    expect(useAuthStore.getState().user).toBeNull();
  });
});

describe("selectors", () => {
  it("useUser returns null when not logged in", () => {
    const { result } = renderHook(() => useUser());
    expect(result.current).toBeNull();
  });

  it("useIsAuth returns false when not logged in", () => {
    const { result } = renderHook(() => useIsAuth());
    expect(result.current).toBe(false);
  });

  it("useIsAuth returns true after login", () => {
    act(() => {
      useAuthStore.getState().setAuth(mockUser, "token", "refresh");
    });
    const { result } = renderHook(() => useIsAuth());
    expect(result.current).toBe(true);
  });

  it("useIsAdmin returns false for regular user", () => {
    act(() => {
      useAuthStore.getState().setAuth(mockUser, "token", "refresh");
    });
    const { result } = renderHook(() => useIsAdmin());
    expect(result.current).toBe(false);
  });

  it("useIsAdmin returns true for admin user", () => {
    act(() => {
      useAuthStore.getState().setAuth(adminUser, "token", "refresh");
    });
    const { result } = renderHook(() => useIsAdmin());
    expect(result.current).toBe(true);
  });
});
