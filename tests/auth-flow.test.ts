import { describe, it, expect } from "bun:test";
import { loginUserApi, registerUserApi, signOutUserApi } from "../src/services/api";

describe("Authentication Flow & Admin Credentials", () => {
  it("should fail login when identifier is empty", async () => {
    const res = await loginUserApi("", "somepassword");
    expect(res.success).toBe(false);
    expect(res.message).toContain("tidak boleh kosong");
  });

  it("should fail login when password is empty", async () => {
    const res = await loginUserApi("caleheinzz", "");
    expect(res.success).toBe(false);
    expect(res.message).toContain("tidak boleh kosong");
  });

  it("should authenticate admin user 'caleheinzz' with password 'Maquia_2504'", async () => {
    const res = await loginUserApi("caleheinzz", "Maquia_2504");
    expect(res.success).toBe(true);
    expect(res.user).toBeDefined();
  }, 15000);

  it("should authenticate admin user 'Maquia_2504' with password 'Maquia_2504'", async () => {
    const res = await loginUserApi("Maquia_2504", "Maquia_2504");
    expect(res.success).toBe(true);
    expect(res.user).toBeDefined();
  }, 15000);

  it("should fail login with wrong password", async () => {
    const res = await loginUserApi("caleheinzz", "WrongPassword123!");
    expect(res.success).toBe(false);
  }, 15000);

  it("should reject register with short username", async () => {
    const res = await registerUserApi("ab", "user@test.com", "pass12345");
    expect(res.success).toBe(false);
    expect(res.message).toContain("minimal 3 karakter");
  });

  it("should reject register with invalid email", async () => {
    const res = await registerUserApi("validuser", "invalidemail", "pass12345");
    expect(res.success).toBe(false);
    expect(res.message).toContain("email");
  });

  it("should reject register with short password", async () => {
    const res = await registerUserApi("validuser", "valid@email.com", "123");
    expect(res.success).toBe(false);
    expect(res.message).toContain("minimal 6 karakter");
  });

  it("should cleanly sign out user without errors", async () => {
    expect(signOutUserApi()).resolves.toBeUndefined();
  });
});
