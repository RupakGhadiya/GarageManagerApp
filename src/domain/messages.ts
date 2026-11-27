import type { MessageKind } from './types'

export const DEFAULT_TEMPLATES: Record<MessageKind, string> = {
  invoice:
    'Namaste {name} ji,\nYour {car} ({plate}) bill {doc} is ready.\nTotal {total} · Paid {paid} · Balance {balance}.\nUPI: {upi}\n– {garage}',
  estimate: 'Namaste {name} ji,\nEstimate {doc} for your {car} ({plate}): {total}.\nReply YES to approve the work.\n– {garage}',
  due: 'Namaste {name} ji,\nA gentle reminder: {balance} is pending for your car service.\nUPI: {upi}\n– {garage}',
  ready: 'Namaste {name} ji,\nYour {car} ({plate}) is ready for pickup.\n– {garage}',
  jobOpened:
    'Namaste {name} ji,\nWe have received your {car} ({plate}). Job card {doc}.\nExpected delivery: {delivery}.\n– {garage}',
  receipt: 'Namaste {name} ji,\nReceived {amount} with thanks ({mode}).\nBalance now {balance}.\n– {garage}',
  callback:
    "Namaste {name} ji, it's been a while since your {car} was serviced at {garage}. Book this week and get a free car wash. Reply YES to book.",
  reorder: 'Hello {name},\nPlease send the following parts:\n{items}\n– {garage}',
}

export const MESSAGE_LABEL: Record<MessageKind, string> = {
  invoice: 'Invoice',
  estimate: 'Estimate',
  due: 'Payment reminder',
  ready: 'Car is ready',
  jobOpened: 'Job opened',
  receipt: 'Payment receipt',
  callback: 'Service reminder',
  reorder: 'Parts order',
}
