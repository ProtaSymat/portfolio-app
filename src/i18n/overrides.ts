import { getDictionary, type Dictionary } from './dictionaries'

export type TextOverrides = Record<string, string>

type Node = Record<string, unknown> | unknown[]

function collectStringKeys(node: unknown, prefix: string, out: string[]) {
  if (typeof node === 'string') {
    out.push(prefix)
    return
  }
  if (!node || typeof node !== 'object') return
  for (const [key, value] of Object.entries(node)) {
    collectStringKeys(value, prefix ? `${prefix}.${key}` : key, out)
  }
}

function buildEditableKeys() {
  const keys: string[] = []
  collectStringKeys(getDictionary('en'), '', keys)
  return keys
}

export const editableTextKeys: readonly string[] = buildEditableKeys()
const editableKeySet = new Set(editableTextKeys)

export function isEditableTextKey(key: string) {
  return editableKeySet.has(key)
}

export function getTextAt(dict: Dictionary, key: string): string {
  let node: unknown = dict
  for (const part of key.split('.')) {
    if (!node || typeof node !== 'object') return ''
    node = (node as Record<string, unknown>)[part]
  }
  return typeof node === 'string' ? node : ''
}

export function applyOverrides(dict: Dictionary, overrides: TextOverrides | undefined): Dictionary {
  const keys = overrides ? Object.keys(overrides).filter((k) => editableKeySet.has(k)) : []
  if (keys.length === 0) return dict

  const root: Record<string, unknown> = { ...dict }
  for (const key of keys) {
    const parts = key.split('.')
    let node: Node = root
    for (const part of parts.slice(0, -1)) {
      const parent = node as Record<string, unknown>
      const child = parent[part]
      const copy: Node = Array.isArray(child) ? [...child] : { ...(child as Record<string, unknown>) }
      parent[part] = copy
      node = copy
    }
    ;(node as Record<string, unknown>)[parts[parts.length - 1]] = overrides![key]
  }
  return root as Dictionary
}
