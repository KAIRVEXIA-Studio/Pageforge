const MODEL_ID = "prism-ml/bonsai-image-ternary-4B-mlx-2bit";
const LIBRARY_URL = "https://cdn.jsdelivr.net/npm/@huggingface/diffusers@0.0.1-preview.2";

const byId = (id) => document.getElementById(id);
const loadButton = byId("aiImageLoadButton");
const unloadButton = byId("aiImageUnloadButton");
const generateButton = byId("aiImageGenerateButton");
const status = byId("aiImageStatus");
const promptField = byId("aiImagePrompt");
const productSelect = byId("aiImageProductSelect");
const output = byId("aiImageOutput");
const downloadButton = byId("aiImageDownloadButton");
const compatibilityButton = byId("aiImageCompatibilityButton");

let pipeline = null;
let DiffusionPipeline = null;
let Generator = null;
let loadingPromise = null;
let generating = false;
let generationToken = 0;
let outputUrl = null;
let compatibilityPromise = null;
let mobileCompatibilityChecked = false;
const isAndroid = /Android/i.test(navigator.userAgent);

function setStatus(message, isError = false) {
  status.textContent = message;
  status.style.color = isError ? "#ffaaa1" : "#ffc0b8";
}

function refreshProducts() {
  const context = window.kairvexiaAIContext?.();
  const selected = productSelect.value;
  productSelect.replaceChildren(new Option("Nenhum produto selecionado", ""));
  if (!context?.authenticated) return;
  for (const product of context.products || []) {
    productSelect.add(new Option(
      [product.name, product.plataform, product.price].filter(Boolean).join(" • "),
      String(product.id)
    ));
  }
  if ([...productSelect.options].some((option) => option.value === selected)) {
    productSelect.value = selected;
  }
}

async function checkImageCompatibility() {
  if (compatibilityPromise) return compatibilityPromise;
  compatibilityPromise = (async () => {
    compatibilityButton.disabled = true;
    setStatus("Testando WebGPU e os requisitos do modelo. Nenhum peso será baixado nesta etapa...");
    try {
      if (!navigator.gpu) throw new Error("Este navegador não disponibiliza WebGPU. Atualize o Chrome ou use um dispositivo compatível.");
      const adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
      if (!adapter) throw new Error("O navegador não encontrou um adaptador WebGPU disponível.");
      if (!DiffusionPipeline) {
        const library = await import(LIBRARY_URL);
        DiffusionPipeline = library.DiffusionPipeline;
        Generator = library.Generator;
      }
      const availability = await DiffusionPipeline.checkAvailability(MODEL_ID);
      if (!availability.ok) throw new Error(availability.reason || "O adaptador existe, mas não atende aos requisitos do modelo.");
      const info = adapter.info || {};
      const adapterName = [info.vendor, info.architecture, info.device, info.description].filter(Boolean).join(" • ");
      mobileCompatibilityChecked = true;
      if (isAndroid) {
        loadButton.disabled = false;
        loadButton.textContent = "Baixar modelo (aprox. 3,9 GB)";
      }
      setStatus("WebGPU e requisitos básicos do modelo confirmados." + (adapterName ? " Adaptador: " + adapterName + "." : "") + " Nenhum peso foi baixado. Atenção: o navegador não informa a memória gráfica livre; esta verificação não garante que o modelo de 3,9 GB caiba na memória nem que a geração termine sem aquecimento.");
      return { ok: true, adapterName };
    } catch (error) {
      mobileCompatibilityChecked = false;
      if (isAndroid) loadButton.disabled = true;
      setStatus(error?.message || "Não foi possível verificar a compatibilidade.", true);
      throw error;
    } finally {
      compatibilityPromise = null;
      compatibilityButton.disabled = false;
    }
  })();
  return compatibilityPromise;
}

async function loadImageModel() {
  if (pipeline) return pipeline;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    loadButton.disabled = true;
    setStatus("Verificando WebGPU e compatibilidade antes de baixar o modelo...");
    try {
      if (!mobileCompatibilityChecked) await checkImageCompatibility();
      if (isAndroid) {
        const accepted = confirm("O teste confirmou WebGPU e os requisitos básicos do modelo, mas não consegue medir a memória livre do aparelho. O download inicial é de aproximadamente 3,9 GB e a geração pode falhar, aquecer o celular ou consumir bastante bateria. Deseja continuar?");
        if (!accepted) {
          setStatus("Download cancelado. Nenhum peso do modelo foi baixado.");
          return null;
        }
      }

      setStatus("Compatibilidade básica confirmada. Preparando o Bonsai Image (aprox. 3,9 GB). Use Wi-Fi e mantenha esta página aberta.");
      const loadOptions = {
        progress_callback: (event) => {
          if (!event || typeof event !== "object") return;
          const label = event.component || event.file || event.name || event.status || "modelo";
          if (Number.isFinite(event.loaded) && Number.isFinite(event.total) && event.total > 0) {
            setStatus("Baixando " + label + ": " + Math.round((100 * event.loaded) / event.total) + "%");
          } else if (Number.isFinite(event.progress)) {
            setStatus("Preparando " + label + ": " + Math.round(event.progress) + "%");
          } else if (event.status) {
            setStatus("Preparando " + label + "...");
          }
        }
      };
      if (isAndroid) loadOptions.device_map = "cpu";
      pipeline = await DiffusionPipeline.from_pretrained(MODEL_ID, loadOptions);
      if (isAndroid && typeof pipeline.enable_model_cpu_offload === "function") {
        pipeline.enable_model_cpu_offload();
      }

      generateButton.disabled = false;
      unloadButton.disabled = false;
      loadButton.textContent = "Modelo carregado";
      setStatus("Modelo de imagens pronto. A geração acontece neste dispositivo.");
      return pipeline;
    } catch (error) {
      pipeline = null;
      setStatus(error?.message || "Não foi possível carregar o modelo de imagens.", true);
      throw error;
    } finally {
      loadingPromise = null;
      loadButton.disabled = !!pipeline || (isAndroid && !mobileCompatibilityChecked);
      if (!pipeline && isAndroid) loadButton.textContent = "Baixar modelo (aprox. 3,9 GB)";
    }
  })();
  return loadingPromise;
}

