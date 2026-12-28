# Relatório técnico — Kairvexia Studio
**Data:** 28/12/2026  
**Repositório:** KAIRVEXIA-Studio/Pageforge  
**Escopo:** auditoria do site, IA, PWA, preparação Android e verificações automatizadas.

A automação Android Lite agora é acionada em atualizações da branch principal e também pode ser iniciada manualmente.

## Resultado executivo

O site continua sendo uma aplicação web/PWA funcional. A edição Android Lite agora tem uma estrutura de build com Capacitor 9.2.1 e GitHub Actions, mas ainda depende da conclusão de uma compilação e validação do APK. A edição Android Completa não está pronta: o modelo de imagem atual não tem compatibilidade Android demonstrada e os modelos ainda não foram empacotados em armazenamento nativo.

## Correções aplicadas

1. **Instalação sem promessa enganosa:** o aviso do botão de instalação agora informa que o PWA é a edição web leve e não inclui nem baixa os modelos de IA.
2. **Proteção contra download inútil:** a geração de imagens foi bloqueada no Android enquanto o modelo atual não for validado nesse ambiente. O bloqueio ocorre antes de importar a biblioteca ou baixar os pesos.
3. **Cache do PWA:** o cache foi atualizado para v3 e passou a incluir `ai.js` e `images.js`, além dos arquivos essenciais já existentes.
4. **Comportamento nativo:** `pwa.js` detecta o runtime Capacitor, não registra service worker nem exibe o botão de instalar PWA dentro do APK.
5. **Android Lite:** adicionados `package.json`, `capacitor.config.json`, `scripts/prepare-native.mjs`, `.gitignore` e `.github/workflows/android-lite.yml`. A automação prepara os arquivos web, gera o projeto Android, compila um APK debug e publica o APK como artefato temporário se tudo passar.
6. **Verificações:** o workflow de site agora verifica a sintaxe de `ai.js`, `images.js`, `pwa.js`, `sw.js` e do script de preparação nativa.

## Testes observados

- **GitHub Actions — Site checks:** execuções 69 e 82, concluídas com sucesso; a execução 82 é a mais recente verificada. A verificação estrutural e as verificações de sintaxe JavaScript passaram.
- **Android Lite — primeira tentativa:** falhou antes da instalação das dependências do app, durante a configuração do SDK Android. A causa identificada foi a ação antiga tentando instalar o pacote obsoleto `tools`, removido do repositório oficial do Android SDK.
- **Correção da automação Android:** atualizada para `android-actions/setup-android@v4`, com `platform-tools` e instalação explícita da plataforma Android 36/build-tools 36.0.0. A execução #13 está em andamento; as etapas de SDK, instalação do Capacitor, preparação dos arquivos web e geração/sincronização do projeto nativo passaram. A compilação Gradle ainda não terminou e ainda não há APK para compartilhar.
- **Supabase:** a auditoria de issues reportou um aviso de segurança: proteção contra senhas vazadas desativada. Os checks de segurança, desempenho e saúde foram executados; nenhum outro finding foi retornado nessa consulta.

## Limitações que permanecem

- **APK Lite:** a automação está no repositório, mas não declarar como entregue até obter um artefato real e confirmar a instalação.
- **APK Complete:** não existe ainda. A estimativa anterior de 4,7 GB (texto + imagem) não foi recontada a partir de um manifesto fixo com tamanhos e hashes.
- **Modelo de imagens:** o Bonsai é publicado em formato MLX, mas a documentação oficial atual do Diffusers.js lista esse checkpoint como suportado no navegador/WebGPU e informa suporte direto a formatos MLX. Isso corrige a suposição anterior de que MLX, isoladamente, o tornaria exclusivo da Apple. A execução em Android System WebView ainda não foi validada. O site agora oferece uma checagem sem download com checkAvailability e só libera o download de aproximadamente 3,9 GB após aprovação e confirmação explícita. A checagem verifica WebGPU/limites de buffer, mas não revela memória gráfica livre nem garante estabilidade térmica.
- **Licenciamento:** DreamLite Mobile tem licença CC BY-NC 4.0; o protótipo comunitário SD-Turbo Android também tem restrição não comercial. Nenhum deles foi adotado, pois o produto pode vir a ser comercial.
- **Modelo de texto:** continua carregado sob demanda por Transformers.js a partir de CDN/Hugging Face; não está embutido no APK Lite.
- **Reprodutibilidade do build:** as versões diretas do Capacitor estão fixadas no `package.json`, mas ainda falta gerar e versionar um `package-lock.json` para fixar também as dependências transitivas antes de uma distribuição estável.
- **Testes físicos:** ainda faltam testes em aparelho Android real, incluindo login, sincronização, retomada após interrupção, armazenamento persistente, consumo de memória/temperatura e WebGPU.
- **Supabase:** a proteção contra senhas vazadas precisa ser ativada nas configurações de Auth do projeto; a auditoria identificou o aviso, mas não alterei essa configuração automaticamente.

