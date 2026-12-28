# Verificação final antes da etapa de IA

## Verificações automatizadas

- [ ] GitHub Actions executa `python scripts/check_site.py` sem falhas.
- [ ] Não há IDs HTML duplicados.
- [ ] Todos os destinos do menu apontam para seções existentes.
- [ ] Recursos locais referenciados existem.
- [ ] O HTML público não contém padrões de chaves secret/service_role.
- [ ] O painel mantém um único listener de estado de autenticação.

## Testes no navegador com a conta administrativa

- [ ] Entrar com a conta autorizada.
- [ ] Entrar com uma segunda conta e confirmar que ela acessa o próprio painel, sem visualizar ou alterar produtos da primeira conta.
- [ ] Cadastrar um produto de teste.
- [ ] Editar o produto e confirmar os dados após recarregar.
- [ ] Excluir o produto de teste.
- [ ] Conferir os contadores e a separação das quatro plataformas.
- [ ] Na conta administradora, salvar preferências visuais, recarregar e confirmar a sincronização na nuvem.
- [ ] Em outra conta, salvar e restaurar preferências visuais localmente; confirmar que a interface informa que a sincronização entre dispositivos não está disponível para essa conta.
- [ ] Enviar uma imagem de fundo e confirmar a persistência.
- [ ] Enviar um vídeo de até 10 segundos, confirmar reprodução sem áudio e persistência.
- [ ] Confirmar rejeição de mídia acima do limite de 50 MB e vídeo acima de 10 segundos.
- [ ] Remover a mídia e confirmar que ela desapareceu também após recarregar.
- [ ] Testar menu, formulário e painel de personalização em celular e computador.
- [ ] Sair e confirmar que o conteúdo administrativo deixa de ficar acessível.

## Pendências conhecidas que não bloqueiam a preparação técnica da IA

- Proteção do Supabase contra senhas vazadas está desativada no plano/configuração atual.
- Testes de navegador com sessão administrativa dependem de execução pelo proprietário.
- APIs oficiais das lojas, campanhas, automações, relatórios e recursos de IA ainda não estão implementados.
- MFA nas contas GitHub e Supabase deve permanecer ativada quando disponível.

A etapa de IA só deve começar depois que os testes de navegador acima forem concluídos e os resultados forem revisados.