function buildImagePrompt() {
  const context = window.kairvexiaAIContext?.();
  if (!context?.authenticated) throw new Error("Entre na sua conta para usar o Estúdio de Imagens.");

  const product = (context.products || []).find((item) => String(item.id) === productSelect.value);
  const productInfo = product
    ? [
        "Produto: " + (product.name || "Não informado"),
        "Categoria: " + (product.category || "Não informada"),
        "Descrição fornecida: " + (product.description || "Não informada")
      ].join(". ")
    : "Não há produto do catálogo selecionado.";

  const userPrompt = promptField.value.trim();
  if (!userPrompt && !product) {
    throw new Error("Selecione um produto ou descreva a imagem que deseja criar.");
  }

  return [
    "Create a polished, photorealistic e-commerce advertising product photograph.",
    productInfo,
    userPrompt ? "Creative direction: " + userPrompt : "Create an elegant commercial product hero image.",
    "Professional studio lighting, realistic materials, clean composition, premium advertising photography, sharp focus, visually appealing background.",
    "Do not add text, logos, watermarks, fake labels, prices, badges, or extra product features. Preserve the product identity based only on the supplied description."
  ].join("\n\n");
}

async function generateImage() {
  if (generating) return;
  const context = window.kairvexiaAIContext?.();
  if (!context?.authenticated || !context.userId) {
    setStatus("Entre na sua conta para gerar imagens.", true);
    return;
  }

  const requestToken = ++generationToken;
  const requestUserId = context.userId;
  generating = true;
  generateButton.disabled = true;
  downloadButton.disabled = true;
  try {
    const model = await loadImageModel();
    if (!model || requestToken !== generationToken || window.kairvexiaAIContext?.()?.userId !== requestUserId) return;
    const prompt = buildImagePrompt();
    setStatus("Gerando a imagem. Isso pode levar alguns minutos...");
    const { images } = await model({
      prompt,
      height: 512,
      width: 512,
      num_inference_steps: 4,
      generator: new Generator().manual_seed(Math.floor(Math.random() * 2147483647)),
      progress_callback: (stage, step, total) => {
        if (stage === "denoise" && step !== undefined) {
          setStatus("Gerando imagem: etapa " + step + " de " + total + "...");
        }
      }
    });
    if (!images?.[0]) throw new Error("O modelo não retornou uma imagem. Tente novamente.");
    if (requestToken !== generationToken || window.kairvexiaAIContext?.()?.userId !== requestUserId) return;
    const blob = await images[0].toBlob();
    if (requestToken !== generationToken || window.kairvexiaAIContext?.()?.userId !== requestUserId) return;
    if (outputUrl) URL.revokeObjectURL(outputUrl);
    outputUrl = URL.createObjectURL(blob);
    output.src = outputUrl;
    output.hidden = false;
    downloadButton.disabled = false;
    setStatus("Imagem criada. Confira o resultado antes de usar em um anúncio.");
  } catch (error) {
    if (requestToken === generationToken && window.kairvexiaAIContext?.()?.userId === requestUserId) {
      setStatus(error?.message || "Falha ao gerar imagem.", true);
    }
  } finally {
    if (requestToken === generationToken) {
      generating = false;
      generateButton.disabled = !pipeline;
    }
  }
}

if (isAndroid) {
  loadButton.disabled = true;
  generateButton.disabled = true;
  setStatus("No Android, teste primeiro a compatibilidade WebGPU. A verificação não baixa o modelo.");
}

compatibilityButton.addEventListener("click", () => checkImageCompatibility().catch(() => {}));
loadButton.addEventListener("click", () => loadImageModel().catch(() => {}));
generateButton.addEventListener("click", generateImage);
productSelect.addEventListener("focus", refreshProducts);
unloadButton.addEventListener("click", async () => {
  if (generating) return;
  try {
    if (pipeline) await pipeline.dispose();
    pipeline = null;
    generateButton.disabled = true;
    unloadButton.disabled = true;
    loadButton.disabled = false;
    loadButton.textContent = "Verificar e carregar modelo";
    setStatus("Modelo descarregado da memória gráfica. Os arquivos baixados podem permanecer no cache do navegador.");
  } catch (error) {
    setStatus(error?.message || "Não foi possível liberar o modelo.", true);
  }
});
downloadButton.addEventListener("click", () => {
  if (!outputUrl) return;
  const link = document.createElement("a");
  link.href = outputUrl;
  link.download = "kairvexia-imagem-ia.png";
  link.click();
});
window.addEventListener("kairvexia:account-changed", () => {
  generationToken++;
  generating = false;
  refreshProducts();
  promptField.value = "";
  if (outputUrl) URL.revokeObjectURL(outputUrl);
  outputUrl = null;
  output.removeAttribute("src");
  output.hidden = true;
  downloadButton.disabled = true;
  generateButton.disabled = !pipeline;
  setStatus("Conta alterada. A imagem e os dados da conta anterior foram removidos.");
});
window.addEventListener("beforeunload", () => {
  if (outputUrl) URL.revokeObjectURL(outputUrl);
});
