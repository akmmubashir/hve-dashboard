import React, { useState } from 'react'
import { TriangleAlert, CircleCheck } from 'lucide-react'
import { Modal, Button } from './ui'

export type ConfirmOpts = {
  title: string
  /** What will happen, in a sentence or two. */
  text?: React.ReactNode
  confirmLabel?: string
  tone?: 'primary' | 'danger'
  onConfirm: () => void
}

/** A "are you sure" step for decisions that are hard to take back: approvals, rejections, ticking work as done, deleting. */
export function ConfirmModal({ opts, onClose }: { opts: ConfirmOpts | null; onClose: () => void }) {
  const danger = opts?.tone === 'danger'
  return (
    <Modal open={!!opts} onClose={onClose} title={opts?.title ?? ''} width={440}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant={danger ? 'danger' : 'primary'} onClick={() => { const f = opts?.onConfirm; onClose(); f?.() }}>{opts?.confirmLabel ?? 'Confirm'}</Button></>}>
      <div className="flex gap-3">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${danger ? 'bg-alert-tint text-alert' : 'bg-primary-tint text-primary'}`}>{danger ? <TriangleAlert className="h-5 w-5" /> : <CircleCheck className="h-5 w-5" />}</span>
        <div className="min-w-0 text-[14px] text-muted">{opts?.text ?? 'This is recorded against your name.'}</div>
      </div>
    </Modal>
  )
}

/** `ask({ ... })` opens the confirmation; render `node` once inside the screen. */
export function useConfirm() {
  const [opts, setOpts] = useState<ConfirmOpts | null>(null)
  return { ask: (o: ConfirmOpts) => setOpts(o), node: <ConfirmModal opts={opts} onClose={() => setOpts(null)} /> }
}
