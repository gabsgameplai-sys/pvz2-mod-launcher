import type { PlantDraft } from './draft'
import { normalizeCodename } from './draft'

/** Gera os arquivos de um mod Gardenless (pack.json + jsons/) a partir do draft. */
export function buildModFiles(draft: PlantDraft): Record<string, string> {
  const code = normalizeCodename(draft.codename)
  const displayName = draft.name.trim() || code
  const description = draft.description.trim()

  const pack = {
    uuid: `custom.${code}`,
    name: displayName,
    version: '1.0.0',
    packFormatVersion: 1,
    author: 'Plant Editor',
    description: description || `Planta personalizada ${displayName}`
  }

  const features = {
    PLANTS: [
      {
        CODENAME: code,
        NAME: { en: displayName },
        _CARDSPRITENAME: draft.cardSprite.trim() || code,
        TYPE: draft.typeTags.length > 0 ? draft.typeTags : ['plant'],
        OBTAINWORLD: draft.obtainWorld.trim() || 'market',
        ZENGARDEN: { PlantPlace: 'dirt' },
        COSTUME: 1
      }
    ],
    SEEDCHOOSERDEFAULTORDER: [code]
  }

  const props = {
    objects: [
      {
        aliases: [code],
        objclass: 'PlantProperties',
        objdata: {
          SunCost: draft.sunCost,
          Damage: draft.damage,
          Cooldown: draft.cooldown,
          CooldownFrom: 1,
          Toughness: draft.toughness,
          Family: draft.family
        }
      }
    ]
  }

  const almanac = {
    objects: [
      {
        aliases: [code],
        objclass: 'PlantAlmanacProperties',
        objdata: {
          Elements: [
            `SUNCOST:${draft.sunCost}`,
            `RECHARGE:${draft.cooldown}`,
            `DAMAGE:${draft.damage}`,
            `FAMILY:${draft.family}`
          ],
          Introduction: { en: description || displayName },
          BriefIntroduction: { en: displayName }
        }
      }
    ]
  }

  const plantLevels = {
    levels: draft.upgrades
      .slice()
      .sort((a, b) => a.level - b.level)
      .map((u) => ({
        LEVEL: u.level,
        ...(u.sunCost !== undefined ? { SunCost: u.sunCost } : {}),
        ...(u.damage !== undefined ? { Damage: u.damage } : {}),
        ...(u.toughness !== undefined ? { Toughness: u.toughness } : {}),
        ...(u.cooldown !== undefined ? { Cooldown: u.cooldown } : {})
      }))
  }

  const editorMeta = {
    codename: code,
    abilities: draft.abilities,
    visual: draft.visual,
    animations: draft.animFrames,
    note: 'Metadados do Plant Editor (referência). Comportamento real requer scripts JS no GP-Next.'
  }

  return {
    'pack.json': JSON.stringify(pack, null, 2),
    'jsons/features/PlantFeatures.json': JSON.stringify(features, null, 2),
    'jsons/objects/PlantProps.json': JSON.stringify(props, null, 2),
    'jsons/objects/PlantAlmanac.json': JSON.stringify(almanac, null, 2),
    'jsons/extensions/plant-levels.json': JSON.stringify(plantLevels, null, 2),
    'plant-editor.json': JSON.stringify(editorMeta, null, 2)
  }
}