## Próximos passos obrigatórios para a edição Completa

1. Concluir e validar o APK Lite.
2. Executar o preflight WebGPU no Android e validar o Bonsai em aparelho físico; só trocar de modelo se o teste real falhar e houver alternativa com licença compatível.
3. Fixar revisões, arquivos, bytes e SHA-256 dos dois modelos.
4. Implementar armazenamento persistente e provisionamento automático com uma única tela de progresso.
5. Testar no Poco X7 Pro e em pelo menos um aparelho Android de referência.
6. Gerar e versionar o `package-lock.json`.
7. Só então gerar uma edição Complete, assinar o APK/AAB e publicar os dois downloads.

## Conclusão

As correções de interface, proteção de download, cache e verificações foram aplicadas. A base de compilação Android Lite foi criada. Não foi publicado um APK Complete nem foi validada geração de imagens no Android; afirmar isso agora seria incorreto.

## Incidente adicional — download da IA de texto

Foi relatado que o download inicial da IA começa, mas não termina. A inspeção do `ai.js` identificou dois problemas de experiência e diagnóstico: a interface não recebia progresso do download e não consultava a estimativa de armazenamento disponível do navegador. O peso ONNX principal `model_q4.onnx` é de 786 MB; tokenizer, configurações e runtime acrescentam outros arquivos.

Correção aplicada no commit `22ac1d649fe3d9fdcef24efe41834a470b7cf923`:
- Adicionado acompanhamento do progresso total e por arquivo usando `progress_callback` do Transformers.js 4.3.2.
- Adicionada consulta de quota/uso do armazenamento e solicitação de persistência quando o navegador oferece essa API.
- Melhorada a mensagem de erro para orientar a manter o app aberto, usar Wi-Fi e verificar armazenamento.
- Mantido o cache do navegador ativado para reaproveitar arquivos já baixados.

**Limite do teste:** a alteração passou a existir no código, mas não foi possível reproduzir a falha no aparelho do usuário nem comprovar o download completo em um dispositivo físico. O próximo teste precisa observar o percentual exibido e o erro final, se houver. O callback de progresso foi adicionado à biblioteca 4.3.2; a documentação de Transformers.js v4 descreve progresso total e cache no navegador. Referências: Hugging Face Transformers.js v4 e issue sobre downloads duplicados com callback, corrigida no PR #1664.


## Funcionalidades novas adicionadas nesta rodada

- **Central de Conteúdo:** usa o modelo Qwen local já integrado para gerar legenda principal, versão curta, roteiro vertical e hashtags com base no produto selecionado. O usuário pode editar, copiar e baixar o pacote em TXT.
- **Planejador de campanhas:** permite salvar, editar, excluir e marcar rascunhos como publicados, definir uma data planejada e exportar os dados em JSON. Os rascunhos ficam no localStorage do navegador, separados pelo UID da conta; não são sincronizados com Supabase e não são publicados automaticamente.
- **Simulador de comissão:** calcula comissão por venda, comissão estimada no período, faturamento bruto estimado e vendas necessárias para alcançar uma meta. Oferece períodos de 7, 30 e 90 dias, cenários salvos localmente e exportação CSV. Não consulta cliques, vendas ou taxas reais das plataformas.
- **Diagnóstico de imagem no Android:** botão de verificação WebGPU/modelo sem download, seguido de confirmação explícita antes de baixar o modelo de aproximadamente 3,9 GB. O carregamento usa CPU device mapping e model CPU offload para reduzir pressão na GPU, mas a inferência continua exigindo WebGPU.
- **Verificações:** o workflow de site agora valida a sintaxe de reports.js e campanhas.js; o verificador estático também exige as novas funções essenciais.
- **PWA:** cache do shell atualizado para incluir o módulo de relatórios.

