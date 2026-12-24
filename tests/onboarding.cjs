const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

test("El alta crea perfiles nuevos y nunca sustituye cuentas existentes", async (t) => {
  const root = path.resolve(__dirname, "../src");
  const temp = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "linnk-"));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  let uid = null,
    google = null;
  const modules = new Map([
    [
      "@/lib/auth",
      {
        getSessionUserId: async () => uid,
        getGooglePendingPayload: async () => google,
        setSessionCookie: async (id) => {
          uid = id;
        },
        clearGooglePendingCookie: async () => {
          google = null;
        },
        hashPassword: () => "test-only",
      },
    ],
    ["@/lib/profile", { getDashboardProfileByUserId: async (id) => ({ id }) }],
  ]);
  function load(name, dir = root) {
    if (modules.has(name)) return modules.get(name);
    if (!name.startsWith("@/") && !name.startsWith(".")) return require(name);
    const file =
      (name.startsWith("@/")
        ? path.join(root, name.slice(2))
        : path.resolve(dir, name)) + ".ts";
    if (modules.has(file)) return modules.get(file);
    const out = {};
    modules.set(file, out);
    const js = ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    }).outputText;
    new Function("exports", "require", "process", js)(
      out,
      (k) => load(k, path.dirname(file)),
      { cwd: () => temp },
    );
    return out;
  }
  const db = new (load("@/lib/db/json-store").JsonLinnkRepository)();
  modules.set("@/lib/db", { db });
  const { POST } = load("@/app/api/onboarding/publish/route");
  const send = (data) =>
    POST(
      new Request("https://example.test/api/onboarding/publish", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    );
  const email = "test@example.org";
  const draft = {
    username: "original",
    displayName: "Original",
    bio: "Bio",
    links: [{ title: "Mi sitio", url: "https://example.org" }],
  };
  google = { email, name: "Original" };
  assert.equal((await send(draft)).status, 200);
  const owner = uid;
  const snapshot = () =>
    fs.readFileSync(path.join(temp, "data/store.json"), "utf8");
  const before = snapshot();
  assert.equal((await db.listLinksByUser(owner)).length, 1);
  for (const username of ["original", "nuevo"]) {
    const res = await send({ username, links: [] });
    assert.equal(res.status, 409);
    assert.equal((await res.json()).existingProfile, true);
  }
  uid = null;
  google = { email };
  assert.equal((await send({ username: "nuevo" })).status, 409);
  google = null;
  assert.equal((await send({ username: "nuevo" })).status, 401);
  const registration = { email, password: "fake-password" };
  assert.equal((await send({ username: "nuevo", registration })).status, 409);
  for (const [username, address] of [
    ["original", "other@example.org"],
    ["otro", email],
  ]) {
    await assert.rejects(
      db.importUserProfile({
        ...draft,
        username,
        email: address,
        mode: "create",
      }),
      { name: "ConflictError" },
    );
  }
  assert.equal(snapshot(), before);
  registration.email = "second@example.org";
  assert.equal(
    (await send({ ...draft, username: "segundo", registration })).status,
    200,
  );
  assert.notEqual(uid, owner);
  assert.equal((await db.listLinksByUser(uid)).length, 1);
});
