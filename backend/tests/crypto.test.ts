import { describe, it } from "mocha";
import { expect } from "chai";
import { hashPassword, verifyPassword } from "../src/utils/crypto.js";

describe("password utilities", () => {
  it("creates salted hashes and verifies the original password", async () => {
    const first = await hashPassword("NotesMeshPass123");
    const second = await hashPassword("NotesMeshPass123");

    expect(first).not.to.equal(second);
    expect(await verifyPassword("NotesMeshPass123", first)).to.equal(true);
    expect(await verifyPassword("WrongPassword123", first)).to.equal(false);
  });

  it("rejects malformed password hashes", async () => {
    expect(await verifyPassword("NotesMeshPass123", "not-a-hash")).to.equal(false);
    expect(await verifyPassword("NotesMeshPass123", "scrypt:salt:bad")).to.equal(false);
  });
});
