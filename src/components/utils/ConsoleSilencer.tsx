'use client'

import { useEffect } from 'react'

/**
 * ConsoleSilencer
 * Silences browser console logs to avoid leaking sensitive information.
 *
 * Behavior:
 * - Disables `log`, `debug`, and `info` by default.
 * - Keeps `warn` and `error` unless explicitly disabled.
 * - Can be re-enabled via env:
 *   - `NEXT_PUBLIC_DEBUG_LOGS=true` to keep all logs
 *   - `NEXT_PUBLIC_CONSOLE_WARN=false` to silence warnings
 *   - `NEXT_PUBLIC_CONSOLE_ERROR=false` to silence errors
 */
export default function ConsoleSilencer() {
  useEffect(() => {
    const debugEnabled = process.env.NEXT_PUBLIC_DEBUG_LOGS === 'true'
    if (debugEnabled) return

    const keepWarn = process.env.NEXT_PUBLIC_CONSOLE_WARN !== 'false'
    const keepError = process.env.NEXT_PUBLIC_CONSOLE_ERROR !== 'false'

    const noop = () => {}

    // Silence non-critical logs by default using safe casting
    const c = console as unknown as {
      log: (...args: any[]) => void
      debug: (...args: any[]) => void
      info: (...args: any[]) => void
      warn: (...args: any[]) => void
      error: (...args: any[]) => void
    }

    c.log = noop
    c.debug = noop
    c.info = noop

    if (!keepWarn) {
      c.warn = noop
    }
    if (!keepError) {
      c.error = noop
    }
  }, [])

  return null
}