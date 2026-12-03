# Roadmap — PVZ2 Mod Launcher

Cada fase termina com: testes, verificação de compilação, documentação do que foi feito e
do que ficou pendente.

## Fase 1 — Fundação (concluída)
- Estrutura do projeto (Electron + React + TS + electron-vite).
- Casca da UI: tema escuro/verde, navegação lateral com 9 seções, área principal dinâmica.
- Configurações (persisted em SQLite).
- Banco local (sql.js) + repositórios + log de atividade.
- Contrato IPC tipado (main/preload/renderer).
Entregável: app inicia, navega, lê/grava configurações reais.

## Fase 2 — Gardenless Base (concluída)
- Detectar instalação (Standard/Lite), importar arquivos brutos, validar integridade
  (checksum), organizar `Core/Gardenless/{Raw,Extracted,Config,Logs}`, detectar versão
  incompatível, permitir atualizar/substituir.
- Implementado: serviço de plataforma (fs/crypto, streaming com progresso), detecção de
  versão por nome do executável, importação para `data/gardenless/Raw/`, validação SHA-256
  (integridade + checksum esperado opcional), histórico de versões (tabela `gardenless_versions`),
  página Gardenless real com progresso. Ver `docs/ARCHITECTURE.md`.

## Fase 3 — Mod Manager + Backup (concluída)
- Importar mod (ZIP/pasta) -> data/mods/<slug>/{Raw,Extracted,Assets,Config,mod.json}
- Ler/validar pack.json -> mapear para mod.json do launcher (id=uuid, name, version,
  author, description, depends, minGardenlessVersion, formats).
- Instalar/desinstalar, múltiplas versões, dependências, backup automático antes de alterar.
- Implementado: core/mods (manifest/formats/deps/compat), services/modManager.ts
  (import via adm-zip, install/uninstall com backup, setVersion), services/backup.ts
  (create/restore), tabelas mods(mod_cols)+mod_versions+backups, UI My Mods real.
  Correção: gpNextVersion é versão do GP-Next (não do jogo) -> compat contra
  settings.gpNextVersion; desconhecido = não verificável (sem falso negativo).

## Fase 4 — Integração SEN (concluída)
- Adaptador que descobre comandos reais via `sen --help`; extrair, identificar formatos,
  logs, processamento em lote, detecção de arquivos inválidos.
- Implementado: core/sen/operations.ts (parseHelpSubcommands, renderArgs com
  {{file}}/{{out}}/{{name}}, verifyOperation), services/sen.ts (getSenStatus, probeSen
  via `--help`/`--version`, runRaw, runBatch, identifyFormats, catálogo operations.json),
  IPC sen:status/probe/operations/verify/runRaw/batch/formats, UI Extractor real.
- Honesto: não inventa comandos; executa o binário `sen` real; catálogo editável em
  data/sen/operations.json; verificação de subcomandos contra o --help.

## Fase 5 — Player Build (concluída)
- Fluxo guiado: explorar mods -> preparar/ativar (instala com backup + checa deps) ->
  executar Gardenless; perfis de mods (combinações ativas); gerenciar versões; backups.
- Implementado: DB profiles/profile_mods + profilesRepo, services/playerBuild.ts
  (listProfiles/create/setActive/setModEnabled com checagem de dependências/prepareMod/
  launchGame via spawn detached/getPlayerStatus), IPC profiles:* + player:*, UI Explore
  como hub do jogador (barra de perfil, criar/trocar perfil, executar, busca, cards com
  preparar/desativar). Só mods ativos do perfil são carregados.

## Fase 6 — Developer Build + Compatibility (concluída)
- Catálogo de mods do ambiente, perfis de teste, alternar ativos, conflitos de arquivos,
  debug dashboard, histórico de testes, arquivos modificados, recarga (in-game).
- Implementado: core/mods/conflicts.ts (computeFileConflicts), DB test_runs + testRunsRepo,
  services/devBuild.ts (computeReport/runCompatibilityTest/getDevDashboard/getModFiles/
  requestReload), IPC dev:dashboard/files/runTest/testRuns/reload, UI Developer real.
- Compatibility: deps ausentes, gpNextVersion (settings), requiredFeatures e matriz de
  conflitos (mesmo path em >1 mod). Recarga apenas registrada (F9 no GP-Next).

## Fase 7 — Plant Editor (concluída)
- Creator, Visual, Animation (timeline), Ability, Upgrade; exportação para `jsons/`.
- Implementado: core/plants/draft.ts (tipos + createDefaultDraft/normalizeCodename/
  validateDraft), core/plants/export.ts (buildModFiles -> pack.json + jsons/features,
  objects, extensions + plant-editor.json), services/plantEditor.ts (exportPlant valida,
  grava em data/mods/<slug>-export/ e importa no Mod Manager), IPC plant:export/validate,
  UI Plant Editor com abas Creator/Ability/Upgrade/Visual/Animation/Export.
