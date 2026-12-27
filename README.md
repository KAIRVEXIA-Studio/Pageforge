# Kairvexia Studio

Painel privado para organizar e gerenciar produtos e links de afiliados.

## Acesso

- Página inicial: https://kairvexia-studio.github.io/Pageforge/
- Painel administrativo: https://kairvexia-studio.github.io/Pageforge/painel.html

## O que já funciona

- Autenticação do administrador pelo Supabase Auth.
- Cadastro, listagem, edição e exclusão de produtos no Supabase.
- Organização do catálogo por Mercado Livre, Shopee, Amazon e SHEIN.
- Personalização visual do painel, incluindo cores, fontes, fundo e preferências sincronizadas.
- Upload de imagem ou vídeo curto de fundo para o Storage privado.
- Layout adaptável para celular e computador.

## O que ainda não está implementado

- Integrações diretas com as APIs das lojas.
- Importação automática de produtos e atualização automática de preços.
- Bot, automações de publicação e campanhas.
- Relatórios reais de cliques, vendas e comissões.
- Ferramentas de geração de anúncios com IA.
- Sistema de múltiplas contas.

As áreas ainda não implementadas são identificadas no painel como planejadas ou em breve. Não são apresentadas como integrações ativas.

## Tecnologias

- GitHub Pages para hospedagem estática.
- Supabase Auth para autenticação do administrador.
- Supabase Database com Row Level Security para produtos e configurações.
- Supabase Storage privado para mídias personalizadas de aparência.

## Estrutura

- `index.html`: página inicial e acesso ao painel.
- `painel.html`: aplicação administrativa.

## Segurança

- Não coloque senhas, service role keys ou secret keys no repositório.
- Mantenha o acesso aos dados protegido por políticas RLS.
- Mantenha o bucket de aparência privado.
- A chave publishable usada no frontend não substitui nem deve ser trocada por uma chave secreta.
