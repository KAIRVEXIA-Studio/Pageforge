# Kairvexia Studio

Painel privado para organizar produtos e links de afiliados, com a primeira ferramenta de IA local integrada.

## Acesso

- Página inicial: https://kairvexia-studio.github.io/Pageforge/
- Painel administrativo: https://kairvexia-studio.github.io/Pageforge/painel.html
- Repositório: https://github.com/KAIRVEXIA-Studio/Pageforge

## Desenvolvimento local

Requisitos: **Node.js 24 ou superior** e **npm 11.21.3** (versão usada para gerar o lockfile).

1. Clone o repositório e entre na pasta:
   ```bash
   git clone https://github.com/KAIRVEXIA-Studio/Pageforge.git
   cd Pageforge
   ```
2. Instale exatamente as versões registradas no lockfile:
   ```bash
   npm ci
   ```
3. Execute as verificações:
   ```bash
   npm run verify
   python scripts/check_site.py
   ```
4. Inicie um servidor local para abrir o site:
   ```bash
   python -m http.server 8000
   ```
   Acesse `http://localhost:8000`.

Para preparar os arquivos web do app Android Lite, execute `npm run prepare:native`. O build Android completo é feito pelo GitHub Actions e requer Java 21 e Android SDK 36.

**Importante:** use `npm ci` para instalar dependências em máquinas de desenvolvimento e CI. Não use `npm install` para instalar no fluxo normal, pois ele pode atualizar o lockfile. Se alterar dependências intencionalmente, atualize `package.json` e `package-lock.json` juntos e inclua ambos no mesmo Pull Request.
## Aplicativo instalável (PWA)

- O site pode ser instalado no Android pelo Chrome e aberto em modo de aplicativo.
- O manifesto define nome, ícone, cores e tela inicial do Kairvexia Studio.
- O service worker mantém recursos básicos do app disponíveis e mostra uma página offline quando não há conexão; login, sincronização com Supabase e IA continuam dependendo da internet.
- Para instalar: abra o painel no Chrome Android, toque em **Instalar app** (ou no menu ⋮ → Instalar app / Adicionar à tela inicial).
- A instalação do site é a edição web leve (PWA), não um APK.
- Foi adicionada uma estrutura Capacitor 9.2.1 e uma automação que tenta gerar um APK Android Lite de teste; o APK só será considerado disponível depois que a compilação terminar e o artefato for validado.
- A edição Android Completa, com os modelos integrados em um único fluxo, ainda não está disponível. Consulte [docs/ANDROID-PACKAGING.md](docs/ANDROID-PACKAGING.md).

## Disponível nesta etapa

- Autenticação administrativa pelo Supabase Auth.
- Cadastro, listagem, edição e exclusão de produtos no Supabase.
- Catálogo organizado por Mercado Livre, Shopee, Amazon e SHEIN.
- Contadores de produtos e links preenchidos por plataforma.
- Personalização visual e sincronização de preferências com o Supabase.
- Upload de imagem ou vídeo de fundo (até 10 segundos), com limite de 50 MB.
- Layout adaptável para celular e computador.
- Verificações estáticas automatizadas pelo GitHub Actions.
- Estúdio IA: geração local de descrições, títulos, legendas, roteiros e ideias de campanha.
- Central de Conteúdo: usa o mesmo modelo local para criar legendas, versões curtas, roteiros verticais e hashtags a partir dos produtos do catálogo.
- Planejador de campanhas: salva rascunhos por conta neste navegador, permite definir uma data planejada, copiar textos e exportar os planejamentos em JSON. Não publica nem agenda posts automaticamente; os dados ficam no armazenamento local do navegador.
- Estúdio de Imagens IA experimental: geração local de imagens publicitárias com Diffusers.js e WebGPU; no Android, testa compatibilidade antes de oferecer o download grande.
- Simulador de comissão: calcula comissão por venda, projeção para 7/30/90 dias, faturamento bruto e vendas necessárias para uma meta; salva cenários localmente e exporta CSV. Não consulta resultados reais das plataformas.
- Importação e exportação do catálogo em CSV: backup dos produtos, prévia de até 100 registros, validação de URLs e campos, detecção de duplicados e gravação em lote na conta autenticada.
- Busca por nome, categoria, descrição ou link, filtro por plataforma e ordenação por nome, preço ou vendas no catálogo.
- Ação de copiar link de afiliado diretamente nos cartões de produto.
- Gerador de QR Code por produto: prévia no painel, cópia do link e download da imagem PNG; a biblioteca é carregada sob demanda e o QR é gerado no navegador.

