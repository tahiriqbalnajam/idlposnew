import { app } from 'electron'
import fs from 'node:fs'
import path from 'node:path'

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

const levelPriority: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
}

let logDirectory = ''
let currentLevel: LogLevel = 'info'

function ensureLogDirectory(): string {
  if (!logDirectory) {
    logDirectory = path.join(app.getPath('userData'), 'logs')
    if (!fs.existsSync(logDirectory)) {
      fs.mkdirSync(logDirectory, { recursive: true })
    }
  }
  return logDirectory
}

function formatMessage(level: LogLevel, message: string, meta?: unknown): string {
  const timestamp = new Date().toISOString()
  const metaString = meta !== undefined ? ` ${JSON.stringify(meta)}` : ''
  return `[${timestamp}] [${level.toUpperCase()}] ${message}${metaString}\n`
}

function writeToFile(level: LogLevel, message: string, meta?: unknown): void {
  if (levelPriority[level] < levelPriority[currentLevel]) {
    return
  }

  try {
    const dir = ensureLogDirectory()
    const date = new Date().toISOString().split('T')[0]
    const filePath = path.join(dir, `idlpos-${date}.log`)
    const line = formatMessage(level, message, meta)
    fs.appendFileSync(filePath, line)
  } catch (err) {
    console.error('Failed to write log file:', err)
  }
}

export function setLogLevel(level: LogLevel): void {
  currentLevel = level
}

export const logger = {
  debug: (message: string, meta?: unknown) => writeToFile('debug', message, meta),
  info: (message: string, meta?: unknown) => writeToFile('info', message, meta),
  warn: (message: string, meta?: unknown) => writeToFile('warn', message, meta),
  error: (message: string, meta?: unknown) => writeToFile('error', message, meta),
}