## Limites de validação desta rodada

- Os checks automatizados validam estrutura HTML, recursos locais, regras estáticas e sintaxe JavaScript. Eles não substituem um teste interativo com login.
- A geração de texto pela Central de Conteúdo ainda precisa de teste funcional com o modelo descarregado e carregado em um navegador real.
- A checagem WebGPU no Android ainda precisa ser executada em um aparelho físico; passar nela não prova que a geração vai concluir.
- O simulador de comissão usa somente valores inseridos pelo usuário e dados do catálogo. Não é relatório financeiro nem integração com as plataformas.
- O APK Lite permanece dependente da conclusão da compilação e da validação do artefato.


## Importação e exportação do catálogo

- Exportação gera CSV com nome, plataforma, categoria, preço, imagem, descrição, link de afiliado e vendas.
- Importação aceita CSV com cabeçalhos em português ou inglês, delimitador vírgula ou ponto e vírgula, até 1 MB e até 100 produtos válidos por arquivo.
- O preview mostra quantidade válida, linhas ignoradas e exemplos antes de confirmar.
- Valida nome, tamanho de campos, URLs HTTP/HTTPS e número inteiro de vendas; plataformas desconhecidas são classificadas como "Outra".
- Detecta duplicados por nome e plataforma contra o catálogo da conta e dentro do próprio arquivo.
- A gravação em lote usa uma função estreita no frontend que ignora qualquer user_id do CSV e define user_id a partir da sessão Supabase ativa; RLS continua sendo a barreira de autorização.
- O CSV exportado protege células que poderiam ser interpretadas como fórmulas por planilhas.
- A exportação/importação ainda precisa de teste manual com arquivos reais, incluindo descrições com vírgulas, aspas, quebras de linha e acentos. Os checks automáticos validam estrutura e sintaxe, não a experiência de importação ponta a ponta.


## Navegação do catálogo

- Busca sem acento por nome, categoria, plataforma, descrição e link de afiliado.
- Filtro por plataforma e ordenação por nome, preço ou quantidade de vendas.
- A lista geral exibe o total filtrado; as páginas específicas de cada loja continuam mostrando todos os produtos daquela plataforma.
- Cada cartão com link de afiliado agora oferece cópia com Clipboard API e fallback de seleção/cópia.
- As ações usam os produtos já carregados para a sessão autenticada; não adicionam novas permissões ao banco.


## Revisão de segurança Supabase (leitura, 28/12/2026)

- O projeto está ativo e saudável.
- RLS está habilitado em public.Products, public.site_settings e storage.objects.
- Products: SELECT, UPDATE e DELETE usam auth.uid() = user_id; INSERT exige auth.uid() = user_id em WITH CHECK.
- site_settings: políticas de SELECT, INSERT, UPDATE e DELETE limitam acesso à conta proprietária configurada.
- O bucket pageforge-appearance é privado, tem limite de 50 MB e políticas de leitura/gravação/alteração/exclusão restritas à conta proprietária.
- Não foi necessário alterar schema, políticas ou dados durante esta revisão.
- Único aviso retornado pelo advisor de segurança: auth_leaked_password_protection está desativado. A documentação oficial do Supabase informa que a proteção contra senhas vazadas exige plano Pro ou superior. Se o projeto estiver no Free, o aviso não pode ser removido sem upgrade; se estiver no Pro, a configuração fica em Authentication → Sign In / Providers → Email → Prevent use of leaked passwords. Não foi possível confirmar o plano atual por esta conexão. Como alternativa gratuita, configurar comprimento mínimo e requisitos fortes de senha no provedor Email.
