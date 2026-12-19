/** Kurzform für document.createElement. Text wird nie als HTML gelesen. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag)
  if (cls) el.className = cls
  if (text) el.textContent = text
  return el
}

export function button(cls: string, text: string, run: () => void): HTMLButtonElement {
  const el = h('button', cls, text)
  el.addEventListener('click', run)
  return el
}
