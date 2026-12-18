import React, { useState } from 'react'
import { MapPin } from 'lucide-react'
import { Select } from '../../components/ui/select'
import { Button, Field, inputCls, Modal } from './ui'
import { customerStore, useCustomers } from './registry'
import { SEED_SITES, type Site } from './places'
import { PlaceFields } from './placeFields'

/** Sites this customer has used, plus any site we know, plus "add a new one". Opens a searchable list. */
export function SitePicker({ customerId, value, onChange, disabled, label = 'Site' }: { customerId: string; value: string; onChange: (site: string, s?: Site) => void; disabled?: boolean; label?: string }) {
  const customers = useCustomers()
  const c = customers.find(x => x.id === customerId)
  const own = c?.sites ?? []
  const ownNames = new Set(own.map(s => s.name))
  const others = SEED_SITES.filter(s => !ownNames.has(s.name))
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [gov, setGov] = useState('')
  const [wil, setWil] = useState('')
  const [tried, setTried] = useState(false)
  const known = [...own, ...others].some(s => s.name === value)
  const save = () => {
    setTried(true)
    if (!name.trim() || !gov || !wil) return
    const s: Site = { name: name.trim(), gov, wilayat: wil }
    if (c) customerStore.set(list => list.map(x => (x.id === c.id ? { ...x, sites: [...(x.sites ?? []), s] } : x)))
    onChange(s.name, s)
    setAdding(false); setName(''); setGov(''); setWil(''); setTried(false)
  }
  return (
    <>
      <Field label={label} required>
        <Select
          value={value}
          disabled={disabled}
          aria-label={label}
          searchable
          className={inputCls}
          onChange={e => {
            if (e.target.value === '__new') { setAdding(true); return }
            const s = [...own, ...SEED_SITES].find(x => x.name === e.target.value)
            onChange(e.target.value, s)
          }}
        >
          {!known && value && <option value={value}>{value}</option>}
          {own.length > 0 && <optgroup label="This customer’s sites">{own.map(s => <option key={s.name} value={s.name}>{s.name} · {s.wilayat}</option>)}</optgroup>}
          <optgroup label="Other known sites">{others.map(s => <option key={s.name} value={s.name}>{s.name} · {s.wilayat}</option>)}</optgroup>
          <option value="__new">＋ Add a new site…</option>
        </Select>
      </Field>
      <Modal open={adding} onClose={() => setAdding(false)} title="Add a site" sub={c ? `Saved on ${c.name}, so next time it is one tap.` : 'Pick where the machine will work.'} width={520}
        footer={<><Button onClick={() => setAdding(false)}>Cancel</Button><Button variant="primary" icon={<MapPin className="h-4 w-4" />} onClick={save}>Save site</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><Field label="Site name" required error={tried && !name.trim() ? 'Give the site a name, for example the project.' : undefined}><input value={name} onChange={e => setName(e.target.value)} className={inputCls} placeholder="e.g. Sohar Port Expansion" /></Field></div>
          <PlaceFields gov={gov} wilayat={wil} onChange={(g, w) => { setGov(g); setWil(w) }} error={tried && (!gov || !wil) ? 'Choose where it is.' : undefined} />
        </div>
      </Modal>
    </>
  )
}
