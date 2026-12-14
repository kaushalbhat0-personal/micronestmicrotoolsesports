import { describe, expect, it } from "vitest";
import {
  authenticationMethodsFromClaims,
  isPasswordOnlySession,
  isRecoveryAuthentication,
  parseRecoveryGateUserId,
  recoveryCallbackUrl,
  recoveryPasswordSchema,
  RECOVERY_NEXT_PATH,
} from "./recovery";

const USER_ID = "11111111-1111-4111-8111-111111111111";

describe("password recovery contracts (P29.1)", () => {
  it("builds a same-origin callback URL for the reset page", () => {
    expect(recoveryCallbackUrl("https://fragix.example")).toBe(
      "https://fragix.example/auth/callback?next=%2Freset-password",
    );
    expect(recoveryCallbackUrl("javascript:alert(1)")).toBeNull();
    expect(recoveryCallbackUrl("not a url")).toBeNull();
  });

  it("accepts only UUID recovery gate values", () => {
    expect(parseRecoveryGateUserId(USER_ID)).toBe(USER_ID);
    expect(parseRecoveryGateUserId("not-a-user")).toBeNull();
    expect(parseRecoveryGateUserId("")).toBeNull();
  });

  it("reads AMR methods from string and object claim shapes", () => {
    expect(authenticationMethodsFromClaims(["password"])).toEqual(["password"]);
    expect(
      authenticationMethodsFromClaims([{ method: "otp", timestamp: 1 }]),
    ).toEqual(["otp"]);
    expect(authenticationMethodsFromClaims(undefined)).toEqual([]);
  });

  it("treats password-only sessions as non-recovery", () => {
    expect(isPasswordOnlySession(["password"])).toBe(true);
    expect(isPasswordOnlySession(["otp"])).toBe(false);
    expect(isRecoveryAuthentication(["recovery"])).toBe(true);
    expect(isRecoveryAuthentication(["otp"])).toBe(true);
    expect(isRecoveryAuthentication(["password"])).toBe(false);
  });

  it("rejects weak passwords and mismatches before Auth is called", () => {
    expect(
      recoveryPasswordSchema.safeParse({
        password: "short",
        confirmPassword: "short",
      }).success,
    ).toBe(false);
    expect(
      recoveryPasswordSchema.safeParse({
        password: "longenough1",
        confirmPassword: "different1",
      }).success,
    ).toBe(false);
    expect(
      recoveryPasswordSchema.safeParse({
        password: "longenough1",
        confirmPassword: "longenough1",
      }).success,
    ).toBe(true);
  });

  it("keeps the recovery landing on the dedicated reset route", () => {
    expect(RECOVERY_NEXT_PATH).toBe("/reset-password");
  });
});
