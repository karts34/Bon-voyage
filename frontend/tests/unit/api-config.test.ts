import { afterEach, describe, expect, it, vi } from "vitest";
import { apiRequest, getApiBaseUrl } from "@/lib/api";

const originalBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

afterEach(() => {
  if (originalBaseUrl === undefined) delete process.env.NEXT_PUBLIC_API_BASE_URL;
  else process.env.NEXT_PUBLIC_API_BASE_URL = originalBaseUrl;
  vi.unstubAllEnvs();
});

describe("API base URL", () => {
  it("uses the configured deployment URL and removes a trailing slash", () => {
    process.env.NEXT_PUBLIC_API_BASE_URL = "https://api.example.test/api/v1/";
    expect(getApiBaseUrl()).toBe("https://api.example.test/api/v1");
  });

  it("uses localhost only in development", () => {
    delete process.env.NEXT_PUBLIC_API_BASE_URL;
    vi.stubEnv("NODE_ENV", "development");
    expect(getApiBaseUrl()).toBe("http://localhost:8000/api/v1");
  });

  it("rejects insecure or local production API URLs", () => {
    vi.stubEnv("NODE_ENV", "production");
    for (const url of [
      "http://api.example.test/api/v1",
      "https://localhost:8000/api/v1",
      "https://10.0.2.2:8000/api/v1",
      "https://[::1]:8000/api/v1",
      "https://*.vercel.app/api/v1",
    ]) {
      process.env.NEXT_PUBLIC_API_BASE_URL = url;
      expect(getApiBaseUrl()).toBe("");
    }
  });

  it("fails clearly rather than calling localhost when production is unconfigured", async () => {
    delete process.env.NEXT_PUBLIC_API_BASE_URL;
    vi.stubEnv("NODE_ENV", "production");
    await expect(apiRequest("/health")).rejects.toThrow(
      "Set NEXT_PUBLIC_API_BASE_URL"
    );
    await expect(apiRequest("/health")).rejects.toMatchObject({ status: 0 });
  });
});
