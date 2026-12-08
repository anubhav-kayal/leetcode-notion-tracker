import { useState, useEffect, useCallback } from 'react'
import type { StorageData, Settings } from '../lib/types'
import {
  DATA_KEY,
  SECRETS_KEY,
  SETTINGS_KEY,
  DEFAULT_SETTINGS,
  createDefaultData,
  migrateData,
  readSettings,
  writeSettings,
} from '../lib/storage'

export function useStorageData() {
  const [data, setData] = useState<StorageData>(createDefaultData)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    chrome.storage.local.get(DATA_KEY).then(result => {
      setData(migrateData(result[DATA_KEY]))
      setLoading(false)
    })

    const handler = (changes: Record<string, chrome.storage.StorageChange>) => {
      if (changes[DATA_KEY]) {
        setData(migrateData(changes[DATA_KEY].newValue))
      }
    }
    chrome.storage.local.onChanged.addListener(handler)
    return () => chrome.storage.local.onChanged.removeListener(handler)
  }, [])

  const updateData = useCallback(async (updater: (prev: StorageData) => StorageData) => {
    const result = await chrome.storage.local.get(DATA_KEY)
    const next = updater(migrateData(result[DATA_KEY]))
    await chrome.storage.local.set({ [DATA_KEY]: next })
    setData(next)
  }, [])

  return { data, loading, updateData }
}

export function useSettings() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = () =>
      readSettings().then(next => {
        setSettings(next)
        setLoading(false)
      })
    load()

    const handler = (changes: Record<string, chrome.storage.StorageChange>) => {
      if (changes[SETTINGS_KEY] || changes[SECRETS_KEY]) load()
    }
    chrome.storage.onChanged.addListener(handler)
    return () => chrome.storage.onChanged.removeListener(handler)
  }, [])

  const updateSettings = useCallback(async (updater: (prev: Settings) => Settings) => {
    const next = updater(await readSettings())
    await writeSettings(next)
    setSettings(next)
  }, [])

  return { settings, loading, updateSettings }
}
