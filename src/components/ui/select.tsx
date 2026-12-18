import * as React from 'react'
import * as Popover from '@radix-ui/react-popover'
import { Check, ChevronDown, Search } from 'lucide-react'
import { cn } from '../../lib/utils'

/**
 * A drop-in replacement for <Select>: same props, same <option> children, same onChange(e.target.value).
 * Tap it and a list opens; lists of 6 or more options get a search box at the top.
 * A hidden native <Select> mirrors the value so forms, labels and assistive tools keep working.
 */
type Opt = { value: string; label: string; disabled?: boolean; group?: string }

function textOf(n: React.ReactNode): string {
  if (n == null || typeof n === 'boolean') return ''
  if (typeof n === 'string' || typeof n === 'number') return String(n)
  if (Array.isArray(n)) return n.map(textOf).join('')
  if (React.isValidElement(n)) return textOf((n.props as any).children)
  return ''
}

function collect(children: React.ReactNode, group?: string, out: Opt[] = []): Opt[] {
  React.Children.forEach(children, c => {
    if (!React.isValidElement(c)) return
    const p = c.props as any
    if (c.type === 'option') {
      const label = textOf(p.children)
      out.push({ value: p.value !== undefined ? String(p.value) : label, label, disabled: p.disabled, group })
    } else if (c.type === 'optgroup') collect(p.children, p.label, out)
    else if (c.type === React.Fragment) collect(p.children, group, out)
  })
  return out
}

export type SelectProps = Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'onChange' | 'value' | 'defaultValue'> & {
  value?: string | number
  defaultValue?: string | number
  onChange?: (e: { target: { value: string; name?: string }; currentTarget: { value: string } }) => void
  searchable?: boolean
  placeholder?: string
}

export function Select({ value, defaultValue, onChange, className, children, disabled, searchable, placeholder, name, id, ...rest }: SelectProps) {
  const opts = React.useMemo(() => collect(children), [children])
  const [inner, setInner] = React.useState<string>(() => String(defaultValue ?? opts[0]?.value ?? ''))
  const controlled = value !== undefined
  const cur = controlled ? String(value) : inner
  const [open, setOpen] = React.useState(false)
  const [q, setQ] = React.useState('')
  const [hi, setHi] = React.useState(0)
  const listRef = React.useRef<HTMLDivElement>(null)
  const showSearch = searchable ?? opts.length >= 6
  const sel = opts.find(o => o.value === cur)
  const shown = q.trim() ? opts.filter(o => (o.label + ' ' + o.value).toLowerCase().includes(q.trim().toLowerCase())) : opts

  const commit = (v: string) => {
    if (!controlled) setInner(v)
    onChange?.({ target: { value: v, name }, currentTarget: { value: v } })
    setOpen(false)
  }
  React.useEffect(() => { if (open) { setQ(''); setHi(Math.max(0, opts.findIndex(o => o.value === cur))) } }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { listRef.current?.querySelector('[data-hi="true"]')?.scrollIntoView({ block: 'nearest' }) }, [hi, open, q])

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi(h => Math.min(shown.length - 1, h + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi(h => Math.max(0, h - 1)) }
    else if (e.key === 'Enter') { e.preventDefault(); const o = shown[hi]; if (o && !o.disabled) commit(o.value) }
  }

  let lastGroup: string | undefined
  return (
    <Popover.Root open={open} onOpenChange={o => !disabled && setOpen(o)}>
      <Popover.Trigger asChild>
        <button
          type="button"
          id={id}
          disabled={disabled}
          aria-haspopup="listbox"
          aria-label={rest['aria-label']}
          className={cn('flex items-center justify-between gap-2 text-start disabled:cursor-not-allowed disabled:opacity-60', className)}
        >
          <span className={cn('min-w-0 flex-1 truncate', !sel?.label && 'text-faint')}>{sel?.label || placeholder || 'Select…'}</span>
          <ChevronDown className="h-4 w-4 shrink-0 text-faint" />
        </button>
      </Popover.Trigger>
      <select
        tabIndex={-1}
        aria-hidden
        name={name}
        disabled={disabled}
        value={cur}
        onChange={e => commit(e.target.value)}
        className="pointer-events-none absolute h-px w-px overflow-hidden opacity-0"
      >
        {opts.map(o => <option key={o.value + o.label} value={o.value} disabled={o.disabled}>{o.label}</option>)}
      </select>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          onKeyDown={onKey}
          className="z-[90] w-[max(var(--radix-popover-trigger-width),220px)] max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl border border-line bg-card shadow-[0_16px_48px_-12px_rgba(6,40,28,.35)] outline-none"
        >
          {showSearch && (
            <div className="relative border-b border-line p-2">
              <Search className="pointer-events-none absolute start-5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
              <input
                autoFocus
                value={q}
                onChange={e => { setQ(e.target.value); setHi(0) }}
                placeholder="Type to search…"
                aria-label="Search the list"
                className="h-10 w-full rounded-xl bg-page ps-9 pe-3 text-[14px] text-ink outline-none placeholder:text-faint focus:ring-2 focus:ring-primary/30"
              />
            </div>
          )}
          <div ref={listRef} role="listbox" className="max-h-[min(320px,var(--radix-popover-content-available-height))] overflow-y-auto p-1.5">
            {shown.length === 0 && <p className="px-3 py-4 text-center text-[13px] text-muted">Nothing matches “{q}”.</p>}
            {shown.map((o, i) => {
              const head = o.group && o.group !== lastGroup ? <p key={'g' + o.group} className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-faint">{o.group}</p> : null
              lastGroup = o.group
              return (
                <React.Fragment key={o.value + o.label}>
                  {head}
                  <button
                    type="button"
                    role="option"
                    aria-selected={o.value === cur}
                    data-hi={i === hi}
                    disabled={o.disabled}
                    onMouseEnter={() => setHi(i)}
                    onClick={() => commit(o.value)}
                    className={cn('flex min-h-10 w-full items-center gap-2 rounded-xl px-3 py-2 text-start text-[14px] disabled:opacity-40', i === hi ? 'bg-primary-tint' : '', o.value === cur ? 'font-semibold text-primary' : 'text-ink')}
                  >
                    <span className="min-w-0 flex-1 break-words">{o.label || '—'}</span>
                    {o.value === cur && <Check className="h-4 w-4 shrink-0" />}
                  </button>
                </React.Fragment>
              )
            })}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
