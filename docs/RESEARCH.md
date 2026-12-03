# Pesquisa: Gardenless e SEN (fontes reais)

Este documento registra o que foi **verificado** sobre as ferramentas reais. Nada aqui é
inventado; onde a informação não é pública, isso está marcado como **NÃO CONFIRMADO**.

## 1. Gardenless = PvZ2 Gardendless (pvzge.com)

- Remaster de PvZ2 para desktop feito com **tecnologias web (engine Cocos)**.
  Fonte: https://pvzge.com/en/ e https://github.com/Dey410/GardendlessLoader.
- Distribuição: executável autossuficiente (~1.2 GB), sem instalador. O arquivo do usuário
  `pvzge-0.16.31.exe` corresponde à versão 0.16.31.
- **Modding é feito pelo GP-Next** (gerenciador embutido, abre com F9).
  Fonte: https://pvzge.com/en/guide/mod/gp-next
- Formato de mod = **pacote `pack.json`** (não OBB/RSB):
  - `pack.json` na raiz + `jsons/` (patches de dados) e/ou `scripts/main.js` (mods JS).
  - Campos do manifesto: `uuid`, `name`, `version`, `packFormatVersion:1`,
    `apiVersion:2` (JS), `js.entry`, `js.startup`, `js.reloadable`,
    `depends`/`optionalDepends`, `gpNextVersion`, `minGpNextVersion`/`maxGpNextVersion`,
    `author`, `description`, `priority`, `requiredGpNextFeatures`.
  - Conteúdo: `jsons/features/`, `jsons/objects/`, `jsons/levels/`, `jsons/lang/`,
    `jsons/config/patching.json`, `jsons/worldmap/`, `jsons/extensions/plant-levels.json`.
  - `thumbnail.png`/`thumbnail.ico` na raiz.
  Fonte: https://pvzge.com/en/guide/mod/gp-next-datapack
- Diretório de dados (varia entre Standard e Lite): `packs/`, `patches/`, `__gpn_edits/`,
  `mod-data/`, `save-backups/`. GP-Next **descobre `packs/` para migração** e instala em
  `installed/`. Fonte: https://pvzge.com/en/guide/mod/gp-next-files
- Compatibilidade: `gpNextVersion` aceita faixas npm SemVer + Python (`==`,`!=`,`~=`).
  Divergências apenas **avisam**, não bloqueiam.
- **Gardenest** (nest.pvzge.com, beta): hub comunitário oficial com protocolo "Nest"
  para "Import into game". Fonte: https://pvzge.com/en/guide/mod/gp-next
- Licença: conteúdo não é afiliado à EA; **não redistribuir arquivos protegidos** sem
  autorização. Fonte: rodapé de pvzge.com.

### Dados de plantas (relevante para o Plant Editor)
- `PlantFeatures.json` (array `PLANTS`): `ID`, `NAME`, `_CARDSPRITENAME`, `CODENAME`,
  `TYPE`, `OBTAINWORLD`, `ZENGARDEN`, `COSTUME`; `SEEDCHOOSERDEFAULTORDER`, `BASEUNLOCKLIST`.
- `PlantAlmanac.json` (`objects[]` com `aliases`,`objclass`,`objdata`): `Elements`
  (`SUNCOST`,`RECHARGE`,`DAMAGE`,`AREA`,`FAMILY`), `Introduction`, `Special`, `Chat`,
  `BriefIntroduction`, `DisplayOffset`.
- `PlantProps.json` (`objclass: PlantProperties`): `Damage`, `Cooldown`, `CooldownFrom`,
  `SunCost`, `Toughness`, `Family`, `CannotBeSheepenedByWizard`, `ImmuneToIceblock`, etc.
- `PlantLevels.rton`: evolução de atributos por nível (custo, recarga, DPS).
Fonte: https://pvzge.com/en/guide/mod/format

## 2. SEN = Sen por Haruma (senharuma.com)

- **Open source, GPL-3.0**. GitHub: `harumazzz/Sen` (repositório marcado como arquivado,
  mas o site senharuma.com segue ativo). Versão atual: **v4.0.0 Stable**.
  Fontes: https://github.com/harumazzz/Sen , https://senharuma.com/about
- Componentes: **Shell** (CLI C#/.NET 8), **Internal** (C++/CMake), **Script** (API TS),
  **Engine** (GUI Flutter).
- **Possui CLI** (`sen`). Uso documentado: `sen ./test.js -method "js_evaluate"`.
  Fonte: https://ernestoam.fandom.com/wiki/Plants_vs._Zombies_2_Hacking_Tools/Sen
- Operações reais (via wrapper VS Code "Sen Helper", que chama o `sen` por baixo):
  - SCG: Unpack/Pack (For Modding / Simple)
  - Animação: PAM→XFL, XFL→PAM, PAM→JSON, JSON→PAM
  - OBB/RSB: Unpack/Pack (via "Init Project")
  - JSON: RTON→JSON, JSON→RTON
  Fonte: https://marketplace.visualstudio.com/items?itemName=KingPea.sen-helper
- **NÃO CONFIRMADO**: os flags exatos de cada operação no CLI do SEN v4 não são totalmente
  públicos. O adaptador do launcher deve **descobrir os comandos reais via `sen --help`**
  em runtime, nunca hardcodar comandos presumidos.

## 3. Formatos do PVZ2 original (referência para o Extractor)

- **RSB/OBB**: container de recursos. Cabeçalho magic `1bsr` (0x72736231); grupos RSGP
  magic `pgsr` (0x72736770); compressão zlib por parte; alinhamento 4 KB.
- **RTON**: serialização binária tipo JSON (tags de 1 byte, cache de strings, varints).
- **PTX**: texturas sem cabeçalho (RGBA8888 / ETC1 / PVRTC conforme plataforma).
- **PAM** (PopAnim), **POPFX** (shader), **BNK/WEM** (áudio Wwise).
- `packages/` contém `PlantProperties.rton`, `PlantTypes.rton`, `PlantLevels.rton`,
  `ZombieProperties.rton`, `LawnStrings-**.rton`, etc.
Fontes: https://jelly-raytian.github.io/systems/pvz2-resource-analysis/ ,
https://plantsvszombies.wiki.gg/wiki/User_blog:1Zulu/Inner_workings

## 4. Conclusão arquitetural

SEN e Gardenless atuam em **camadas diferentes**:
- SEN extrai **ativos do PVZ2 original** (matéria-prima para o Plant Editor).
- Gardenless executa **mods `pack.json`** (o que de fato roda).

O launcher deve **coexistir com o GP-Next**, não substituí-lo. O Extractor (SEN) produz
referências; o Mod Manager produz/valida pacotes `pack.json` que o GP-Next carrega.