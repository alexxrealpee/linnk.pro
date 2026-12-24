const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const api = {};
new Function(
  "exports",
  ts.transpile(fs.readFileSync("src/lib/html-redesign.ts", "utf8"), {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  }),
)(api);

for (const html of [
  '<div><a href="https://example.org">Hola</a><img src="/foto.jpg"></div>',
  '<!doctype html><html><head><style>p{color:red}</style></head><body class="card"><p>Texto</p></body></html>',
  ...(process.env.TEST_CARD
    ? [fs.readFileSync(process.env.TEST_CARD, "utf8")]
    : []),
]) {
  test(
    "Dos propuestas conservan la tarjeta de " + html.length + " caracteres",
    () => {
      const first = api.redesignHtml(html, "ocean", "outline");
      const second = api.redesignHtml(first, "forest", "pill");
      assert.notEqual(first, second);
      for (const value of [first, second]) {
        assert.equal(
          value.replace(/<style id="linnk-ai-style">[\s\S]*?<\/style>/, ""),
          html,
        );
        assert.ok(value.length - html.length < 3000);
        if (html.includes("<body"))
          assert.ok(value.indexOf("linnk-ai-style") > value.indexOf("<body"));
      }
    },
  );
}
