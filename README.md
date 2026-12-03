# PVZ2 Mod Launcher

Launcher desktop (Electron + React + TypeScript) para gerenciar, extrair, desenvolver e executar mods de **Plants vs. Zombies 2** (Gardenless / GP-Next + SEN).

## Status

Todas as 16 fases concluídas:

1. Fundação (Electron/React/TS, SQLite via sql.js, IPC tipado)
2. Gardenless Base (detecção/importação/validação/versões)
3. Mod Manager + Backup (import/instalar/desinstalar/versões/deps/backup)
4. Integração SEN (extrator real via `sen --help`)
5. Player Build (perfis, preparar/ativar, executar)
6. Developer Build + Compatibility (relatório, conflitos, histórico)
7. Plant Editor (creator/ability/upgrade/visual/animation + export `jsons/`)
8. Community Hub (catálogo local-first, reviews, destaques, adaptadores)
9. Zombie Editor + Empacotamento (instalador NSIS + portátil)
10. Publicação GitHub + Release (repositório público + release v0.1.0)
11. Security & Stability (path traversal, snapshots, diagnóstico)
12. UI Overhaul (topbar, toasts, tema)
13. Developer Studio (scripts, JSON, RTON, assets)
14. Community Online (Modrinth real + download)
15. Advanced Editors (import round-trip + templates)
16. Automated Testing (vitest + CI + release v0.2.0)

## Testes

```powershell
cd launcher
cmd /c "npm test"
```

## Links

- Repositório: https://github.com/gabsgameplai-sys/pvz2-mod-launcher
- Release: https://github.com/gabsgameplai-sys/pvz2-mod-launcher/releases/tag/v0.2.0

## Requisitos

- Windows 10/11 (x64)
- Node.js 26+ (apenas para desenvolvimento)
- Gardenless (PvZ2 Gardendless) e, opcionalmente, o binário `sen`

## Desenvolvimento

```powershell
cd launcher
cmd /c "npm install"
cmd /c "npm run dev"
```

Verificação:

```powershell
cmd /c "npm run typecheck"
cmd /c "npm run build"
```

## Empacotamento

```powershell
cmd /c "npm run dist"        # release/ (NSIS + portátil)
cmd /c "npm run dist:dir"    # apenas win-unpacked
```

Artefatos em `launcher/release/`:

- `PVZ2 Mod Launcher-0.1.0-setup.exe` (instalador NSIS)
- `PVZ2 Mod Launcher-0.1.0-portable.exe` (portátil)

Sem code signing (certificado não configurado).

## Estrutura

```
D:\plant\
  launcher\        app Electron (main/preload/renderer/core/shared)
  docs\            ARCHITECTURE.md, RESEARCH.md, ROADMAP.md
  data\            runtime (gardenless, mods, backups, sen, db) — não versionado
  STATUS.txt       handoff de progresso
```

## Licença

GPL-3.0-only. Veja [LICENSE](LICENSE).