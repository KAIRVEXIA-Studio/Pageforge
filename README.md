# Kairvexia Studio

Painel privado para organizar e gerenciar produtos e links de afiliados.

## Acesso

- Página inicial: https://kairvexia-studio.github.io/Pageforge/
- Painel administrativo: https://kairvexia-studio.github.io/Pageforge/painel.html
- Repositório: https://github.com/KAIRVEXIA-Studio/Pageforge

## Funcionalidades disponíveis

- Autenticação do administrador pelo Supabase Auth.
- Cadastro, listagem, edição e exclusão de produtos no Supabase.
- Catálogo separado por Mercado Livre, Shopee, Amazon e SHEIN.
- Contadores por loja para produtos cadastrados e links preenchidos.
- Personalização visual: cores, fontes, fundo animado, brilho, modo compacto e cores por aba.
- Upload de imagem ou vídeo de fundo de até 10 segundos.
- Sincronização das preferências e mídia personalizada com Supabase.
- Layout adaptável para celular e computador.

## Ainda não implementado

- Integrações oficiais com as APIs das lojas e importação automática de ofertas.
- Atualização automática de preços e disponibilidade.
- Bot e automações de publicação.
- Campanhas e agendamento de divulgação.
- Relatórios reais de cliques, vendas e comissões.
- Geração de imagens, vídeos e textos por IA dentro do painel.
- Múltiplas contas e permissões por usuário.

As áreas futuras são identificadas como não conectadas ou planejadas. Os indicadores de integração não representam conexões ativas.

## Tecnologias

- GitHub Pages para hospedagem estática.
- Supabase Auth para autenticação.
- Supabase Database com Row Level Security para produtos e configurações.
- Supabase Storage privado para mídias personalizadas.

## Estrutura

- `index.html`: página inicial e acesso ao painel.
- `painel.html`: aplicação administrativa.

## Segurança e operação

- O frontend usa somente a chave publishable do Supabase; nunca inserir service role keys ou secret keys no repositório.
- O catálogo usa políticas RLS vinculadas ao ID do usuário autenticado.
- O bucket de aparência permanece privado.
- O painel está configurado para um único administrador autorizado.
- Faça backup antes de mudanças estruturais no banco e mantenha autenticação multifator ativada nas contas quando possível.

## Revisão técnica desta etapa

- Consulta do catálogo solicita somente as colunas utilizadas pela interface e filtra pelo usuário autenticado.
- Inicialização da sessão centralizada em um único listener do Supabase, evitando a consulta duplicada causada pela combinação de listener e getSession.
- Encerramento de sessão com tratamento de falhas e bloqueio temporário do botão durante a operação.
- Arquivos de fundo limitados a 50 MB no navegador; vídeos continuam limitados a 10 segundos.
- Mídia recuperada do Storage também é persistida no IndexedDB local para continuar disponível após recarregar a página.
- Menu móvel usa atualização de texto, sem inserir HTML dinâmico.
- Formulários e cartões mantêm inserção de conteúdo textual por textContent.

## Verificação

O código e a configuração do banco foram revisados pelo conector do GitHub e pelas ferramentas do Supabase. O teste final de login e operações reais de cadastro/edição/exclusão ainda precisa ser feito no navegador com a sessão administrativa, pois essa sessão não é compartilhada com o assistente.
