# Kairvexia Studio — guia de entrada para desenvolvimento

Atualizado em: 29/12/2026  
Repositório: `KAIRVEXIA-Studio/Pageforge`

Este documento é o ponto de partida para qualquer pessoa que vá contribuir com o projeto. Leia também `README.md`, `docs/FOUNDATION-ROADMAP.md`, `docs/DATABASE-SECURITY.md` e `docs/ANDROID-PACKAGING.md`.

## 1. Visão geral

A aplicação atual é um painel web estático com JavaScript no navegador, hospedado no GitHub Pages. O backend de autenticação, catálogo e armazenamento de aparência administrativa usa Supabase. A edição Android Lite é empacotada com Capacitor.

- Site: https://kairvexia-studio.github.io/Pageforge/
- Código: https://github.com/KAIRVEXIA-Studio/Pageforge
- Branch de produção: `main`
- Projeto Supabase: referência `hsqsihwfglgewqpcezye`

Não existe backend próprio/servidor de aplicação neste momento. Não trate o frontend como ambiente confiável para autorizar operações.

## 2. Mapa dos arquivos

| Arquivo | Responsabilidade |
|---|---|
| `index.html` | Página inicial e entrada para o painel |
| `painel.html` | Interface, autenticação Supabase, catálogo, navegação e personalização |
| `ai.js` | IA de texto local, carregada sob demanda |
| `images.js` | Geração experimental de imagens |
| `campaigns.js` | Rascunhos de campanhas e central de conteúdo |
| `sales.js` | Registro manual de vendas e comissões |
| `reports.js` | Simulador de comissões e cenários |
| `catalog-tools.js` | Importação/exportação CSV do catálogo |
| `qr.js` | Geração de QR Code |
| `pwa.js`, `sw.js` | Instalação PWA, cache e modo offline |
| `scripts/check_site.py` | Verificações estáticas de HTML, segurança e contratos entre módulos |
| `scripts/prepare-native.mjs` | Montagem dos arquivos web para Capacitor |
| `.github/workflows/` | Verificações do site, deploy Pages e build Android Lite |

## 3. Modelo de dados atual

### Supabase

- `public."Products"`: catálogo de produtos.
- A coluna de plataforma se chama literalmente `plataform` no banco. A grafia é histórica e usada no frontend; não renomeie sem uma migração compatível.
- `user_id` é o proprietário do produto. RLS está ativado e as políticas de SELECT/INSERT/UPDATE/DELETE vinculam a linha a `auth.uid()`.
- `public.site_settings`: configurações globais exclusivas do usuário administrador.
- Bucket `pageforge-appearance`: privado e restrito ao administrador.

A chave `sb_publishable_...` do frontend é pública por natureza. Nunca adicionar `service_role`, `sb_secret_...`, tokens de marketplace ou credenciais privadas ao HTML, JavaScript, APK ou Git. Operações privilegiadas futuras devem passar por Edge Functions ou backend com validação de autorização.

### Dados locais por conta

Os itens abaixo ainda ficam no armazenamento do navegador, com chaves separadas por UID. Não sincronizam entre dispositivos e podem ser perdidos ao limpar os dados do navegador/app:

- vendas e comissões (`kairvexiaSalesLedger:<uid>`);
- campanhas (`kairvexiaCampaigns:<uid>`);
- cenários de relatórios (`kairvexiaReportScenarios:<uid>`);
- preferências visuais individuais.

O saldo de vendas é manual. Não representa saldo oficial, nem sincronização automática de Mercado Livre, Shopee, Amazon ou SHEIN.

## 4. Contratos importantes

1. A sessão é controlada por um único listener Supabase em `painel.html`.
2. Ao mudar de conta, o painel dispara `kairvexia:account-changed`. Cada módulo deve limpar dados da conta anterior e invalidar operações assíncronas ainda em andamento.
3. Quando o catálogo termina de atualizar, o painel dispara `kairvexia:products-updated`.
4. A função `window.kairvexiaAIContext()` entrega o UID autenticado e apenas os produtos da conta ativa. Não guardar dados privados de uma conta em estado global sem limpeza no evento de troca.
5. Escritas do catálogo devem usar o UID capturado no início da operação e filtros de propriedade; RLS continua sendo a barreira real.
6. Conteúdo vindo de usuário/API deve ser tratado como não confiável. Prefira `textContent`, `createElement` e validação de URL. Não introduza `innerHTML` para dados dinâmicos.
7. Ao adicionar arquivos JavaScript, inclua-os no cache PWA, no verificador estático e em `scripts/prepare-native.mjs` quando forem necessários no Android.

## 5. Como executar e verificar

Para abrir a versão web local, sirva a pasta por HTTP (não abra os arquivos diretamente):

```bash
python -m http.server 8000
```

Acesse `http://localhost:8000`.

Verificações disponíveis:

```bash
python scripts/check_site.py
node --check ai.js
node --check images.js
node --check campaigns.js
node --check reports.js
node --check catalog-tools.js
node --check qr.js
node --check sales.js
node --check pwa.js
node --check sw.js
node scripts/test_campaign_parser.mjs
node scripts/test_catalog_csv.mjs
node scripts/test_qr.mjs
```

O workflow Android instala as dependências e gera um APK debug. O projeto ainda não contém um `package-lock.json`; portanto, a instalação transitiva não está totalmente travada/reprodutível. Não publicar uma versão de produção antes de adicionar e revisar o lockfile e usar `npm ci`.

## 6. Fluxo de contribuição recomendado

- Criar uma branch para cada tarefa; não desenvolver diretamente em `main`.
- Antes de alterar um módulo, ler os contratos acima e os testes que o cobrem.
- Fazer uma mudança pequena e focada.
- Adicionar ou atualizar testes para o comportamento alterado.
- Rodar as verificações locais e conferir os workflows de site, Pages e Android.
- Abrir Pull Request com: objetivo, arquivos alterados, testes executados, riscos e limitações.
- Não fazer migrações no Supabase de produção sem revisar o SQL, RLS, plano de rollback e efeito sobre dados existentes.
- Não trocar chaves ou configurações de Auth/Storage em produção sem aprovação do responsável pelo projeto.

## 7. Limitações e pendências conhecidas

- A proteção do Supabase contra senhas vazadas está desativada e aparece como aviso de segurança. O responsável pelo projeto precisa avaliar e ativar essa opção nas configurações de Auth.
- Vendas, campanhas e cenários de relatórios ainda são locais, não sincronizados.
- APIs oficiais de afiliados/marketplaces e publicação automática não estão conectadas.
- A área de automações não deve ser apresentada como integração ativa.
- A IA de texto baixa o modelo sob demanda. A IA de imagens é experimental, exige WebGPU e seu funcionamento no Android não foi validado em aparelho físico.
- O APK gerado pelo workflow é de debug, não uma distribuição assinada para produção.
- Os testes automatizados atuais são estáticos e unitários limitados. Ainda são necessários testes de navegador com duas contas reais, testes de fluxo completo e validação em Android físico.
- Não há garantia de ausência total de bugs apenas porque o CI passou.

## 8. Prioridade de desenvolvimento

1. Concluir testes funcionais reais e corrigir regressões.
2. Travar dependências com lockfile e melhorar testes automatizados.
3. Migrar vendas/campanhas/relatórios para Supabase com RLS e migração segura dos dados locais.
4. Implementar integrações oficiais, uma plataforma por vez.
5. Construir automações com consentimento, trilha de auditoria e política de retry.
6. Retomar a IA somente depois da estabilidade dos módulos essenciais.
