// On a phone a wide table is unreadable, so every plain table turns into a stack of cards (see theme.css, "table.stk").
// This tags each eligible table with its column names so a cell can show its own label.
function tag(t: HTMLTableElement) {
  const heads = Array.from(t.querySelectorAll('thead th')).map(h => (h.textContent ?? '').trim())
  const rows = Array.from(t.querySelectorAll('tbody tr, tfoot tr'))
  const ok = heads.length > 1 && !t.hasAttribute('data-nostack') && rows.every(r => { const c = Array.from(r.children); return c.length === heads.length && c.every(x => !(x as HTMLTableCellElement).colSpan || (x as HTMLTableCellElement).colSpan === 1) })
  if (!ok) { t.classList.remove('stk'); return }
  t.classList.add('stk')
  rows.forEach(r => Array.from(r.children).forEach((td, i) => { if (td.getAttribute('data-label') !== heads[i]) td.setAttribute('data-label', heads[i]) }))
}

export function watchTables(root: HTMLElement) {
  let raf = 0
  const run = () => { raf = 0; root.querySelectorAll('table').forEach(t => tag(t as HTMLTableElement)) }
  const kick = () => { if (!raf) raf = requestAnimationFrame(run) }
  const mo = new MutationObserver(kick)
  mo.observe(root, { childList: true, subtree: true })
  kick()
  return () => { mo.disconnect(); if (raf) cancelAnimationFrame(raf) }
}
