import type { SenOperation } from '@shared/models'

export type { SenOperation }

export interface SenVars {
  file: string
  out: string
  name: string
}

/** Substitui {{file}}, {{out}} e {{name}} em um template de argumentos. */
export function renderArgs(template: string[], vars: SenVars): string[] {
  const map: Record<string, string> = { file: vars.file, out: vars.out, name: vars.name }
  return template.map((arg) =>
    arg.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => map[key] ?? `{{${key}}}`)
  )
}

/**
 * Extrai os subcomandos de um texto de `sen --help`.
 * Linhas no formato "  <cmd>   <descrição>" (indentadas) são consideradas subcomandos.
 */
export function parseHelpSubcommands(help: string): string[] {
  const found = new Set<string>()
  for (const line of help.split(/\r?\n/)) {
    const match = line.match(/^\s{2,}([a-z][\w-]*)\s{2,}\S/)
    if (match) found.add(match[1])
  }
  return [...found].sort()
}

/** true se o subcomando da operação aparece na lista de subcomandos do SEN. */
export function verifyOperation(op: SenOperation, subcommands: string[]): boolean {
  if (subcommands.length === 0 || !op.subcommand) return false
  return subcommands.includes(op.subcommand)
}