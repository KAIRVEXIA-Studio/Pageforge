export function normalizeQrTarget(value) {
  try {
    const url = new URL(String(value ?? "").trim());
    if (!["http:", "https:"].includes(url.protocol)) return null;
    return url.href;
  } catch {
    return null;
  }
}

export function safeQrFilename(value) {
  const clean = String(value ?? "produto")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return (clean || "produto") + "-qr-code.png";
}

const QR_LIBRARY = "https://cdn.jsdelivr.net/npm/qrcode@1.5.4/build/qrcode.min.js";
let qrLibraryPromise;

function loadQrLibrary() {
  if (globalThis.QRCode?.toCanvas) return Promise.resolve(globalThis.QRCode);
  if (qrLibraryPromise) return qrLibraryPromise;
  qrLibraryPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = QR_LIBRARY;
    script.async = true;
    script.onload = () => globalThis.QRCode?.toCanvas
      ? resolve(globalThis.QRCode)
      : reject(new Error("A biblioteca de QR Code carregou sem disponibilizar a função esperada."));
    script.onerror = () => reject(new Error("Não foi possível carregar o gerador de QR Code. Verifique a conexão e tente novamente."));
    document.head.append(script);
  }).catch(error => {
    qrLibraryPromise = null;
    throw error;
  });
  return qrLibraryPromise;
}

if (typeof document !== "undefined") {
  const modal = document.getElementById("qrModal");
  const canvas = document.getElementById("qrCanvas");
  const status = document.getElementById("qrModalStatus");
  const productLabel = document.getElementById("qrModalProduct");
  const download = document.getElementById("qrDownload");
  const copy = document.getElementById("qrCopyLink");
  const close = document.getElementById("qrModalClose");
  let activeUrl = "";
  let activeFilename = "produto-qr-code.png";
  let previousFocus = null;

  function closeModal() {
    modal.hidden = true;
    activeUrl = "";
    download.disabled = true;
    previousFocus?.focus?.();
  }

  async function openModal(button) {
    const target = normalizeQrTarget(button.dataset.qrLink);
    if (!target) {
      status.textContent = "Este produto não tem um link HTTP/HTTPS válido.";
      modal.hidden = false;
      download.disabled = true;
      return;
    }
    previousFocus = button;
    activeUrl = target;
    activeFilename = safeQrFilename(button.dataset.qrName);
    productLabel.textContent = button.dataset.qrName || "Produto";
    status.textContent = "Gerando QR Code...";
    download.disabled = true;
    modal.hidden = false;
    try {
      const QR = await loadQrLibrary();
      if (activeUrl !== target) return;
      await QR.toCanvas(canvas, activeUrl, {
        width: 320,
        margin: 2,
        errorCorrectionLevel: "M",
        color: { dark: "#171322", light: "#ffffff" }
      });
      if (activeUrl !== target) return;
      status.textContent = "QR Code pronto. Você pode baixar a imagem PNG ou copiar o link.";
      download.disabled = false;
    } catch (error) {
      status.textContent = error?.message || "Não foi possível gerar o QR Code.";
    }
    close.focus();
  }

  document.addEventListener("click", event => {
    const trigger = event.target.closest("[data-qr-link]");
    if (trigger) {
      event.preventDefault();
      openModal(trigger);
    }
  });
  close.addEventListener("click", closeModal);
  window.addEventListener("kairvexia:account-changed", closeModal);
  modal.addEventListener("click", event => {
    if (event.target === modal) closeModal();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !modal.hidden) closeModal();
  });
  download.addEventListener("click", () => {
    if (!activeUrl || download.disabled) return;
    const anchor = document.createElement("a");
    anchor.href = canvas.toDataURL("image/png");
    anchor.download = activeFilename;
    anchor.click();
  });
  copy.addEventListener("click", async () => {
    if (!activeUrl) return;
    try {
      await navigator.clipboard.writeText(activeUrl);
      status.textContent = "Link copiado.";
    } catch {
      status.textContent = "Não foi possível copiar automaticamente. O link é: " + activeUrl;
    }
  });
}
