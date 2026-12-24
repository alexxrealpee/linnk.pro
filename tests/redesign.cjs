// node --test tests/redesign.cjs. Exercise the route with an in-memory SQL double.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const ts = require("typescript");
const fs = require("node:fs");
test("Free pair, invalid AI, paywall, manual approval, replay and paid pair", async (t) => {
  let uid = "client",
    wallet = { credits: 2, revision: 0 },
    payment,
    saved,
    design;
  const connection = {
    beginTransaction: async () => {},
    commit: async () => {},
    rollback: async () => {},
    release() {},
    async execute(q, args) {
      if (q.startsWith("SELECT email"))
        return [
          [{ email: "client", theme_id: "minimal", button_style: "rounded" }],
        ];
      if (q.startsWith("INSERT INTO redesign_wallet")) return [];
      if (q.includes("FROM redesign_wallet")) return [[wallet]];
      if (q.startsWith("SELECT state")) return [payment ? [payment] : []];
      if (q.startsWith("SELECT user_id"))
        return [
          payment?.state === "pending" && args[0] === payment.id
            ? [payment]
            : [],
        ];
      if (q.startsWith("INSERT INTO redesign_payment"))
        payment = { id: args[0], user_id: uid, state: "pending" };
      else if (q.startsWith("UPDATE redesign_payment")) payment.state = args[0];
      else if (q.startsWith("UPDATE users")) saved = args;
      else if (q.includes("credits=credits-1")) {
        wallet.credits--;
        wallet.revision++;
        wallet.last_theme = args[0];
      } else if (q.includes("credits=credits+2")) {
        wallet.credits += 2;
        wallet.revision++;
      } else throw Error(q);
      return [];
    },
  };
  const mocks = {
    "@/lib/auth": { getSessionUserId: async () => uid },
    "@/lib/admin": {
      getAuthenticatedAdminUser: async () =>
        uid === "admin" ? { id: uid } : null,
      isSuperAdminEmail: () => false,
    },
    "@/lib/db": { getActiveStorageMode: () => "mysql" },
    "@/lib/db/mysql-store": {
      ensureReady: async () => ({
        query: async () => {},
        getConnection: async () => connection,
      }),
    },
  };
  const route = {};
  let modelRequest;
  const js = ts.transpileModule(
    fs.readFileSync("src/app/api/redesign/route.ts", "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText;
  new Function("exports", "require", "fetch", "process", js)(
    route,
    (k) => mocks[k] || require(k),
    async (_, options) => {
      modelRequest = JSON.parse(JSON.parse(options.body).messages[1].content);
      return Response.json({
        choices: [{ message: { content: JSON.stringify(design) } }],
      });
    },
    { env: { OPENAI_API_KEY: "mock" } },
  );
  async function post(action, data = {}) {
    const body = Buffer.isBuffer(data)
      ? data
      : Buffer.from(JSON.stringify(data));
    return route.POST(
      new Request("https://test.invalid/?action=" + action, {
        method: "POST",
        headers: {
          "x-linnk": "redesign",
          "content-length": String(body.length),
        },
        body,
      }),
    );
  }
  const input = {
    themeId: "minimal",
    buttonStyle: "rounded",
    published: true,
    version: 0,
    bio: "",
    titles: [],
    photoBackground: false,
  };
  uid = null;
  assert.equal((await post("status")).status, 401);
  uid = "client";
  assert.equal((await (await post("status")).json()).credits, 2);
  design = input;
  assert.equal((await post("generate", input)).status, 502);
  assert.equal(wallet.credits, 2);
  design = { themeId: "ocean", buttonStyle: "pill" };
  assert.equal((await post("generate", input)).status, 200);
  assert.equal(saved[3], uid);
  assert.equal((await post("generate", input)).status, 409);
  input.version = 1;
  input.published = false;
  assert.equal(
    (await post("generate", { ...input, instruction: "x".repeat(401) })).status,
    400,
  );
  assert.equal(wallet.credits, 1);
  const before = saved;
  design = { themeId: "minimal", buttonStyle: "sharp" };
  const guided = {
    ...input,
    instruction: "Solo botones rectos",
    previousRequest: "Fondo blanco",
    htmlCard: true,
    customHtml: "private",
  };
  assert.equal((await post("generate", guided)).status, 200);
  assert.equal(modelRequest.instruction, guided.instruction);
  assert.equal(modelRequest.previousRequest, guided.previousRequest);
  assert.equal(modelRequest.customHtml, undefined);
  assert.equal(saved, before);
  assert.equal((await post("generate", input)).status, 402);
  assert.equal((await post("receipt", Buffer.from("invalid"))).status, 400);
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aWQAAAAASUVORK5CYII=",
    "base64",
  );
  assert.equal((await post("receipt", png)).status, 200);
  assert.equal((await post("receipt", png)).status, 409);
  assert.equal(wallet.credits, 0);
  const review = { id: payment.id, approve: true, reference: "TEST001" };
  assert.equal((await post("review", review)).status, 403);
  uid = "admin";
  assert.equal(
    (await post("review", { id: payment.id, approve: false })).status,
    200,
  );
  assert.equal(wallet.credits, 0);
  uid = "client";
  await post("receipt", png);
  review.id = payment.id;
  uid = "admin";
  assert.equal((await post("review", review)).status, 200);
  assert.equal((await post("review", review)).status, 409);
  assert.equal(wallet.credits, 2);
  uid = "client";
  for (const theme of ["forest", "sunset"]) {
    design.themeId = theme;
    input.version = wallet.revision;
    assert.equal((await post("generate", input)).status, 200);
  }
  assert.equal((await post("generate", input)).status, 402);
});
