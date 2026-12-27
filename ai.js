const MODEL_ID = "onnx-community/Qwen2.5-0.5B-Instruct";
const LIBRARY_URL = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2";

const byId = (id) => document.getElementById(id);
const loadButton = byId("aiLoadButton");
const unloadButton = byId("aiUnloadButton");
const generateButton = byId("aiGenerateButton");
const copyButton = byId("aiCopyButton");
const status = byId("aiEngineStatus");
const resultStatus = byId("aiResultStatus");
const productSelect = byId("aiProductSelect");
const resultField = byId("aiResult");

let generator = null;
let pipelineFactory = null;
let loadingPromise = null;

function setStatus(message, isError = false) {
  status.textContent = message;
  status.style.color = isError ? "#ffaaa1" : "#ffc0b8";
}

function refreshProductOptions() {
  const context = window.kairvexiaAIContext?.();
  if (!context?.authenticated) return;
  const selected = productSelect.value;
  productSelect.replaceChildren(new Option("Nenhum produto selecionado", ""));
  for (const product of context.products || []) {
    const option = new Option(
      [product.name, product.plataform, product.price].filter(Boolean).join(" • "),
      String(product.id)
    );
    productSelect.add(option);
  }
  if ([...productSelect.options].some((option) => option.value === selected)) {
    productSelect.value = selected;
  }
}

async function loadModel() {
  if (generator) return generator;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    let loadingStage = "carregar a biblioteca de IA";
    loadButton.disabled = true;
    setStatus("Preparando a biblioteca e baixando o modelo. Isso pode levar alguns minutos...");
    try {
      if (!pipelineFactory) {
        loadingStage = "baixar a biblioteca Transformers.js pelo CDN";
        const library = await import(LIBRARY_URL);
        pipelineFactory = library.pipeline;
        library.env.useBrowserCache = true;
        library.env.allowRemoteModels = true;
        library.env.allowLocalModels = false;
      }

      loadingStage = "baixar os arquivos do modelo Qwen (download inicial grande)";
      const options = { dtype: "q4" };
      if (navigator.gpu) {
        try {
          setStatus("Inicializando o modelo com aceleração gráfica (WebGPU)...");
          generator = await pipelineFactory("text-generation", MODEL_ID, { ...options, device: "webgpu" });
        } catch (gpuError) {
          console.warn("WebGPU indisponível para este modelo; tentando WASM.", gpuError);
          setStatus("Aceleração gráfica indisponível. Tentando execução por CPU/WASM...");
          loadingStage = "inicializar o modelo em CPU/WASM e baixar os arquivos necessários";
          generator = await pipelineFactory("text-generation", MODEL_ID, { ...options, device: "wasm" });
        }
      } else {
        setStatus("Este navegador não oferece WebGPU. Preparando execução por CPU/WASM...");
        loadingStage = "baixar e inicializar o modelo em CPU/WASM";
        generator = await pipelineFactory("text-generation", MODEL_ID, { ...options, device: "wasm" });
      }

      generateButton.disabled = false;
      unloadButton.disabled = false;
      loadButton.textContent = "IA ativada";
      setStatus("IA local pronta. Seus prompts são processados neste dispositivo.");
      return generator;
    } catch (error) {
      generator = null;
      setStatus("Falha ao " + loadingStage + ": " + (error?.message || "erro desconhecido") + ". Tente novamente em Wi-Fi estável e confira o espaço livre do navegador.", true);
      throw error;
    } finally {
      loadingPromise = null;
      loadButton.disabled = !!generator;
    }
  })();
  return loadingPromise;
}

