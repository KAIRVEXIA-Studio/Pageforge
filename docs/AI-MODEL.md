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


## Geração local de imagens — etapa experimental

- Biblioteca: [Diffusers.js](https://github.com/huggingface/diffusers.js), versão npm fixada em `0.0.1-preview.2`, licença Apache-2.0.
- Modelo: [Bonsai Image ternary 4B MLX 2-bit](https://huggingface.co/prism-ml/bonsai-image-ternary-4B-mlx-2bit), listado pelo projeto como aproximadamente 3,9 GB e licença Apache-2.0.
- Execução: WebGPU no próprio navegador. Não há API de geração nem cobrança por imagem.
- Antes de baixar os pesos, o módulo verifica se o navegador/dispositivo atende aos requisitos do modelo. Se WebGPU não estiver disponível ou a verificação falhar, o carregamento é interrompido com uma mensagem.
- O modelo é carregado somente após ação explícita do usuário. O usuário pode descarregá-lo da memória gráfica.
- Gera imagem quadrada de 512 × 512 pixels em quatro etapas, com prompt baseado opcionalmente nos dados do produto selecionado.
- O resultado pode ser baixado como PNG. A geração não altera produtos, não envia imagens para lojas e não publica automaticamente.

### Limites e cuidados

- O primeiro download é grande (aprox. 3,9 GB); o cache do navegador pode reutilizar arquivos posteriormente.
- WebGPU, memória gráfica, limites de buffer e suporte do navegador variam. Um aparelho pode falhar na verificação ou ficar sem memória mesmo com WebGPU presente.
- Não existe geração completa por CPU/WASM. Em Android, o carregamento usa device_map: cpu e enable_model_cpu_offload() para reduzir a memória gráfica; a inferência ainda depende de WebGPU.
- A etapa é experimental e precisa de testes reais em celulares e computadores antes de ser considerada estável.
- Não inserir texto, marcas ou especificações falsas em criativos; revisar o resultado e a fidelidade ao produto antes de publicar.

### Verificação móvel atualizada

- O Android não inicia o download automaticamente: primeiro executa uma verificação WebGPU/modelo sem baixar os pesos.
- Se o teste passar, a interface libera um botão separado e pede confirmação explícita antes do download de aproximadamente 3,9 GB.
- A verificação consulta suporte WebGPU e limites de buffer, mas não mede memória gráfica livre nem garante geração sem falhas.
- Em Android, o carregamento usa device_map: cpu e ativa CPU offload antes da primeira geração para reduzir o uso simultâneo de memória GPU.
- A geração continua experimental até ser concluída em aparelho físico. O usuário pode cancelar antes de baixar os pesos.