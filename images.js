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

let pipeline = null;
let DiffusionPipeline = null;
let Generator = null;
let loadingPromise = null;
let generating = false;
let outputUrl = null;

function setStatus(message, isError = false) {
  status.textContent = message;
  status.style.color = isError ? "#ffaaa1" : "#ffc0b8";
}

function refreshProducts() {
  const context = window.kairvexiaAIContext?.();
  if (!context?.authenticated) return;
  const selected = productSelect.value;
  productSelect.replaceChildren(new Option("Nenhum produto selecionado", ""));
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

async function loadImageModel() {
  if (/Android/i.test(navigator.userAgent)) {
    throw new Error("A geração de imagens ainda não foi validada no Android. Para evitar um download de aproximadamente 3,9 GB que pode não funcionar neste aparelho, o modelo está temporariamente bloqueado no Android. Use um computador compatível ou aguarde uma versão móvel validada.");
  }
  if (pipeline) return pipeline;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    loadButton.disabled = true;
    setStatus("Verificando WebGPU e compatibilidade antes de baixar o modelo...");
    try {
      if (!navigator.gpu) {
        throw new Error("Este navegador não disponibiliza WebGPU. Use um navegador Chromium atualizado em um dispositivo compatível.");
      }
      if (!DiffusionPipeline) {
        const library = await import(LIBRARY_URL);
        DiffusionPipeline = library.DiffusionPipeline;
        Generator = library.Generator;
      }

      const availability = await DiffusionPipeline.checkAvailability(MODEL_ID);
      if (!availability.ok) {
        throw new Error(availability.reason || "Este dispositivo não atende aos requisitos do modelo.");
      }

      setStatus("Compatibilidade confirmada. Preparando o modelo Bonsai Image (download inicial aproximado de 3,9 GB). Mantenha esta página aberta e use Wi-Fi.");
      pipeline = await DiffusionPipeline.from_pretrained(MODEL_ID, {
        progress_callback: ({ component, loaded, total }) => {
          if (loaded !== undefined && total) {
            setStatus("Baixando " + (component || "modelo") + ": " + Math.round((100 * loaded) / total) + "%");
          }
        }
      });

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
      loadButton.disabled = !!pipeline;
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
  if (!context?.authenticated) {
    setStatus("Entre na sua conta para gerar imagens.", true);
    return;
  }

  generating = true;
  generateButton.disabled = true;
  downloadButton.disabled = true;
  try {
    const model = await loadImageModel();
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
    const blob = await images[0].toBlob();
    if (outputUrl) URL.revokeObjectURL(outputUrl);
    outputUrl = URL.createObjectURL(blob);
    output.src = outputUrl;
    output.hidden = false;
    downloadButton.disabled = false;
    setStatus("Imagem criada. Confira o resultado antes de usar em um anúncio.");
  } catch (error) {
    setStatus(error?.message || "Falha ao gerar imagem.", true);
  } finally {
    generating = false;
    generateButton.disabled = !pipeline;
  }
}

if (/Android/i.test(navigator.userAgent)) {\n  loadButton.disabled = true;\n  generateButton.disabled = true;\n  setStatus("Geração de imagens temporariamente indisponível no Android: compatibilidade do modelo atual ainda não foi validada. Nenhum arquivo será baixado.");\n}\n\nif (/Android/i.test(navigator.userAgent)) {
  loadButton.disabled = true;
  generateButton.disabled = true;
  setStatus("Geração de imagens temporariamente indisponível no Android: compatibilidade do modelo atual ainda não foi validada. Nenhum arquivo será baixado.");
}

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
window.addEventListener("beforeunload", () => {
  if (outputUrl) URL.revokeObjectURL(outputUrl);
});
