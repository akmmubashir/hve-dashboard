import React from 'react'
import { Select } from '../../components/ui/select'
import { Field, inputCls } from './ui'
import { GOVERNORATES, PLACES, govOf } from './places'

/** Governorate, then wilayat inside it. Both are searchable lists, so nobody types a place name. */
export function PlaceFields({ gov, wilayat, onChange, error }: { gov: string; wilayat: string; onChange: (gov: string, wilayat: string) => void; error?: string }) {
  return (
    <>
      <Field label="Governorate" required>
        <Select value={gov} onChange={e => onChange(e.target.value, PLACES[e.target.value]?.[0] ?? '')} aria-label="Governorate" searchable className={inputCls}>
          <option value="">Choose governorate</option>
          {GOVERNORATES.map(g => <option key={g}>{g}</option>)}
        </Select>
      </Field>
      <Field label="Wilayat" required error={error}>
        <Select value={wilayat} onChange={e => onChange(gov || govOf(e.target.value), e.target.value)} aria-label="Wilayat" searchable disabled={!gov} className={inputCls}>
          <option value="">{gov ? 'Choose wilayat' : 'Choose governorate first'}</option>
          {(PLACES[gov] ?? []).map(w => <option key={w}>{w}</option>)}
        </Select>
      </Field>
    </>
  )
}

