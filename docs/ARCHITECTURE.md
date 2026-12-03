# Arquitetura — PVZ2 Mod Launcher

## Princípios
1. **Núcleo agnóstico de framework** (TypeScript puro): manifestos, validação, operações
   de arquivo, perfis, compatibilidade. Sem dependência de Electron/React.
2. **Adaptador de plataforma fino** (Electron main/preload) expõe o núcleo via IPC tipado.
3. **UI React** consome apenas o contrato IPC (`window.api`).
4. **Coexistência com GP-Next**: o launcher gerencia `pack.json` e o diretório `packs/`;
   o SEN extrai ativos originais. Nada de extrator fictício.
5. **Baixo consumo**: Electron escolhido por já haver Node; `sql.js` (SQLite WASM) evita
   compilação nativa (sem MSVC). O núcleo é portável para Tauri futuramente.

## Camadas
```
renderer (React)  <--IPC tipado-->  preload (contextBridge)
                                   main (Electron)  -->  core (TS puro)  -->  plataforma (fs, sen, db)
```

## Módulos (10)
| # | Módulo | Responsabilidade | Fase |
|---|--------|------------------|------|
| 1 | Launcher Core | shell, IPC, config, log, SQLite | 1 |
| 2 | Gardenless Integration | detectar/importar/validar base, `packs/` | 2 |
| 3 | Mod Manager | importar/validar `pack.json`, Raw/Extracted, instalar/desinstalar, versões, deps | 3 |
| 4 | SEN Extractor | adaptador que chama `sen` real (comandos via `--help`) | 4 |
| 5 | Community Hub | catálogo local-first (inspirado no Gardenest), pronto para backend | 8 |
| 6 | Developer Build | perfis, combinações ativas, conflitos, debug dashboard | 6 |
| 7 | Plant Editor | Creator + Visual + Animation + Ability + Upgrade → exporta `jsons/` | 7 |
| 8 | Backup Manager | backup pré-alteração, restore, integridade, dedupe | 3 |
| 9 | Compatibility Checker | `gpNextVersion`/deps/features + matriz de conflitos | 6 |
| 10 | Update Manager | versões locais + feed online (preparado) | 8 |

## Banco de dados local (SQLite via sql.js)
Tabelas iniciais (Fase 1):
- `settings(key TEXT PRIMARY KEY, value TEXT)`
- `gardenless(id, path, version, data_dir, valid, checked_at)`
- `mods(uuid, name, version, author, installed, path, installed_at)`
- `activity_log(id, ts, level, module, message)`

Persistência: `db.export()` → grava `launcher.db` em `userData` (debounced).

## Contrato IPC (Fase 1)
- `app:info` → { version, electron, node, chrome }
- `settings:get` / `settings:set`
- `gardenless:status`
- `mods:list`
- `logs:list`

## Estrutura de diretórios
```
D:\plant\
  docs\        ARCHITECTURE.md, RESEARCH.md, ROADMAP.md
  launcher\    app Electron (src/main, src/preload, src/renderer, src/shared)
  data\        (runtime) gardenless/ mods/ backups/ sen/ db/
  pvzge-0.16.31.exe
```

## Limitações conhecidas
- Sem Rust/MSVC → sem Tauri e sem módulos nativos (por isso sql.js).
- Sem Git instalado → `git init` requer instalar Git.
- Caminho do data-dir do Gardenless varia (Standard/Lite) → detectar, não hardcodar.
- Flags do CLI do SEN não totalmente públicos → descobrir via `--help`.