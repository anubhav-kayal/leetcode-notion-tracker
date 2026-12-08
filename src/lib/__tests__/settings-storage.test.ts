import { beforeEach, describe, expect, it } from 'vitest'
import { SECRETS_KEY, SETTINGS_KEY, readSettings, writeSettings } from '../storage'

function fakeArea() {
  let store: Record<string, unknown> = {}
  return {
    get: async (key: string) => (key in store ? { [key]: structuredClone(store[key]) } : {}),
    set: async (items: Record<string, unknown>) => {
      store = { ...store, ...structuredClone(items) }
    },
    dump: () => store,
  }
}

let sync: ReturnType<typeof fakeArea>
let local: ReturnType<typeof fakeArea>

beforeEach(() => {
  sync = fakeArea()
  local = fakeArea()
  ;(globalThis as unknown as { chrome: unknown }).chrome = { storage: { sync, local } }
})

describe('settings storage', () => {
  it('keeps API keys out of Chrome Sync', async () => {
    await writeSettings({ notionApiKey: 'ntn_x', notionDatabaseId: 'db', claudeApiKey: 'sk', theme: 'dark' })
    expect(sync.dump()[SETTINGS_KEY]).toEqual({ theme: 'dark' })
    expect(local.dump()[SECRETS_KEY]).toEqual({ notionApiKey: 'ntn_x', notionDatabaseId: 'db', claudeApiKey: 'sk' })
    expect(await readSettings()).toMatchObject({ notionApiKey: 'ntn_x', theme: 'dark' })
  })

  it('moves v1 secrets from sync to local on first read', async () => {
    await sync.set({ [SETTINGS_KEY]: { notionApiKey: 'old', notionDatabaseId: 'db1', claudeApiKey: '', theme: 'light' } })
    const settings = await readSettings()
    expect(settings).toMatchObject({ notionApiKey: 'old', notionDatabaseId: 'db1', theme: 'light' })
    expect(sync.dump()[SETTINGS_KEY]).toEqual({ theme: 'light' })
    expect(local.dump()[SECRETS_KEY]).toMatchObject({ notionApiKey: 'old' })
  })
})
