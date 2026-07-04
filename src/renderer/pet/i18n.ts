const zh: Record<string, string> = {
  'common.thinking': '思考中...',
}

export function t(key: string): string {
  return zh[key] || key
}