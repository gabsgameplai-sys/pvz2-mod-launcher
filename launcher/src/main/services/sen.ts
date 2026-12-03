import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { detectFormats } from '@core/mods/formats'
import {
  parseHelpSubcommands,
  renderArgs,
  verifyOperation,
  type SenOperation
} from '@core/sen/operations'
import type {
  SenOperationVerification,
  SenProbeResult,
  SenRunResult,
  SenStatus
} from '@shared/models'
import { logRepo, settingsRepo } from '../db/repositories'
import { resolveDataRoot } from './paths'

function senPath(): string | null {
  const configured = settingsRepo.get().senPath?.trim()
  return configured || null
}

function runProcess(exe: string, args: string[], timeoutMs = 120000): Promise<SenRunResult> {
  return new Promise((resolve) => {
    const start = Date.now()
    let child
    try {
      child = spawn(exe, args, { windowsHide: true })
    } catch (err) {
      resolve({
        ok: false,
        exitCode: -1,
        stdout: '',
        stderr: err instanceof Error ? err.message : String(err),
        durationMs: Date.now() - start
      })
      return
    }

    let stdout = ''
    let stderr = ''
    const timer = setTimeout(() => child.kill(), timeoutMs)

    child.stdout?.on('data', (d: Buffer) => {
      stdout += d.toString()
    })
    child.stderr?.on('data', (d: Buffer) => {
      stderr += d.toString()
    })
    child.on('error', (err) => {
      clearTimeout(timer)
      resolve({
        ok: false,
        exitCode: -1,
        stdout,
        stderr: stderr + (err instanceof Error ? err.message : String(err)),
        durationMs: Date.now() - start
      })
    })
    child.on('close', (code) => {
      clearTimeout(timer)
      resolve({ ok: code === 0, exitCode: code ?? -1, stdout, stderr, durationMs: Date.now() - start })
    })
  })
}

export function getSenStatus(): SenStatus {
  const configured = senPath()
  if (!configured) {
    return { configured: false, available: false, path: null, version: null, subcommands: [] }
  }
  let available = false
  try {
    available = fs.existsSync(configured)
  } catch {
    available = false
  }
  return { configured: true, available, path: configured, version: null, subcommands: [] }
}

export async function probeSen(): Promise<SenProbeResult> {
  const exe = senPath()
  if (!exe) throw new Error('SEN não configurado (Settings → caminho do sen.exe)')
  let exists = false
  try {
    exists = fs.existsSync(exe)
  } catch {
    exists = false
  }
  if (!exists) throw new Error(`sen.exe não encontrado: ${exe}`)

  logRepo.add('info', 'sen', `Sondando SEN: ${exe}`)
  const help = await runProcess(exe, ['--help'])
  const version = await runProcess(exe, ['--version'])
  const helpText = help.stdout || help.stderr
  const subcommands = parseHelpSubcommands(helpText)
  const versionText = (version.stdout || version.stderr).trim() || null

  logRepo.add(
    help.ok ? 'info' : 'warn',
    'sen',
    `SEN --help exit ${help.exitCode}; subcomandos: ${subcommands.join(', ') || '(nenhum detectado)'}`
  )

  return {
    configured: true,
    available: true,
    path: exe,
    version: versionText,
    subcommands,
    help: helpText
  }
}

/** Lista operações do catálogo do usuário (data/sen/operations.json). */
export function listOperations(): SenOperation[] {
  const file = path.join(resolveDataRoot(), 'sen', 'operations.json')
  try {
    if (fs.existsSync(file)) {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as SenOperation[]
      return Array.isArray(parsed) ? parsed : []
    }
  } catch {
    /* ignore malformed catalog */
  }
  return []
}

export function operationVerification(
  ops: SenOperation[],
  subcommands: string[]
): SenOperationVerification[] {
  return ops.map((op) => ({ id: op.id, label: op.label, verified: verifyOperation(op, subcommands) }))
}

/** Executa um comando SEN arbitrário (argumentos reais). */
export async function runRaw(args: string[]): Promise<SenRunResult> {
  const exe = senPath()
  if (!exe) throw new Error('SEN não configurado (Settings → caminho do sen.exe)')
  if (args.length === 0) throw new Error('Informe ao menos um argumento')

  logRepo.add('info', 'sen', `sen ${args.join(' ')}`)
  const result = await runProcess(exe, args)
  logRepo.add(result.ok ? 'info' : 'error', 'sen', `sen exit ${result.exitCode} (${result.durationMs}ms)`)
  return result
}

/** Executa um template de argumentos em lote sobre uma lista de arquivos. */
export async function runBatch(
  template: string[],
  files: string[],
  outDir: string
): Promise<SenRunResult[]> {
  const exe = senPath()
  if (!exe) throw new Error('SEN não configurado (Settings → caminho do sen.exe)')
  if (template.length === 0) throw new Error('Template de argumentos vazio')
  if (files.length === 0) throw new Error('Nenhum arquivo informado')

  const results: SenRunResult[] = []
  for (const file of files) {
    const out = path.join(outDir, path.basename(file, path.extname(file)))
    const args = renderArgs(template, { file, out, name: path.basename(file) })
    const result = await runProcess(exe, args)
    results.push({ ...result, file })
    logRepo.add(
      result.ok ? 'info' : 'error',
      'sen',
      `${path.basename(file)}: exit ${result.exitCode} (${result.durationMs}ms)`
    )
  }
  return results
}

/** Identifica formatos por extensão a partir de uma lista de arquivos. */
export function identifyFormats(files: string[]): string[] {
  return detectFormats(files)
}