- Honesto: habilidade real exige scripts JS no GP-Next; exporta dados declarativos reais.

## Fase 8 — Community Hub + Backend (concluída)
- Catálogo local-first, página de mod, versões, autores, avaliações/comentários, destaques;
  camada de dados pronta para conectar backend online.
- Implementado: core/community/catalog.ts (toCommunityMod/parseCatalogJson/averageRating/
  mergeCatalog/normalizeRating), core/community/source.ts (CommunitySourceAdapter), DB
  community_mods + community_reviews, communityRepo, services/community.ts (list/get/
  reviews/addReview/featured/status/importCatalog/seedFromLocal/getAdapter), IPC
  community:*, UI Community real (status, busca/filtro, importar catálogo, popular com
  mods locais, destaques, grid, detalhe com reviews e destaque).
- Honesto: sem backend online; adaptadores online são ponto de extensão (retornam null).

## Fase 9 — Zombie Editor + Empacotamento (concluída)
- Editor de zumbis (mesmo fluxo do Plant Editor) + geração de instaladores.
- Implementado: core/zombies/draft.ts (tipos + createDefaultZombieDraft/validateZombieDraft),
  core/zombies/export.ts (buildZombieFiles -> pack.json + jsons/features,objects,extensions +
  zombie-editor.json), services/zombieEditor.ts (exportZombie grava em data/mods/<slug>-zombie-export/
  e importa no Mod Manager), IPC zombie:export/validate, UI Zombie Editor com abas
  Creator/Ability/Upgrade/Visual/Animation/Export, item de nav "Zombie Editor".
- Empacotamento: electron-builder + electron-builder.yml, scripts `dist`/`dist:dir`.
  Artefatos em `release/`: setup NSIS (~98,9 MB) e portátil (~86 MB), sem code signing.

## Fase 10 — Publicação GitHub + Release (concluída)
- Git + GitHub CLI instalados; repositório público criado e release publicada.
- Repositório: https://github.com/gabsgameplai-sys/pvz2-mod-launcher
- Release v0.1.0: setup NSIS (~98,9 MB) + portátil (~86 MB), x64, sem code signing.
- Obs: token OAuth sem scope `workflow`; CI (GitHub Actions) não habilitado.

## Fase 11 — Security & Stability (concluída)
- Path traversal (safeJoin), parse JSON com limite, redaction de segredos, snapshots do
  banco (criar/restaurar/excluir) e diagnóstico. Hardening nos exports.

## Fase 12 — UI Overhaul (concluída)
- Topbar (título/subtítulo/tema/GitHub), toasts, scrollbars, hover/focus, animações,
  responsividade.

## Fase 13 — Developer Studio (concluída)
- Árvore de arquivos do mod, editor de código, formatar/minificar JSON, converter RTON
  via SEN, aba de assets. Escrita com backup automático e safeJoin.

## Fase 14 — Community Online (concluída)
- Modrinth real (API v2): busca, versões e download (importa no Mod Manager). Testado ao vivo.

## Fase 15 — Advanced Editors (concluída)
- Import round-trip (jsons/ -> draft) para plantas e zumbis + templates.

## Fase 16 — Automated Testing (concluída)
- vitest (22 testes, 7 arquivos) + CI (GitHub Actions) + release v0.2.0.

## Status
- [x] Fase 1 (fundação) — ver `docs/ARCHITECTURE.md`.
- [x] Fase 2 (Gardenless Base) — detecção/importação/validação/versões.
- [x] Fase 3 (Mod Manager + Backup) — import/instal/desinstalar/versões/deps/backup.
- [x] Fase 4 (Integração SEN) — adaptador real (probe/runRaw/lote/formatos/logs).
- [x] Fase 5 (Player Build) — perfis, preparar/ativar, executar Gardenless.
- [x] Fase 6 (Developer Build + Compatibility) — relatório, conflitos, histórico.
- [x] Fase 7 (Plant Editor) — creator/ability/upgrade/visual/animation + export jsons/.
- [x] Fase 8 (Community Hub) — catálogo local-first, reviews, destaques, adaptadores.
- [x] Fase 9 (Zombie Editor + Empacotamento) — editor de zumbis + instaladores.
- [x] Fase 10 (Publicação GitHub + Release) — repositório público + release v0.1.0.
- [x] Fase 11 (Security & Stability) — safeJoin, snapshots, diagnóstico.
- [x] Fase 12 (UI Overhaul) — topbar, toasts, tema.
- [x] Fase 13 (Developer Studio) — scripts/JSON/RTON/assets.
- [x] Fase 14 (Community Online) — Modrinth real + download.
- [x] Fase 15 (Advanced Editors) — round-trip + templates.
- [x] Fase 16 (Automated Testing) — vitest + CI + release v0.2.0.
- Todas as 16 fases concluídas.