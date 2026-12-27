# Kairvexia Studio — handoff para a etapa de IA

Este documento prepara a próxima etapa sem implementar chamadas de IA, contratar serviços ou criar custos agora.

## Estado da base

- Hospedagem estática no GitHub Pages.
- Aplicação principal em `painel.html`.
- Supabase Auth para autenticação.
- Projeto Supabase: `hsqsihwfglgewqpcezye`, região `sa-east-1`.
- Catálogo em `public."Products"`, protegido por RLS.
- Preferências em `public.site_settings`.
- Bucket privado `pageforge-appearance`, com limite de 50 MB e políticas restritas ao UID administrador.
- A interface usa apenas a chave publishable no navegador. Chaves secret/service_role nunca devem ir para o repositório ou frontend.
- Não há Edge Functions implantadas neste momento.

## Escopo planejado para a IA

1. Assistente de texto: títulos, descrições, legendas, chamadas e variações de anúncios a partir de um produto selecionado.
2. Preparação de criativos: instruções e geração de imagens; vídeo somente quando o provedor escolhido oferecer esse recurso e o custo for conhecido.
3. Fluxo ligado ao catálogo: selecionar produto, escolher formato/canal, revisar resultado e só então salvar ou exportar.
4. Histórico de solicitações e arquivos gerados, com estado de processamento e mensagens de erro claras.
5. Limites de uso e estimativa de custo antes de operações pagas.

## Arquitetura obrigatória

- Chamadas a provedores de IA devem passar por Supabase Edge Functions ou outro backend protegido.
- Credenciais de provedores ficam em secrets do ambiente de backend; nunca em HTML, JavaScript público, GitHub Pages ou tabelas legíveis pelo cliente.
- Cada função deve exigir sessão válida, validar o usuário no servidor e limitar tamanho/tipo dos dados recebidos.
- Não confiar em UID, preço, permissões ou metadados enviados pelo navegador sem validação.
- Aplicar limites de requisição, tamanho, custo e concorrência.
- Persistir estados de tarefas e tratar timeout, repetição segura e falhas do provedor.
- Arquivos gerados ficam em bucket privado; usar URLs assinadas com validade curta para visualização.
- RLS deve restringir histórico e arquivos ao proprietário autorizado. A aplicação atual é de administrador único; não habilitar multiusuário sem decisão explícita.
- Nunca registrar senhas, tokens, chaves ou conteúdo privado desnecessário nos logs.

## Modelo de dados a avaliar na implementação

Não criar estas tabelas antes de definir o fluxo e o provedor. São entidades candidatas:

- `ai_jobs`: tipo de tarefa, estado, produto de origem, parâmetros não sensíveis, identificador externo, erro sanitizado, custo estimado/real e timestamps.
- `ai_assets`: tarefa de origem, caminho privado no Storage, MIME type, tamanho, dimensões/duração e metadados de geração.
- `ai_usage`: consumo agregado por período e tipo de operação, sem armazenar segredos.

As políticas, índices, retenção e relacionamentos deverão ser definidos junto com as funções de backend, e não apenas pela interface.

## Decisões ainda necessárias na etapa de IA

- Provedor/modelo para texto e imagem.
- Se vídeo será gerado por IA ou apenas roteirizado inicialmente.
- Orçamento máximo mensal e limite por geração.
- Formatos e dimensões prioritários.
- Quais ações exigem confirmação manual.
- Se a primeira versão será apenas para uso próprio (padrão atual).

## Critérios de conclusão da etapa de IA

- Segredos exclusivamente no backend.
- Funções protegidas por autenticação e autorização.
- Testes de entradas inválidas, usuário não autorizado, limite de uso e falha do provedor.
- Custos e limites visíveis antes da geração.
- Histórico consistente, arquivos privados e opção de excluir resultados.
- Nenhuma publicação automática sem autorização explícita.
