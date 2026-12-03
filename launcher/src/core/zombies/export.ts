import type { ZombieDraft } from './draft'
import { normalizeCodename } from './draft'

/** Gera os arquivos de um mod Gardenless (pack.json + jsons/) a partir do draft de zumbi. */
export function buildZombieFiles(draft: ZombieDraft): Record<string, string> {
  const code = normalizeCodename(draft.codename)
  const displayName = draft.name.trim() || code
  const description = draft.description.trim()

  const pack = {
    uuid: `custom.${code}`,
    name: displayName,
    version: '1.0.0',
    packFormatVersion: 1,
    author: 'Zombie Editor',
    description: description || `Zumbi personalizado ${displayName}`
  }

  const features = {
    ZOMBIES: [
      {
        CODENAME: code,
        NAME: { en: displayName },
        _CARDSPRITENAME: draft.cardSprite.trim() || code,
        TYPE: draft.typeTags.length > 0 ? draft.typeTags : ['zombie'],
        OBTAINWORLD: draft.obtainWorld.trim() || 'market',
        ZENGARDEN: { ZombiePlace: 'dirt' },
        COSTUME: 1
      }
    ],
    ZOMBIEEVERDEFAULTORDER: [code]
  }

  const props = {
    objects: [
      {
        aliases: [code],
        objclass: 'ZombieProperties',
        objdata: {
          Toughness: draft.toughness,
          Speed: draft.speed,
          Damage: draft.damage,
          AttackCooldown: draft.attackCooldown,
          Armor: draft.armor,
          SunDrop: draft.sunDrop,
          Family: draft.family
        }
      }
    ]
  }

  const almanac = {
    objects: [
      {
        aliases: [code],
        objclass: 'ZombieAlmanacProperties',
        objdata: {
          Elements: [
            `TOUGHNESS:${draft.toughness}`,
            `SPEED:${draft.speed}`,
            `DAMAGE:${draft.damage}`,
            `FAMILY:${draft.family}`
          ],
          Introduction: { en: description || displayName },
          BriefIntroduction: { en: displayName }
        }
      }
    ]
  }

  const zombieLevels = {
    levels: draft.upgrades
      .slice()
      .sort((a, b) => a.level - b.level)
      .map((u) => ({
        LEVEL: u.level,
        ...(u.sunCost !== undefined ? { SunCost: u.sunCost } : {}),
        ...(u.damage !== undefined ? { Damage: u.damage } : {}),
        ...(u.toughness !== undefined ? { Toughness: u.toughness } : {}),
        ...(u.cooldown !== undefined ? { AttackCooldown: u.cooldown } : {})
      }))
  }

  const editorMeta = {
    codename: code,
    abilities: draft.abilities,
    visual: draft.visual,
    animations: draft.animFrames,
    note: 'Metadados do Zombie Editor (referência). Comportamento real requer scripts JS no GP-Next.'
  }

  return {
    'pack.json': JSON.stringify(pack, null, 2),
    'jsons/features/ZombieFeatures.json': JSON.stringify(features, null, 2),
    'jsons/objects/ZombieProps.json': JSON.stringify(props, null, 2),
    'jsons/objects/ZombieAlmanac.json': JSON.stringify(almanac, null, 2),
    'jsons/extensions/zombie-levels.json': JSON.stringify(zombieLevels, null, 2),
    'zombie-editor.json': JSON.stringify(editorMeta, null, 2)
  }
}