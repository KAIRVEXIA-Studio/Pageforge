# Pesquisa de IA gratuita — Kairvexia Studio

Atualizado em 28/12/2026.

## Projetos avaliados

| Projeto | Licença / custo do software | Uso recomendado |
|---|---|---|
| [Transformers.js](https://github.com/huggingface/transformers.js) | Apache-2.0; biblioteca gratuita | Motor atual no navegador, com ONNX, WebGPU e WASM |
| [WebLLM](https://github.com/mlc-ai/web-llm) | Apache-2.0; biblioteca gratuita | Alternativa para inferência WebGPU local no navegador |
| [llama.cpp](https://github.com/ggml-org/llama.cpp) | MIT; software gratuito | Rodar modelos GGUF em PC ou servidor próprio |
| [Ollama](https://github.com/ollama/ollama) | MIT; software gratuito | Servir modelos locais em um computador, com API local |
| [pgvector](https://github.com/pgvector/pgvector) | PostgreSQL License | Busca semântica no PostgreSQL/Supabase, útil quando o catálogo e documentos crescerem |

## Arquitetura recomendada agora

1. Manter o site estático no GitHub Pages.
2. Executar o modelo diretamente no navegador com Transformers.js.
3. Usar WebGPU quando suportado e WASM como alternativa.
4. Carregar o modelo somente quando o usuário pedir.
5. Cada conta autenticada usa apenas os próprios produtos; o catálogo deve continuar filtrado por UID e protegido por RLS.
6. Não colocar chaves secretas de provedores no JavaScript público.

## O que significa “grátis”

Código aberto e licença gratuita não significam que todo o processamento seja gratuito em nuvem. Inferência local não cobra por token, mas consome memória, bateria, armazenamento e capacidade do aparelho. Modelos hospedados por terceiros podem ter cotas gratuitas que mudam ou acabam.

## Limites atuais

- O modelo local de 0,5B é pequeno e não equivale a um serviço de IA grande.
- O primeiro download pode ser pesado e depender da CDN/Hugging Face.
- A aceleração WebGPU varia conforme navegador e hardware.
- Geração de imagem/vídeo local exige modelos muito maiores e hardware mais forte; não deve ser prometida como gratuita em qualquer celular.
- Nenhuma IA deve inventar preço, estoque, frete, avaliações ou características do produto.

## Próxima avaliação

Comparar o modelo atual com Qwen3-0.6B ONNX em português usando os mesmos 10 produtos e tarefas: descrição, títulos, legenda, roteiro e campanha. Medir qualidade, latência, memória, tamanho de download e estabilidade em Android. Só trocar o modelo padrão se a melhora for clara.

## Pesquisa atualizada: Diffusers.js e WebGPU (28/12/2026)

O Hugging Face lançou o Diffusers.js em 15/12/2026. A biblioteca é Apache-2.0 e executa pipelines de imagem, vídeo e áudio localmente no navegador com WebGPU. Está em preview, portanto a versão precisa permanecer fixada e cada modelo mantém sua própria licença.

### Modelos relevantes

| Modelo | Download aproximado | Licença | Decisão |
|---|---:|---|---|
| Bonsai Image 4B MLX 2-bit | 3,9 GB | Apache-2.0 | Mantido como candidato atual; consta na lista oficial de modelos suportados pelo Diffusers.js. |
| FLUX.2 Klein 4B ONNX para navegador | 6,5 GB | Apache-2.0 | Alternativa tecnicamente interessante, mas exige driver ONNX próprio e mais armazenamento; não é a opção mais simples para o app. |
| DreamLite Mobile | 3,6 GB | CC BY-NC 4.0 | Não usar em uma versão que possa ter finalidade comercial sem outra licença. |
| Wan 2.1 1.3B (vídeo) | 6,7 GB | Apache-2.0 | Muito pesado para o alvo móvel atual; manter apenas como pesquisa futura. |

### Descobertas técnicas

- O Diffusers.js oficial lista prism-ml/bonsai-image-ternary-4B-mlx-2bit como modelo suportado e informa que a biblioteca lê formatos publicados como MLX diretamente no navegador. Portanto, a origem MLX não deve ser tratada isoladamente como prova de incompatibilidade com Android.
- DiffusionPipeline.checkAvailability() é uma verificação leve, feita antes do download, e o Bonsai usa cabeçalhos dos pesos para verificar limites de buffer da GPU.
- device_map: cpu reduz o uso inicial da GPU; enable_model_cpu_offload() mantém apenas um componente na GPU por vez. A inferência continua exigindo WebGPU.
- Navegadores não informam a memória gráfica livre. Passar na verificação não garante que um aparelho consiga carregar e executar um modelo de vários GB.
- Chrome para Android oferece WebGPU em Android 12+ com GPUs ARM/Qualcomm compatíveis, mas isso não substitui teste com o modelo e o driver específicos do aparelho.

### Decisão para Kairvexia

Manter o Bonsai como candidato, acrescentar uma verificação sem download no Android e só permitir o download após confirmação explícita do tamanho e dos riscos. A versão móvel continua experimental até passar por teste físico de geração, memória, temperatura, bateria e persistência. Não trocar para um modelo menor apenas pelo tamanho se a licença não for adequada.