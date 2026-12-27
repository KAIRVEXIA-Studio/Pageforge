# Kairvexia Studio

Painel privado para organizar produtos e links de afiliados, com base técnica preparada para a próxima etapa de IA.

## Acesso

- Página inicial: https://kairvexia-studio.github.io/Pageforge/
- Painel administrativo: https://kairvexia-studio.github.io/Pageforge/painel.html
- Repositório: https://github.com/KAIRVEXIA-Studio/Pageforge

## Disponível nesta etapa

- Autenticação administrativa pelo Supabase Auth.
- Cadastro, listagem, edição e exclusão de produtos no Supabase.
- Catálogo organizado por Mercado Livre, Shopee, Amazon e SHEIN.
- Contadores de produtos e links preenchidos por plataforma.
- Personalização visual: cores, fontes, fundo animado, brilho, modo compacto e cores por aba.
- Upload de imagem ou vídeo de fundo (até 10 segundos), com limite de 50 MB.
- Sincronização de preferências e mídia com Supabase.
- Layout adaptável para celular e computador.
- Verificações estáticas automatizadas pelo GitHub Actions.

## O que ainda não está implementado

- Integrações oficiais com APIs das lojas e importação automática de ofertas.
- Atualização automática de preços e disponibilidade.
- Bot e automações de publicação.
- Campanhas e agendamento de divulgação.
- Relatórios reais de cliques, vendas e comissões.
- Recursos de IA no painel.
- Múltiplas contas e permissões por usuário.

Essas áreas não são simuladas como ativas. O catálogo atual permite cadastro manual.

## Tecnologias e dados

- GitHub Pages para hospedagem estática.
- Supabase Auth para autenticação.
- Supabase Database com Row Level Security.
- Supabase Storage privado para mídias personalizadas.
- Projeto Supabase na região `sa-east-1`.

Tabelas utilizadas:
- `public."Products"`: catálogo de produtos, com políticas RLS de propriedade por usuário.
- `public.site_settings`: preferências visuais, com leitura e escrita restritas ao administrador autenticado.

Bucket:
- `pageforge-appearance`: privado, limite de 50 MB e políticas de leitura/escrita restritas ao administrador.

## Segurança

- O frontend usa somente a chave publishable do Supabase.
- Nunca inserir `service_role` ou chaves `sb_secret_` no repositório ou em código executado no navegador.
- O catálogo usa políticas RLS vinculadas a `auth.uid()`.
- O bucket de aparência é privado.
- O painel atual está configurado para um único administrador autorizado.
- A proteção do Supabase contra senhas vazadas está desativada na configuração atual e permanece como aviso conhecido.
- Mantenha MFA ativada nas contas GitHub e Supabase quando disponível.

## Estrutura

- `index.html`: página inicial e acesso ao painel.
- `painel.html`: aplicação administrativa.
- `scripts/check_site.py`: verificações estáticas de estrutura e segurança.
- `.github/workflows/site-check.yml`: execução automática das verificações em push e pull request.
- `docs/FINAL-VERIFICATION.md`: checklist dos testes manuais necessários.
- `docs/AI-HANDOFF.md`: arquitetura e critérios para iniciar a próxima etapa de IA sem expor credenciais.
- `docs/DATABASE-SECURITY.md`: matriz de políticas RLS e revisão do Storage.

## Revisão técnica

- Consulta do catálogo seleciona somente as colunas utilizadas e filtra pelo usuário autenticado.
- Inicialização da sessão centralizada em um único listener Supabase.
- Encerramento de sessão com tratamento de falhas.
- Limite de 50 MB para arquivos de fundo; vídeos limitados a 10 segundos.
- Mídia recuperada do Storage também é persistida no IndexedDB local.
- Conteúdo dinâmico é inserido com APIs seguras do DOM, sem `innerHTML`.
- Políticas RLS, bucket privado, índices e status dos serviços Supabase foram revisados.

## Antes da etapa de IA

O checklist em `docs/FINAL-VERIFICATION.md` ainda precisa ser executado no navegador com a sessão administrativa. O assistente não compartilha a sessão autenticada do proprietário e, portanto, não pode declarar concluídos os testes reais de login, CRUD e upload.

Depois dessa validação, seguir `docs/AI-HANDOFF.md`: chamadas de IA devem ocorrer no backend (por exemplo, Supabase Edge Functions), com credenciais guardadas em secrets e limites de uso/custo.
