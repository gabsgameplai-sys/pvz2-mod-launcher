import type { CommunityMod, CommunitySource } from '@shared/models'

/**
 * Adaptador de fonte do catálogo comunitário.
 * A implementação local lê do SQLite; adaptadores online (Modrinth/CurseForge/
 * Gardenest) podem ser plugados aqui sem alterar a UI ou o serviço.
 */
export interface CommunitySourceAdapter {
  readonly id: CommunitySource
  list(): CommunityMod[]
  get(id: string): CommunityMod | null
}