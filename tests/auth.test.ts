import {afterAll,beforeAll,describe,expect,it} from "vitest";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
let auth:typeof import("../src/lib/auth"),directory:string;
beforeAll(async()=>{directory=await mkdtemp(path.join(tmpdir(),"scriptcut-auth-"));process.env.USERS_DIR=directory;process.env.AUTH_SECRET="test-auth-secret-that-is-at-least-32-bytes-long";auth=await import("../src/lib/auth")});
afterAll(async()=>{await rm(directory,{recursive:true,force:true});delete process.env.USERS_DIR;delete process.env.AUTH_SECRET});
describe("account authentication",()=>{
 it("registers users with password hashes and authenticates credentials",async()=>{const user=await auth.registerUser("Creator@Example.com","a-very-long-test-password");expect(user.email).toBe("creator@example.com");expect("passwordHash" in user).toBe(false);await expect(auth.authenticateUser("creator@example.com","a-very-long-test-password")).resolves.toMatchObject({id:user.id});await expect(auth.authenticateUser("creator@example.com","incorrect-password")).resolves.toBeNull()});
 it("rejects duplicate emails and weak passwords",async()=>{await expect(auth.registerUser("creator@example.com","another-long-password")).rejects.toThrow("already exists");await expect(auth.registerUser("other@example.com","short")).rejects.toThrow("12")});
 it("signs and validates expiring sessions",async()=>{const user=await auth.registerUser("second@example.com","a-different-long-password");const token=auth.createSessionToken(user.id);await expect(auth.getUserFromToken(token)).resolves.toMatchObject({id:user.id,email:user.email});await expect(auth.getUserFromToken(token+"x")).resolves.toBeNull();await expect(auth.getUserFromToken(undefined)).resolves.toBeNull()});
});
