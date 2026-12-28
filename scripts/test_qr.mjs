import assert from "node:assert/strict";
import { normalizeQrTarget, safeQrFilename } from "../qr.js";

assert.equal(normalizeQrTarget("https://example.com/oferta?a=1"), "https://example.com/oferta?a=1");
assert.equal(normalizeQrTarget(" http://example.com "), "http://example.com/");
assert.equal(normalizeQrTarget("javascript:alert(1)"), null);
assert.equal(normalizeQrTarget("data:text/html,test"), null);
assert.equal(normalizeQrTarget("not a URL"), null);
assert.equal(safeQrFilename("Fone Bluetooth Azul"), "Fone-Bluetooth-Azul-qr-code.png");
assert.equal(safeQrFilename("Câmera/4K?"), "Camera-4K-qr-code.png");
assert.equal(safeQrFilename(""), "produto-qr-code.png");
console.log("PASS: QR target accepts only HTTP(S), and download filenames are normalized safely.");