function buildPrompt() {
  const context = window.kairvexiaAIContext?.();
  if (!context?.authenticated) throw new Error("Entre na conta administrativa para usar o Estúdio IA.");

  const productId = productSelect.value;
  const product = (context.products || []).find((item) => String(item.id) === productId);
  const task = byId("aiTaskSelect").value;
  const extra = byId("aiExtraPrompt").value.trim();

  const taskInstructions = {
    description: "Escreva uma descrição comercial clara, natural e convincente para a página do produto. Não invente características.",
    title: "Crie 5 opções curtas de título para anúncio, sem exageros ou promessas não comprovadas.",
    caption: "Crie uma legenda para Instagram com abertura chamativa, benefícios confirmados, chamada para ação e hashtags moderadas.",
    "short-video": "Crie um roteiro de vídeo vertical de até 20 segundos, dividido em cenas, com falas e texto na tela. Não afirme que o vídeo foi produzido.",
    campaign: "Crie 3 ângulos de campanha diferentes, cada um com público sugerido, mensagem principal e chamada para ação."
  };

  const productDetails = product ? [
    "Nome: " + (product.name || "Não informado"),
    "Plataforma: " + (product.plataform || "Não informada"),
    "Categoria: " + (product.category || "Não informada"),
    "Preço informado: " + (product.price || "Não informado"),
    "Descrição cadastrada: " + (product.description || "Não informada")
  ].join("\n") : "Nenhum produto foi selecionado. Use apenas as informações escritas nas instruções adicionais.";

  return [
    "Tarefa: " + (taskInstructions[task] || taskInstructions.description),
    "Dados disponíveis do produto:\n" + productDetails,
    "Instruções adicionais do usuário: " + (extra || "Nenhuma."),
    "Regras obrigatórias: responda em português brasileiro; não invente preço, desconto, estoque, frete, avaliações, garantia, especificações ou resultados; não crie links; se faltarem dados, sinalize isso; use linguagem natural e objetiva; entregue somente o material solicitado."
  ].join("\n\n");
}

async function generateContent() {
  const context = window.kairvexiaAIContext?.();
  if (!context?.authenticated) {
    resultStatus.textContent = "Sessão administrativa não encontrada. Faça login novamente.";
    return;
  }

  generateButton.disabled = true;
  copyButton.disabled = true;
  resultStatus.textContent = "Preparando a geração...";
  try {
    const model = await loadModel();
    resultStatus.textContent = "Gerando no próprio dispositivo. Aguarde...";
    const messages = [
      {
        role: "system",
        content: "Você é o assistente de marketing do Kairvexia Studio. Ajude a criar conteúdo honesto para comércio eletrônico. Nunca invente fatos sobre produtos."
      },
      { role: "user", content: buildPrompt() }
    ];
    const output = await model(messages, {
      max_new_tokens: 220,
      do_sample: true,
      temperature: 0.7,
      top_p: 0.9,
      repetition_penalty: 1.08
    });
    const generated = output?.[0]?.generated_text;
    let text = "";
    if (typeof generated === "string") {
      text = generated;
    } else if (Array.isArray(generated)) {
      const last = [...generated].reverse().find((message) => message?.role === "assistant");
      text = last?.content || "";
    }
    if (!text.trim()) throw new Error("O modelo não retornou texto. Tente novamente com instruções mais simples.");
    resultField.value = text.trim();
    copyButton.disabled = false;
    resultStatus.textContent = "Conteúdo gerado. Revise as informações antes de publicar.";
  } catch (error) {
    resultStatus.textContent = error?.message || "Falha ao gerar conteúdo.";
  } finally {
    generateButton.disabled = !generator;
  }
}

loadButton.addEventListener("click", () => loadModel().catch(() => {}));
unloadButton.addEventListener("click", () => {
  generator = null;
  generateButton.disabled = true;
  unloadButton.disabled = true;
  loadButton.disabled = false;
  loadButton.textContent = "Carregar novamente";
  setStatus("Modelo descarregado desta sessão. O cache do navegador pode manter os arquivos baixados.");
});
generateButton.addEventListener("click", generateContent);
copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(resultField.value);
    resultStatus.textContent = "Resultado copiado.";
  } catch {
    resultField.focus();
    resultField.select();
    resultStatus.textContent = "Selecione e copie o texto manualmente.";
  }
});
byId("aiProductSelect").addEventListener("focus", refreshProductOptions);
document.querySelector('[data-section="ia"]')?.addEventListener("click", refreshProductOptions);
window.addEventListener("kairvexia:products-updated", refreshProductOptions);
