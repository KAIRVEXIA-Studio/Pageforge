import assert from "node:assert/strict";

const elements = {
  contentChannel: { value: "WhatsApp" },
  contentGoal: { value: "urgency", selectedOptions: [{ textContent: "Urgência promocional" }] },
  contentTone: { value: "friendly", selectedOptions: [{ textContent: "Amigável" }] },
  contentExtra: { value: "Cupom válido até hoje, informado pelo vendedor." }
};
globalThis.document = {
  readyState: "complete",
  getElementById: id => elements[id] || null
};

const { parseContentPackage, buildPackagePrompt } = await import("../campaigns.js");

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

const prompt = buildPackagePrompt({
  name: "Fone Bluetooth",
  plataform: "Shopee",
  category: "Eletrônicos",
  price: "R$ 89,90",
  description: "Fone sem fio",
  link: "https://example.com/afiliado"
});
assert.match(prompt, /Mensagem curta e natural/);
assert.match(prompt, /só use prazo, escassez ou urgência se isso estiver explicitamente comprovado/i);
assert.match(prompt, /Fone Bluetooth/);
assert.match(prompt, /Cupom válido até hoje/);

console.log("PASS: content parser validates JSON and prompt builder applies channel-specific and truthful marketing rules.");
