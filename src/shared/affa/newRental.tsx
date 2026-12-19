import React from 'react'
import { FileSignature, Zap } from 'lucide-react'
import { Modal } from './ui'
import { useAffa } from './context'

/** The two kinds of rental enquiry: a formal contract (quote, approvals, contract) or a quick direct hire. */
export function NewRentalChooser({ open, onClose, title = 'New enquiry' }: { open: boolean; onClose: () => void; title?: string }) {
  const ctx = useAffa()
  return (
    <Modal open={open} onClose={onClose} title={title} sub="Both routes end in a contract record. Choose how this one starts." width={720}>
      <div className="grid gap-4 md:grid-cols-2">
        <button onClick={() => { onClose(); ctx.navigate('R13') }} className="flex flex-col rounded-[16px] border border-line p-5 text-start transition-colors hover:border-primary hover:bg-primary-tint/30">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-fleet-tint text-fleet"><FileSignature className="h-5 w-5" /></span>
          <p className="mt-4 text-[16px] font-semibold">Formal contract</p>
          <p className="mt-1 text-[14px] text-muted">Enquiry → quotation → approvals → contract. The vehicle is assigned only after the contract is created.</p>
          <span className="mt-auto pt-4 text-[12px] font-medium text-fleet">RM / GM / FM approvals per policy</span>
        </button>
        <button onClick={() => { onClose(); ctx.navigate('R16') }} className="flex flex-col rounded-[16px] border border-line p-5 text-start transition-colors hover:border-primary hover:bg-primary-tint/30">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-primary-tint text-primary"><Zap className="h-5 w-5" /></span>
          <p className="mt-4 text-[16px] font-semibold">Direct hire</p>
          <p className="mt-1 text-[14px] text-muted">Hourly or daily at standard rates, no enquiry approval. Exceptions still need approval.</p>
          <span className="mt-auto pt-4 text-[12px] font-medium text-primary">Up to 30 days · confirmed on the spot</span>
        </button>
      </div>
    </Modal>
  )
}
