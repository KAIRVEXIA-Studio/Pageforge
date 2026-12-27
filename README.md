# Kairvexia Studio

Painel privado para organizar e gerenciar produtos e links de afiliados.

## Acesso

O painel administrativo é publicado pelo GitHub Pages:

https://kairvexia-studio.github.io/Pageforge/painel.html

## Tecnologias

- GitHub Pages para hospedagem estática.
- Supabase Auth para autenticação do administrador.
- Supabase Database com Row Level Security para os produtos e configurações.
- Supabase Storage privado para mídias personalizadas de aparência.

## Estrutura atual

O arquivo principal da aplicação é `painel.html`. O projeto utiliza o banco Supabase já configurado; não substitua as chaves públicas por chaves secretas no frontend.

## Segurança

- Não coloque senhas, service role keys ou secret keys no repositório.
- O acesso aos dados deve continuar protegido por políticas RLS.
- Mantenha o bucket de aparência privado.
