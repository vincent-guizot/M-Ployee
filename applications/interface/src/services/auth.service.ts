import type { AuthLoginResponse, AuthUserProfile } from "@/types";
import { api, getAuthTokens, setAuthTokens } from "./api";

export class AuthApiService {
  async login(email: string, password: string): Promise<AuthLoginResponse> {
    const result = await api<AuthLoginResponse>("/auth/login", "POST", {
      email,
      password,
    });
    setAuthTokens({
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    });
    return result;
  }

  me(): Promise<AuthUserProfile> {
    return api<AuthUserProfile>("/auth/me", "GET");
  }

  async logout(): Promise<void> {
    const tokens = getAuthTokens();
    try {
      await api<null>("/auth/logout", "POST", {
        refreshToken: tokens?.refreshToken,
      });
    } catch {
      // Always clear local session even if server token already expired
    } finally {
      setAuthTokens(null);
    }
  }
}

export const authApiService = new AuthApiService();
