import "dotenv/config";
import { after, before, describe, it } from "mocha";
import { expect } from "chai";
import mongoose from "mongoose";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

const baseUri = process.env.MONGODB_URI;
const databaseUrl = baseUri ? new URL(baseUri) : null;
if (databaseUrl) {
  databaseUrl.pathname = `/notesmesh_test_${Date.now()}`;
  process.env.MONGODB_URI = databaseUrl.toString();
}

describe("authentication and private notes API", function () {
  this.timeout(20000);
  let server: Server;
  let origin = "";

  before(async function () {
    if (!baseUri) this.skip();
    const { default: app } = await import("../src/app.js");
    await mongoose.connect(process.env.MONGODB_URI!);
    server = app.listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const address = server.address() as AddressInfo;
    origin = `http://127.0.0.1:${address.port}`;
  });

  after(async () => {
    if (server?.listening) {
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
  });

  const request = (path: string, options: RequestInit = {}) => fetch(origin + path, options);
  const json = (body: unknown, token?: string): RequestInit => ({
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });

  it("protects notes routes and keeps notes private to their owner", async () => {
    const unauthenticated = await request("/api/v1/notes");
    expect(unauthenticated.status).to.equal(401);

    const email = `test-${Date.now()}@notesmesh.test`;
    const registered = await request(
      "/api/v1/auth/register",
      json({ name: "Integration User", email, password: "SecurePass123" }),
    );
    expect(registered.status).to.equal(201);
    const registration = (await registered.json()) as { data: { accessToken: string } };
    const token = registration.data.accessToken;
    const cookie = registered.headers.get("set-cookie");
    expect(cookie).to.include("notesmesh_refresh=");

    const created = await request(
      "/api/v1/notes",
      json({ title: "My first note", content: "Private test content", tags: ["work"] }, token),
    );
    expect(created.status).to.equal(201);
    const createdBody = (await created.json()) as { data: { note: { _id: string } } };
    const noteId = createdBody.data.note._id;

    const search = await request("/api/v1/notes?q=first&tag=work&page=1&limit=5", {
      headers: { authorization: `Bearer ${token}` },
    });
    expect(search.status).to.equal(200);
    const searchBody = (await search.json()) as { data: { items: Array<{ _id: string }> } };
    expect(searchBody.data.items).to.have.length(1);

    const unsafe = await request(
      "/api/v1/notes",
      json({ title: "Unsafe", content: "<script>alert(1)</script>" }, token),
    );
    expect(unsafe.status).to.equal(400);

    const other = await request(
      "/api/v1/auth/register",
      json({
        name: "Another User",
        email: `other-${Date.now()}@notesmesh.test`,
        password: "SecurePass123",
      }),
    );
    expect(other.status).to.equal(201);
    const otherBody = (await other.json()) as { data: { accessToken: string } };
    const privateRead = await request(`/api/v1/notes/${noteId}`, {
      headers: { authorization: `Bearer ${otherBody.data.accessToken}` },
    });
    expect(privateRead.status).to.equal(404);

    const removed = await request(`/api/v1/notes/${noteId}`, {
      method: "DELETE",
      headers: { authorization: `Bearer ${token}` },
    });
    expect(removed.status).to.equal(200);
  });
});
