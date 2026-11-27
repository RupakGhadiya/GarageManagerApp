import type { CustomerPayment, Job, JobStage } from './types'

const r2 = (n: number) => Math.round(n * 100) / 100

export const labourTotal = (job: Pick<Job, 'labour'>): number => r2(job.labour.reduce((s, l) => s + l.amount, 0))
export const partsTotal = (job: Pick<Job, 'parts'>): number => r2(job.parts.reduce((s, p) => s + p.qty * p.rate, 0))
export const subtotal = (job: Pick<Job, 'labour' | 'parts'>): number => r2(labourTotal(job) + partsTotal(job))

export interface BillBreakup {
  labour: number
  parts: number
  subtotal: number
  cgst: number
  sgst: number
  gstTotal: number
  total: number
}

/** Full bill maths. GST is split equally into CGST + SGST (intra-state). */
export const billBreakup = (job: Pick<Job, 'labour' | 'parts' | 'gst' | 'gstRate'>, gstOverride?: boolean): BillBreakup => {
  const gst = gstOverride ?? job.gst
  const sub = subtotal(job)
  const half = gst ? r2((sub * job.gstRate) / 200) : 0
  return {
    labour: labourTotal(job),
    parts: partsTotal(job),
    subtotal: sub,
    cgst: half,
    sgst: half,
    gstTotal: r2(half * 2),
    total: Math.round(sub + half * 2),
  }
}

export const jobTotal = (job: Job): number => billBreakup(job).total

export const jobPaid = (jobId: string, payments: CustomerPayment[]): number =>
  payments.filter((p) => p.jobId === jobId).reduce((s, p) => s + p.amount, 0)

export const jobAdvance = (jobId: string, payments: CustomerPayment[]): number =>
  payments.filter((p) => p.jobId === jobId && p.kind === 'advance').reduce((s, p) => s + p.amount, 0)

export const jobBalance = (job: Job, payments: CustomerPayment[]): number => Math.max(0, jobTotal(job) - jobPaid(job.id, payments))

/** Status shown on chips in lists. */
export type JobChip = 'work' | 'wait' | 'ready' | 'done'
export const jobChip = (job: Pick<Job, 'stage' | 'waitingParts'>): JobChip => {
  if (job.stage === 'delivered') return 'done'
  if (job.stage === 'ready') return 'ready'
  if (job.waitingParts) return 'wait'
  return 'work'
}
export const JOB_CHIP_LABEL: Record<JobChip, string> = {
  work: 'In progress',
  wait: 'Waiting parts',
  ready: 'Ready',
  done: 'Delivered',
}

export const isOpenJob = (job: Pick<Job, 'stage'>): boolean => job.stage !== 'delivered'

export const STAGE_ORDER: JobStage[] = ['received', 'inspected', 'working', 'ready', 'delivered']
