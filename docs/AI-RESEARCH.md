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
