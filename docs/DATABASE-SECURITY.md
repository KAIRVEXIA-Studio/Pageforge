# Segurança do banco de dados

Revisão executada em 27/12/2026 no projeto Supabase de produção.

## Tabelas públicas

### `public."Products"`

RLS ativado. Políticas para o papel `authenticated`:

| Operação | Regra |
|---|---|
| SELECT | `auth.uid() = user_id` |
| INSERT | `auth.uid() = user_id` |
| UPDATE | A linha existente pertence ao usuário e o novo `user_id` continua sendo o mesmo usuário |
| DELETE | `auth.uid() = user_id` |

Índices confirmados: chave primária em `id` e índice em `user_id`.

### `public.site_settings`

RLS ativado. Leitura, inserção, atualização e exclusão restritas à conta administradora autorizada. A política de leitura pública foi removida em 27/12/2026 e substituída por uma política exclusiva para o administrador autenticado.

## Supabase Storage

Bucket `pageforge-appearance`:
- Privado (`public = false`).
- Limite de 50 MB.
- Tipos permitidos: imagens e vídeos.
- Leitura, inserção, atualização e exclusão restritas ao administrador autorizado e ao bucket específico.
- Política de UPDATE valida tanto a linha existente quanto a nova linha.

## Chaves e credenciais

- O frontend utiliza uma chave publishable, apropriada para cliente público quando protegida por RLS.
- Nenhuma chave `service_role` ou `sb_secret_` deve ser incluída no frontend ou no Git.
- Credenciais de provedores externos devem ficar em secrets de backend/Edge Functions.

## Verificações da plataforma

- Supabase Security, Performance e Health checks: concluídos.
- Aviso restante: proteção contra senhas vazadas desativada.
- Performance advisors: nenhum lint encontrado.
- Edge Functions implantadas: nenhuma.
- Testes de autenticação e operações de usuário real ainda dependem do checklist manual.

## Alteração aplicada nesta revisão

A política `Public can read site settings` foi removida. A política `Only owner can read site settings` foi criada para restringir a leitura ao administrador autenticado. A consulta de confirmação mostrou quatro políticas owner-only para SELECT, INSERT, UPDATE e DELETE.
