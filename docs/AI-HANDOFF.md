# Kairvexia Studio — handoff da IA

## Estado atual

- O Estúdio IA foi adicionado ao painel.
- A primeira versão executa inferência local no navegador, sem chave de API e sem cobrança por token.
- Biblioteca: Transformers.js 4.3.2, do repositório oficial `huggingface/transformers.js`.
- Modelo: `onnx-community/Qwen2.5-0.5B-Instruct`, variante quantizada Q4.
- A biblioteca tenta WebGPU quando disponível e usa WASM/CPU como alternativa.
- O modelo só é carregado quando o usuário clica em ativar.
- O primeiro download é de aproximadamente 786 MB; o navegador pode armazenar os arquivos em cache.
- Os prompts e os dados de produto são processados no dispositivo. A biblioteca e o modelo são baixados de CDN/Hugging Face, mas o conteúdo do usuário não é enviado a um provedor remoto.
- A primeira versão gera descrições, títulos, legendas, roteiros curtos e ideias de campanha. Não gera mídia, não salva automaticamente no catálogo e não publica.

## Segurança e privacidade

- O Estúdio IA só usa os produtos disponibilizados por `window.kairvexiaAIContext`; a função retorna os produtos já filtrados para o UID autenticado atual. O isolamento real continua sendo garantido pelas políticas RLS do banco.
- Não há chaves de provedor de IA no frontend, no Supabase ou no GitHub.
- Não enviar tokens, senhas ou dados sensíveis aos prompts.
- O modelo pode gerar informações incorretas. O usuário deve revisar preço, estoque, características e qualquer alegação antes de publicar.
- Não usar resultados gerados para executar ações automaticamente sem confirmação explícita.

## Bibliotecas e referências abertas

- Transformers.js: https://github.com/huggingface/transformers.js (Apache-2.0).
- Qwen2.5-0.5B-Instruct ONNX: https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct.
- WebLLM: https://github.com/mlc-ai/web-llm (alternativa futura, WebGPU; não foi adicionada por exigir avaliação de compatibilidade e memória por dispositivo).

## Limitações da versão gratuita

- Modelo pequeno: qualidade e consistência inferiores a modelos grandes hospedados.
- Download inicial pesado e inferência dependente da memória, GPU, CPU e navegador.
- Alguns dispositivos não suportarão WebGPU; fallback WASM pode ser muito lento.
- Vídeo por IA ainda não está integrado. A geração de imagens existe em módulo separado e permanece experimental.
- Não existe histórico persistente de conversas nem armazenamento de resultados no Supabase.
- A disponibilidade de CDN e do repositório do modelo depende de conexão externa.

## Próximas melhorias possíveis sem custo fixo

1. Testar em desktop e em celulares de diferentes capacidades; medir memória, velocidade e qualidade em português.
2. Adicionar histórico local opcional e botão para apagar.
3. Adicionar botão para preencher formulário de produto com conteúdo gerado, sempre mediante confirmação.
4. Avaliar modelo multilíngue maior apenas se o dispositivo suportar; comparar com um conjunto fixo de tarefas antes de trocar o modelo padrão.
5. Criar adaptador opcional para provedor remoto com limite de gasto e secrets no backend, somente após aprovação do orçamento.
6. Avaliar geração de imagens local ou serviços gratuitos disponíveis no momento, sem prometer cotas permanentes.

## Critérios de validação

- Login como administrador e bloqueio de qualquer outra conta.
- Carregamento do modelo por ação explícita.
- Geração sem produto e com produto selecionado.
- Geração em todos os formatos disponíveis.
- Falha tratada para navegador incompatível, rede indisponível e falta de memória.
- Conferir que não há requisições enviando prompts ou dados do produto a APIs externas.
- Verificar uso em celular e desktop e manter o painel principal funcional.


## Estúdio de Imagens IA — experimental

- Novo módulo independente: `images.js`; não substitui `ai.js` nem o modelo Qwen de texto.
- Biblioteca: `@huggingface/diffusers@0.0.1-preview.2`, importada sob demanda via jsDelivr.
- Modelo: `prism-ml/bonsai-image-ternary-4B-mlx-2bit` (aprox. 3,9 GB; Apache-2.0).
- Exige WebGPU. O módulo executa `DiffusionPipeline.checkAvailability` antes do download e não tenta fallback CPU.
- A geração usa 512×512 e 4 passos para limitar a carga, permite contexto de produto e prompt livre, e oferece download PNG.
- Carregamento somente após clique, progresso exibido na interface e botão para liberar a memória com `dispose()`.
- Não salva no Supabase nem publica. A geração é experimental até testes em dispositivos reais.

### Testes pendentes

- Confirmar import e carregamento do modelo no Chrome/Edge desktop com WebGPU.
- Executar o teste sem download no Poco X7 Pro e, se passar, decidir conscientemente se vale baixar os 3,9 GB. O teste não mede a memória gráfica livre e não prova que a geração terminará.
- Medir memória, tempo de download, tempo por imagem, temperatura e estabilidade.
- Conferir resultado em diferentes proporções e fidelidade de produtos reais antes de habilitar dimensões maiores.
