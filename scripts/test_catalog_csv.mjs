import assert from "node:assert/strict";

globalThis.document = {
  readyState: "complete",
  getElementById: () => null
};
globalThis.window = {
  kairvexiaAIContext: () => ({
    authenticated: true,
    userId: "csv-test-user",
    products: [{ name: "Existing", plataform: "Shopee" }]
  })
};

const { normalizeHeader, parseCsv, parseCatalogFile } = await import("../catalog-tools.js");

assert.equal(normalizeHeader("Descrição"), "descricao");

const semicolonCsv = [
  "nome;plataforma;categoria;preco;imagem;descricao;link;vendas",
  '"Fone; Pro";Shopee;Eletrônicos;"R$ 89,90";https://example.com/image.jpg;"Descrição, com ""aspas""',
  'e segunda linha";https://example.com/aff;4',
  "Existing;Shopee;;;;;;0",
  "Link ruim;Amazon;;;;;javascript:alert(1);0"
].join("\n");

const parsed = parseCatalogFile(semicolonCsv);
assert.equal(parsed.valid.length, 1);
assert.equal(parsed.valid[0].name, "Fone; Pro");
assert.equal(parsed.valid[0].plataform, "Shopee");
assert.equal(parsed.valid[0].description, 'Descrição, com "aspas"\ne segunda linha');
assert.equal(parsed.valid[0].sales, 4);
assert.equal(parsed.issues.length, 2);

const commaCsv = [
  "name,platform,category,price,image,description,link,sales",
  '"Mouse, gamer",Amazon,Tech,"R$ 99,90",,"Linha 1',
  'Linha 2",https://example.com/mouse,2'
].join("\n");

const commaParsed = parseCatalogFile(commaCsv);
assert.equal(commaParsed.valid.length, 1);
assert.equal(commaParsed.valid[0].name, "Mouse, gamer");
assert.equal(commaParsed.valid[0].plataform, "Amazon");
assert.equal(commaParsed.valid[0].sales, 2);

assert.throws(() => parseCsv('"aspas abertas;valor', ";"), /aspas abertas/);

console.log("PASS: CSV parser handles semicolons, commas, quoted separators, multiline fields, duplicates and invalid URLs.");
