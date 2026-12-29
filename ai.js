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
let generationToken = 0;

function setStatus(message, isError = false) {
  status.textContent = message;
  status.style.color = isError ? "#ffaaa1" : "#ffc0b8";
  window.dispatchEvent(new CustomEvent("kairvexia:ai-status", { detail: { message, isError } }));
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "desconhecido";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return value.toFixed(unit >= 2 ? 2 : 0) + " " + units[unit];
}

function updateDownloadProgress(event) {
  if (!event || typeof event !== "object") return;
  if (event.status === "progress_total" && Number.isFinite(event.progress)) {
    const percent = Math.max(0, Math.min(100, Math.round(event.progress)));
    setStatus("Baixando e preparando a IA: " + percent + "% concluído. Não feche o aplicativo.");
    return;
  }
  if (event.status === "progress") {
    const file = event.file || event.name || "arquivo do modelo";
    if (Number.isFinite(event.loaded) && Number.isFinite(event.total) && event.total > 0) {
      const percent = Math.max(0, Math.min(100, Math.round((event.loaded / event.total) * 100)));
      setStatus("Baixando " + file + ": " + percent + "%. Mantenha o aplicativo aberto.");
    } else {
      setStatus("Baixando " + file + ". Mantenha o aplicativo aberto.");
    }
  }
}

async function reportStorageAvailability() {
  try {
    if (navigator.storage?.persist) await navigator.storage.persist();
    if (!navigator.storage?.estimate) return;
    const estimate = await navigator.storage.estimate();
    if (Number.isFinite(estimate.quota) && Number.isFinite(estimate.usage)) {
      const available = Math.max(0, estimate.quota - estimate.usage);
      setStatus("Espaço estimado disponível no navegador: " + formatBytes(available) + ". Preparando o download da IA (arquivo principal de aproximadamente 786 MB)...");
    }
  } catch (error) {
    console.warn("Kairvexia: não foi possível consultar o espaço do navegador.", error);
  }
}

function refreshProductOptions() {
  const context = window.kairvexiaAIContext?.();
  const selected = productSelect.value;
  productSelect.replaceChildren(new Option("Nenhum produto selecionado", ""));
  if (!context?.authenticated) return;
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
    setStatus("Preparando a biblioteca e verificando o armazenamento...");
    try {
      await reportStorageAvailability();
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
          generator = await pipelineFactory("text-generation", MODEL_ID, { ...options, device: "webgpu", progress_callback: updateDownloadProgress });
        } catch (gpuError) {
          console.warn("WebGPU indisponível para este modelo; tentando WASM.", gpuError);
          setStatus("Aceleração gráfica indisponível. Tentando execução por CPU/WASM...");
          loadingStage = "inicializar o modelo em CPU/WASM e baixar os arquivos necessários";
          generator = await pipelineFactory("text-generation", MODEL_ID, { ...options, device: "wasm", progress_callback: updateDownloadProgress });
        }
      } else {
        setStatus("Este navegador não oferece WebGPU. Preparando execução por CPU/WASM...");
        loadingStage = "baixar e inicializar o modelo em CPU/WASM";
        generator = await pipelineFactory("text-generation", MODEL_ID, { ...options, device: "wasm", progress_callback: updateDownloadProgress });
      }

      generateButton.disabled = false;
      unloadButton.disabled = false;
      loadButton.textContent = "IA ativada";
      setStatus("IA local pronta. Seus prompts são processados neste dispositivo e os arquivos ficam no cache do navegador.");
      return generator;
    } catch (error) {
      generator = null;
      const detail = error?.message || "erro desconhecido";
      setStatus("Não foi possível concluir: " + loadingStage + ". " + detail + " Seus arquivos incompletos podem não ter sido salvos. Tente novamente com Wi-Fi estável, mantenha o app aberto e confira o armazenamento disponível.", true);
      throw error;
    } finally {
      loadingPromise = null;
      loadButton.disabled = !!generator;
    }
  })();
  return loadingPromise;
}