## IA local — gratuita

- Biblioteca: [Transformers.js](https://github.com/huggingface/transformers.js) (licença Apache-2.0).
- Modelo: [Qwen2.5-0.5B-Instruct ONNX](https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct).
- Execução no dispositivo por WebGPU quando compatível, com tentativa de fallback para WASM/CPU.
- O modelo é baixado sob demanda, aproximadamente 786 MB para a variante quantizada, e pode ser reutilizado pelo cache do navegador.
- O texto do produto e as instruções são processados localmente pelo modelo; não há chave de provedor nem chamada paga de IA nesta etapa.
- O modelo é pequeno: resultados podem ser lentos ou imprecisos. Revise sempre antes de publicar.
- O módulo de imagens usa Diffusers.js e o modelo Bonsai Image (aprox. 3,9 GB, Apache-2.0), executado com WebGPU.
- A biblioteca oficial Diffusers.js lista o Bonsai como modelo suportado e executa checkpoints MLX no navegador via WebGPU; isso corrige a hipótese antiga de que o formato MLX, por si só, impediria uso fora da Apple. No Android, agora existe um teste de compatibilidade sem download e uma confirmação explícita antes do download de 3,9 GB. Mesmo assim, memória e estabilidade ainda precisam ser validadas em aparelhos reais.

## O que ainda não está implementado

- Integrações oficiais com APIs das lojas e importação automática de ofertas.
- Atualização automática de preços e disponibilidade.
- Bot e automações de publicação.
- Campanhas agendadas e relatórios reais de cliques, vendas e comissões.
- Geração de vídeos por IA.
- Provedor remoto de IA ou modelo maior (será opcional e sujeito a orçamento).
- Permissões administrativas avançadas e funções compartilhadas entre contas.

## Tecnologias e dados

- GitHub Pages para hospedagem estática.
- Supabase Auth para autenticação.
- Supabase Database com Row Level Security.
- Supabase Storage privado para mídias personalizadas.
- Inferência de texto no navegador com Transformers.js e ONNX Runtime.

Tabelas utilizadas:
- `public."Products"`: catálogo de produtos, com políticas RLS de propriedade por usuário.
- `public.site_settings`: preferências visuais, com leitura e escrita restritas ao administrador.

Bucket:
- `pageforge-appearance`: privado, limite de 50 MB e políticas de leitura/escrita restritas ao administrador.

## Segurança

- O frontend usa somente a chave publishable do Supabase.
- Nenhuma chave de provedor de IA foi adicionada ao site ou ao repositório.
- O Estúdio IA está disponível para qualquer conta autenticada e recebe somente os produtos carregados para o UID daquela sessão; o isolamento real é garantido pelas políticas RLS.
- Nenhum conteúdo é enviado a uma API remota de IA pela implementação atual; a biblioteca e os pesos do modelo são baixados de CDNs/Hugging Face.
- Nunca inserir `service_role` ou chaves `sb_secret_` no repositório ou em código executado no navegador.
- O catálogo usa políticas RLS vinculadas a `auth.uid()`.
- O bucket de aparência é privado.
- A proteção do Supabase contra senhas vazadas está desativada na configuração atual e permanece como aviso conhecido.

## Estrutura

- `index.html`: página inicial e acesso ao painel.
- `painel.html`: aplicação administrativa.
- `ai.js`: interface e inferência local do Estúdio IA de textos.
- `images.js`: geração experimental de imagens com Diffusers.js/WebGPU.
- `scripts/check_site.py`: verificações estáticas de estrutura e segurança.
- `.github/workflows/site-check.yml`: verificações automáticas em push e pull request.
- `docs/AI-HANDOFF.md`: arquitetura e próximos passos da IA.
- `docs/AI-MODEL.md`: bibliotecas, modelo, licença, limites e instruções da IA local.
- `docs/AI-RESEARCH.md`: pesquisa de projetos gratuitos e próximos testes.
- `docs/FINAL-VERIFICATION.md`: checklist dos testes manuais.

## Revisão técnica

- Consultas do catálogo selecionam somente as colunas utilizadas e filtram pelo usuário autenticado.
- Inicialização da sessão centralizada em um único listener Supabase.
- Conteúdo dinâmico inserido com APIs seguras do DOM.
- Políticas RLS, bucket privado, índices e status dos serviços Supabase revisados.
- O modelo de IA só é carregado quando o administrador solicita.
