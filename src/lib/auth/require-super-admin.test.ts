import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ForbiddenSuperAdminError,
  UnauthenticatedError,
  requireSuperAdmin,
} from "./require-super-admin";

describe("requireSuperAdmin", () => {
  const getUser = vi.fn();
  const rpc = vi.fn();
  const client = { auth: { getUser }, rpc };

  beforeEach(() => {
    getUser.mockReset();
    rpc.mockReset();
  });

  it("rejects unauthenticated sessions", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: null });
    await expect(requireSuperAdmin(client as never)).rejects.toBeInstanceOf(
      UnauthenticatedError,
    );
    expect(rpc).not.toHaveBeenCalled();
  });

  it("rejects non-admin authenticated users", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "u1" } }, error: null });
    rpc.mockResolvedValue({ data: false, error: null });
    await expect(requireSuperAdmin(client as never)).rejects.toBeInstanceOf(
      ForbiddenSuperAdminError,
    );
  });

  it("accepts session-bound super-admins only via is_super_admin rpc", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "admin-1" } }, error: null });
    rpc.mockResolvedValue({ data: true, error: null });
    await expect(requireSuperAdmin(client as never)).resolves.toEqual({ userId: "admin-1" });
    expect(rpc).toHaveBeenCalledWith("is_super_admin");
  });

  it("never accepts a caller-supplied role flag", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "u1" } }, error: null });
    rpc.mockResolvedValue({ data: false, error: null });
    // Extra properties on the client must not bypass the RPC.
    await expect(
      requireSuperAdmin({ ...client, role: "super_admin", isSuperAdmin: true } as never),
    ).rejects.toBeInstanceOf(ForbiddenSuperAdminError);
  });
});