// API interna compartilhada pela Central de Conteúdo: reutiliza o mesmo modelo local já carregado.
window.kairvexiaTextModelLoaded = () => !!generator;
window.kairvexiaGenerateMarketingText = async function(prompt, maxTokens = 420) {
  if (typeof prompt !== "string" || !prompt.trim()) throw new Error("Escreva as instruções do conteúdo.");
  const model = await loadModel();
  const output = await model([
    { role: "system", content: "Você é o redator de marketing do Kairvexia Studio. Escreva em português brasileiro, seja criativo e persuasivo sem enganar. Nunca invente características, preços, descontos, estoque, frete, avaliações ou promessas." },
    { role: "user", content: prompt.trim() }
  ], {
    max_new_tokens: Math.max(120, Math.min(700, Number(maxTokens) || 420)),
    do_sample: true,
    temperature: 0.68,
    top_p: 0.9,
    repetition_penalty: 1.12
  });
  const generated = output?.[0]?.generated_text;
  let result = "";
  if (typeof generated === "string") result = generated;
  else if (Array.isArray(generated)) {
    const last = [...generated].reverse().find(message => message?.role === "assistant");
    result = last?.content || "";
  }
  result = result.replace(/<\|im_end\|>|<\|endoftext\|>/g, "").replace(/^\s*<think>[\s\S]*?<\/think>\s*/i, "").trim();
  if (!result) throw new Error("O modelo não retornou conteúdo. Tente novamente.");
  return result;
};

function buildPrompt() {
  const context = window.kairvexiaAIContext?.();
  if (!context?.authenticated) throw new Error("Entre na sua conta para usar o Estúdio IA.");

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
    "Regras obrigatórias: responda em português brasileiro natural e correto; não invente preço, desconto, estoque, frete, avaliações, garantia, especificações, resultados ou benefícios não comprovados; não crie links; não afirme que consultou lojas ou dados em tempo real; se faltarem dados, sinalize isso sem preencher lacunas com suposições; evite clichês, exageros, emojis em excesso e frases repetitivas; entregue somente o material solicitado, pronto para revisão e edição.",
    "Qualidade: seja específico, persuasivo sem enganar, use frases claras e varie a estrutura. Não repita o nome do produto em todas as frases. Não inclua observações sobre ser uma IA."
  ].join("\n\n");
}

async function generateContent() {
  const context = window.kairvexiaAIContext?.();
  if (!context?.authenticated || !context.userId) {
    resultStatus.textContent = "Sessão não encontrada. Faça login novamente.";
    return;
  }

  const requestToken = ++generationToken;
  const requestUserId = context.userId;
  generateButton.disabled = true;
  copyButton.disabled = true;
  resultStatus.textContent = "Preparando a geração...";
  try {
    const model = await loadModel();
    if (requestToken !== generationToken || window.kairvexiaAIContext?.()?.userId !== requestUserId) return;
    resultStatus.textContent = "Gerando no próprio dispositivo. Aguarde...";
    const messages = [
      {
        role: "system",
        content: "Você é o assistente de marketing do Kairvexia Studio. Ajude a criar conteúdo honesto para comércio eletrônico. Nunca invente fatos sobre produtos."
      },
      { role: "user", content: buildPrompt() }
    ];
    const task = byId("aiTaskSelect").value;
    const tokenBudget = {
      description: 300,
      title: 180,
      caption: 260,
      "short-video": 380,
      campaign: 420
    };
    const output = await model(messages, {
      max_new_tokens: tokenBudget[task] || 300,
      do_sample: true,
      temperature: 0.62,
      top_p: 0.88,
      repetition_penalty: 1.12
    });
    const generated = output?.[0]?.generated_text;
    let text = "";
    if (typeof generated === "string") {
      text = generated;
    } else if (Array.isArray(generated)) {
      const last = [...generated].reverse().find((message) => message?.role === "assistant");
      text = last?.content || "";
    }
    text = text
      .replace(/<\|im_end\|>|<\|endoftext\|>/g, "")
      .replace(/^\s*<think>[\s\S]*?<\/think>\s*/i, "")
      .trim();
    if (!text) throw new Error("O modelo não retornou texto. Tente novamente com instruções mais simples.");
    if (requestToken !== generationToken || window.kairvexiaAIContext?.()?.userId !== requestUserId) return;
    resultField.value = text;
    copyButton.disabled = false;
    resultStatus.textContent = "Conteúdo gerado. Revise as informações antes de publicar.";
  } catch (error) {
    if (requestToken === generationToken && window.kairvexiaAIContext?.()?.userId === requestUserId) {
      resultStatus.textContent = error?.message || "Falha ao gerar conteúdo.";
    }
  } finally {
    if (requestToken === generationToken) generateButton.disabled = !generator;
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
window.addEventListener("kairvexia:account-changed", () => {
  generationToken++;
  refreshProductOptions();
  resultField.value = "";
  copyButton.disabled = true;
  resultStatus.textContent = "Conta alterada. O resultado anterior foi removido.";
  generateButton.disabled = !generator;
});
