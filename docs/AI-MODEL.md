# Estúdio IA — modelo local

## Componentes adicionados

### Transformers.js
- Repositório: https://github.com/huggingface/transformers.js
- Versão usada: 4.3.2 (fixada no import CDN).
- Licença do projeto: Apache-2.0.
- Executa modelos ONNX em JavaScript no navegador, com WebGPU ou WASM.

### Modelo
- Repositório: https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct
- Modelo pequeno de instruções, disponibilizado em formato ONNX compatível com Transformers.js.
- Configuração: quantização Q4.
- O modelo é baixado apenas quando o usuário ativa a IA. A variante quantizada ocupa aproximadamente 786 MB, sujeito a mudanças no repositório.
- Os arquivos são mantidos no cache do navegador quando suportado.

## Como usar
1. Abra o painel e entre na sua conta.
2. Abra **Estúdio IA**.
3. Clique em **Ativar IA neste dispositivo** e aguarde o download inicial.
4. Selecione um produto cadastrado ou deixe sem seleção.
5. Escolha o formato, adicione instruções e clique em **Gerar conteúdo**.
6. Revise e edite o texto antes de copiar ou publicar.

## Privacidade
A inferência acontece no navegador. O texto do produto e o prompt não são enviados para uma API de IA. O navegador precisa baixar a biblioteca e os pesos do modelo a partir dos serviços de distribuição correspondentes. Não insira informações pessoais, credenciais ou segredos no prompt.

## Limitações
- O modelo tem apenas 0,5 bilhão de parâmetros e pode produzir respostas fracas ou incorretas.
- O primeiro download exige conexão e espaço em cache.
- WebGPU depende do suporte do navegador e do hardware. O fallback WASM/CPU pode ser lento.
- Não gera imagens ou vídeos.
- A qualidade em português precisa ser avaliada no dispositivo real do administrador.

## Alternativa avaliada
[WebLLM](https://github.com/mlc-ai/web-llm) também permite inferência no navegador com WebGPU e tem licença Apache-2.0. Foi documentado, mas não integrado nesta etapa para evitar carregar um segundo motor e ampliar o download antes de testar a opção mais simples.


## Pesquisa de alternativas gratuitas

- [Transformers.js](https://github.com/huggingface/transformers.js): continua sendo a melhor base para o site estático atual, pois executa ONNX no navegador sem servidor.
- [WebLLM](https://github.com/mlc-ai/web-llm): alternativa Apache-2.0 com WebGPU e API compatível com OpenAI. Foi mantida como alternativa, não adicionada junto ao motor atual, para evitar duplicar downloads e aumentar o peso do painel.
- [llama.cpp](https://github.com/ggml-org/llama.cpp): MIT, ótimo para execução local em computador/servidor, mas não é um substituto direto para o GitHub Pages estático.
- Candidato a avaliação: [Qwen3-0.6B-ONNX](https://huggingface.co/onnx-community/Qwen3-0.6B-ONNX), Apache-2.0, com variantes quantizadas. Não foi definido como padrão porque o peso, o suporte WebGPU e a qualidade precisam ser medidos nos aparelhos reais.

**Decisão:** não trocar o modelo atual às cegas. O Qwen2.5-0.5B continua como padrão até uma comparação real provar que o candidato melhora a qualidade sem prejudicar celulares mais modestos.
