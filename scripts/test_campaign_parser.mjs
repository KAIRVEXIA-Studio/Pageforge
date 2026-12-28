import assert from "node:assert/strict";

globalThis.document = {
  readyState: "complete",
  getElementById: () => null
};

const { parseContentPackage } = await import("../campaigns.js");

const valid = {
  caption: "Confira esta opção para o seu dia.",
  short: "Veja os detalhes.",
  video: "Cena 1: mostre o produto. Cena 2: apresente os detalhes.",
  hashtags: "#oferta #produto"
};

assert.deepEqual(parseContentPackage(JSON.stringify(valid)), valid);
assert.deepEqual(parseContentPackage("```json\n" + JSON.stringify(valid) + "\n```"), valid);
assert.throws(() => parseContentPackage("resposta sem JSON"), /formato inesperado/);
assert.throws(() => parseContentPackage(JSON.stringify({ ...valid, video: "" })), /parte do pacote vazia/);

console.log("PASS: content package parser accepts JSON and fenced JSON, and rejects malformed or incomplete results.");
