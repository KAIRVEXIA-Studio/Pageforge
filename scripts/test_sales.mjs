import assert from "node:assert/strict";

class MockElement {
  constructor(value = "") {
    this.value = value;
    this.textContent = "";
    this.children = [];
    this.listeners = {};
    this.disabled = false;
    this.dataset = {};
  }
  addEventListener(type, callback) { (this.listeners[type] ||= []).push(callback); }
  async fire(type, event = {}) {
    for (const callback of this.listeners[type] || []) await callback(event);
  }
  replaceChildren(...children) { this.children = [...children]; }
  append(...children) { this.children.push(...children); }
  add(child) { this.children.push(child); }
  reset() {}
  setAttribute() {}
}

const ids = [
  "saleDate", "salesEntryForm", "saleProduct", "saleProductName", "salePlatform",
  "saleOrder", "saleAmount", "saleCommission", "saleStatus", "saleFilterStatus",
  "salesStatus", "salesLedgerList", "salesGrossTotal", "salesCommissionTotal",
  "salesPendingTotal", "salesApprovedTotal", "salesPaidTotal", "salesCount",
  "overviewSalesCommission", "overviewSalesPending", "overviewSalesPaid",
  "exportSalesLedger"
];
const elements = Object.fromEntries(ids.map(id => [id, new MockElement()]));
elements.saleFilterStatus.value = "all";
elements.saleStatus.value = "pending";
elements.saleDate.value = "2026-12-30";
elements.saleAmount.value = "100";
elements.saleCommission.value = "12.50";
elements.saleProductName.value = "Fone de teste";
elements.salePlatform.value = "Shopee";

const storage = new Map();
globalThis.localStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value)
};
globalThis.Option = class Option {
  constructor(text, value) { this.textContent = text; this.value = value; }
};
globalThis.confirm = () => true;
globalThis.document = {
  readyState: "complete",
  getElementById: id => elements[id] || null,
  querySelector: () => null,
  createElement: tag => Object.assign(new MockElement(), { tagName: tag })
};
const listeners = {};
let account = { authenticated: true, userId: "account-a", products: [] };
globalThis.window = {
  kairvexiaAIContext: () => account,
  addEventListener: (type, callback) => (listeners[type] ||= []).push(callback)
};

await import("../sales.js");

await elements.salesEntryForm.fire("submit", { preventDefault() {} });
const accountA = JSON.parse(storage.get("kairvexiaSalesLedger:account-a"));
assert.equal(accountA.length, 1);
assert.equal(accountA[0].productName, "Fone de teste");
assert.equal(accountA[0].amount, 100);
assert.equal(accountA[0].commission, 12.5);
assert.equal(accountA[0].status, "pending");
assert.equal(elements.salesCommissionTotal.textContent, "R$ 12,50");

account = { authenticated: true, userId: "account-b", products: [] };
for (const callback of listeners["kairvexia:account-changed"] || []) callback();
assert.equal(elements.salesCount.textContent, "0");
assert.equal(JSON.parse(storage.get("kairvexiaSalesLedger:account-a")).length, 1);
assert.equal(storage.has("kairvexiaSalesLedger:account-b"), false);

account = { authenticated: false, userId: null, products: [] };
for (const callback of listeners["kairvexia:account-changed"] || []) callback();
assert.equal(elements.salesCount.textContent, "0");

console.log("PASS: sales ledger saves valid entries and isolates records when the authenticated account changes.");
