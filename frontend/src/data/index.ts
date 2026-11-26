import { MockProvider } from './MockProvider'
import { SelfHostedApiProvider } from './SelfHostedApiProvider'
import type { DataProvider } from './DataProvider'

// Fall back to MockProvider if setup fails.
export let configError: string | null = null

function createProvider(): DataProvider {
  const mode = (import.meta.env.VITE_DATA_PROVIDER as string) || 'mock'
  if (mode === 'api') return new SelfHostedApiProvider()
  if (mode === 'mock') return new MockProvider()
  throw new Error(`Unknown VITE_DATA_PROVIDER "${mode}". Use "api" or "mock".`)
}
function createProviderSafely(): DataProvider {
  try {
    return createProvider()
  } catch (e: any) {
    configError = e?.message || String(e)
    return new MockProvider()
  }
}

export const dataProvider = createProviderSafely()
