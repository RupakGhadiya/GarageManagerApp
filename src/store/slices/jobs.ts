import { fyLabel, nowISO } from '@/lib/date'
import { uid } from '@/lib/id'
import type { CustomerPayment, FuelLevel, ID, Job, JobStage, LabourLine, PartLine, PayMode } from '@/domain/types'
import type { Slice } from '../types'

export interface NewJobInput {
  customerId: ID
  carId: ID
  kmIn: number
  fuel: FuelLevel
  promisedAt?: string
  complaints: string[]
  mechanicId?: ID
  photos: Job['photos']
  advance?: { amount: number; mode: PayMode; ref?: string }
}

export interface JobSlice {
  createJob: (input: NewJobInput) => Job
  updateJob: (id: ID, patch: Partial<Pick<Job, 'notes' | 'gst' | 'complaints' | 'waitingParts' | 'promisedAt' | 'mechanicId'>>) => void
  setStage: (id: ID, stage: JobStage) => void
  addLabour: (jobId: ID, line: Omit<LabourLine, 'id'>) => void
  toggleLabourDone: (jobId: ID, lineId: ID) => void
  removeLabour: (jobId: ID, lineId: ID) => void
  /** Adds a part to the job; store parts reduce stock. */
  addJobPart: (jobId: ID, line: Omit<PartLine, 'id'>) => void
  /** Removes a part line; store parts go back to stock. */
  removeJobPart: (jobId: ID, lineId: ID) => void
  /** Turns the estimate into an invoice (assigns the next invoice number). */
  finaliseInvoice: (jobId: ID) => string
  receivePayment: (input: Omit<CustomerPayment, 'id' | 'date'> & { date?: string }) => CustomerPayment
}

const docNo = (prefix: string, n: number) => `${prefix}/${fyLabel()}/${String(n).padStart(4, '0')}`

export const createJobSlice: Slice<JobSlice> = (set, get) => {
  const patchJob = (id: ID, fn: (j: Job) => Job) => set((s) => ({ jobs: s.jobs.map((j) => (j.id === id ? fn(j) : j)) }))

  return {
    createJob: (input) => {
      const { settings } = get()
      const job: Job = {
        id: uid(),
        number: `JC-${settings.nextJobNo}`,
        customerId: input.customerId,
        carId: input.carId,
        stage: 'received',
        waitingParts: false,
        kmIn: input.kmIn,
        fuel: input.fuel,
        promisedAt: input.promisedAt,
        complaints: input.complaints,
        mechanicId: input.mechanicId,
        notes: '',
        photos: input.photos,
        labour: [],
        parts: [],
        gst: true,
        gstRate: settings.defaultGstRate,
        estimateNumber: docNo('EST', settings.nextEstimateNo),
        createdAt: nowISO(),
      }
      set((s) => ({
        jobs: [job, ...s.jobs],
        cars: s.cars.map((c) => (c.id === input.carId ? { ...c, km: Math.max(c.km, input.kmIn) } : c)),
        settings: { ...s.settings, nextJobNo: s.settings.nextJobNo + 1, nextEstimateNo: s.settings.nextEstimateNo + 1 },
      }))
      if (input.advance && input.advance.amount > 0)
        get().receivePayment({ customerId: input.customerId, jobId: job.id, kind: 'advance', ...input.advance })
      return job
    },

    updateJob: (id, patch) => patchJob(id, (j) => ({ ...j, ...patch })),

    setStage: (id, stage) =>
      patchJob(id, (j) => ({
        ...j,
        stage,
        waitingParts: stage === 'ready' || stage === 'delivered' ? false : j.waitingParts,
        deliveredAt: stage === 'delivered' ? (j.deliveredAt ?? nowISO()) : undefined,
      })),

    addLabour: (jobId, line) => patchJob(jobId, (j) => ({ ...j, labour: [...j.labour, { ...line, id: uid() }] })),
    toggleLabourDone: (jobId, lineId) =>
      patchJob(jobId, (j) => ({ ...j, labour: j.labour.map((l) => (l.id === lineId ? { ...l, done: !l.done } : l)) })),
    removeLabour: (jobId, lineId) => patchJob(jobId, (j) => ({ ...j, labour: j.labour.filter((l) => l.id !== lineId) })),

    addJobPart: (jobId, line) => {
      const job = get().jobs.find((j) => j.id === jobId)
      if (!job) return
      const car = get().cars.find((c) => c.id === job.carId)
      const pl: PartLine = { ...line, id: uid() }
      set((s) => ({
        jobs: s.jobs.map((j) => (j.id === jobId ? { ...j, parts: [...j.parts, pl] } : j)),
        ...(line.partId
          ? {
              parts: s.parts.map((p) => (p.id === line.partId ? { ...p, qty: p.qty - line.qty } : p)),
              stockMoves: [
                { id: uid(), partId: line.partId, qty: -line.qty, type: 'job' as const, refId: jobId, note: `Used · ${job.number} ${car?.model ?? ''}`.trim(), date: nowISO() },
                ...s.stockMoves,
              ],
            }
          : {}),
      }))
    },

    removeJobPart: (jobId, lineId) => {
      const job = get().jobs.find((j) => j.id === jobId)
      const line = job?.parts.find((p) => p.id === lineId)
      if (!job || !line) return
      set((s) => ({
        jobs: s.jobs.map((j) => (j.id === jobId ? { ...j, parts: j.parts.filter((p) => p.id !== lineId) } : j)),
        ...(line.partId
          ? {
              parts: s.parts.map((p) => (p.id === line.partId ? { ...p, qty: p.qty + line.qty } : p)),
              stockMoves: [
                { id: uid(), partId: line.partId, qty: line.qty, type: 'adjust' as const, refId: jobId, note: `Returned · ${job.number}`, date: nowISO() },
                ...s.stockMoves,
              ],
            }
          : {}),
      }))
    },

    finaliseInvoice: (jobId) => {
      const job = get().jobs.find((j) => j.id === jobId)
      if (!job) return ''
      if (job.invoice) return job.invoice.number
      const number = docNo(get().settings.invoicePrefix, get().settings.nextInvoiceNo)
      set((s) => ({
        jobs: s.jobs.map((j) => (j.id === jobId ? { ...j, invoice: { number, date: nowISO() } } : j)),
        settings: { ...s.settings, nextInvoiceNo: s.settings.nextInvoiceNo + 1 },
      }))
      return number
    },

    receivePayment: (input) => {
      const p: CustomerPayment = { ...input, id: uid(), date: input.date ?? nowISO() }
      set((s) => ({ payments: [p, ...s.payments] }))
      return p
    },
  }
}
