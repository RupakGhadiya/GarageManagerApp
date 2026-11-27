/**
 * Demo data. Dates are relative to "now" so the app always looks current.
 * Call buildSeed() to get a fresh copy (used on first launch and on reset).
 */
import { addDays, dayKey, daysAgo, daysFromNow, fyLabel, monthKey } from '@/lib/date'
import { DEFAULT_TEMPLATES } from '@/domain/messages'
import { daysOfMonth, isWeeklyOff } from '@/domain/staff'
import type { AppData, Attendance, Job, Settings } from '@/domain/types'

export const defaultSettings = (): Settings => ({
  garageName: 'Anugrah Automobile',
  phone: '9822012345',
  gstin: '27ABCDE1234F1Z5',
  address: 'Shop 4, Paud Road, Kothrud, Pune 411038',
  upiId: 'anugrah@upi',
  invoicePrefix: 'INV',
  nextInvoiceNo: 319,
  nextEstimateNo: 155,
  nextJobNo: 1043,
  nextCounterNo: 41,
  defaultGstRate: 18,
  terms: 'Thank you for your visit. Warranty on parts as per manufacturer.',
  showUpiQr: true,
  showSignature: false,
  reminders: { service: true, due: true, insurance: true, lowStock: true },
  language: 'en',
  autoBackup: true,
  openingCash: 4500,
  savedLabourRates: [
    { name: 'General service', amount: 1200 },
    { name: 'Wheel alignment', amount: 500 },
    { name: 'AC gas refill + leak test', amount: 800 },
    { name: 'Brake pad change', amount: 450 },
    { name: 'Clutch overhaul', amount: 2200 },
    { name: 'Car wash', amount: 300 },
    { name: 'Battery change', amount: 150 },
    { name: 'Suspension work', amount: 1500 },
  ],
  templates: { ...DEFAULT_TEMPLATES },
})

export const buildSeed = (): AppData => {
  const fy = fyLabel()
  const inv = (n: number) => `INV/${fy}/${String(n).padStart(4, '0')}`
  const est = (n: number) => `EST/${fy}/${String(n).padStart(4, '0')}`

  const customers: AppData['customers'] = [
    { id: 'c1', name: 'Rajesh Patil', mobile: '9822045127', whatsappSame: true, address: 'Flat 12, Shivneri Apts, Kothrud', city: 'Pune', pin: '411038', createdAt: daysAgo(1400) },
    { id: 'c2', name: 'Anita Deshmukh', mobile: '9890112233', whatsappSame: true, address: 'B-4, Sai Park, Baner', city: 'Pune', pin: '411045', createdAt: daysAgo(600) },
    { id: 'c3', name: 'Suresh Kulkarni', mobile: '9765432109', whatsappSame: true, address: 'Lane 3, Karve Nagar', city: 'Pune', pin: '411052', gstin: '', createdAt: daysAgo(900) },
    { id: 'c4', name: 'Priya Nair', mobile: '9011223344', whatsappSame: true, address: 'Kumar Pacific, Shankarshet Rd', city: 'Pune', pin: '411037', createdAt: daysAgo(800) },
  ]

  const cars: AppData['cars'] = [
    { id: 'v1', customerId: 'c1', number: 'MH 12 KT 4521', make: 'Maruti', model: 'Swift', variant: 'VXi', year: 2019, fuel: 'Petrol', colour: 'Red', km: 48230, chassisNo: 'MA3EUA61S00K45210', engineNo: 'K12MN4402196', oilGrade: '5W-30 · 3.5 L', tyreSize: '185/65 R15', insuranceExpiry: daysFromNow(108), pucExpiry: daysFromNow(24), createdAt: daysAgo(1400) },
    { id: 'v2', customerId: 'c1', number: 'MH 12 HC 3108', make: 'Honda', model: 'City', variant: 'ZX', year: 2016, fuel: 'Diesel', colour: 'White', km: 112400, insuranceExpiry: daysFromNow(200), pucExpiry: daysFromNow(90), createdAt: daysAgo(700) },
    { id: 'v3', customerId: 'c2', number: 'MH 14 GH 0917', make: 'Hyundai', model: 'Creta', variant: 'SX', year: 2021, fuel: 'Diesel', colour: 'Grey', km: 36500, oilGrade: '5W-30 · 5.5 L', tyreSize: '215/60 R17', insuranceExpiry: daysFromNow(15), pucExpiry: daysFromNow(140), createdAt: daysAgo(600) },
    { id: 'v4', customerId: 'c3', number: 'MH 12 RS 7788', make: 'Toyota', model: 'Innova Crysta', variant: '2.4 GX', year: 2020, fuel: 'Diesel', colour: 'Silver', km: 92300, insuranceExpiry: daysFromNow(160), pucExpiry: daysFromNow(60), createdAt: daysAgo(900) },
    { id: 'v5', customerId: 'c4', number: 'MH 12 PQ 1204', make: 'Hyundai', model: 'i20', variant: 'Asta', year: 2018, fuel: 'Petrol', colour: 'Blue', km: 51200, insuranceExpiry: daysFromNow(45), pucExpiry: daysAgo(10), createdAt: daysAgo(800) },
  ]

  const staff: AppData['staff'] = [
    { id: 's1', name: 'Ramesh More', mobile: '9766320418', role: 'Head mechanic', salaryType: 'monthly', salary: 22000, joinedAt: daysAgo(2000), weeklyOff: 'Sunday', active: true },
    { id: 's2', name: 'Sunil Gaikwad', mobile: '9881122334', role: 'Mechanic', salaryType: 'monthly', salary: 16000, joinedAt: daysAgo(1200), weeklyOff: 'Sunday', active: true },
    { id: 's3', name: 'Farhan Sayyed', mobile: '9922334455', role: 'Electrician', salaryType: 'monthly', salary: 14000, joinedAt: daysAgo(900), weeklyOff: 'Sunday', active: true },
    { id: 's4', name: 'Akash Kamble', mobile: '9850011223', role: 'Helper', salaryType: 'daily', salary: 450, joinedAt: daysAgo(300), weeklyOff: 'Sunday', active: true },
  ]

  const suppliers: AppData['suppliers'] = [
    { id: 'sp1', name: 'Shree Auto Parts', person: 'Mahesh Jain', mobile: '9422011873', gstin: '27AAACS1234B1Z2', address: 'Budhwar Peth, Pune', kinds: ['Spare parts', 'Filters'], creditDays: 30, openingBalance: 0, createdAt: daysAgo(1200) },
    { id: 'sp2', name: 'Pune Lubricants', person: 'Amit Shah', mobile: '9850032214', address: 'Bhosari MIDC, Pune', kinds: ['Oils & lubricants'], creditDays: 15, openingBalance: 0, createdAt: daysAgo(1100) },
    { id: 'sp3', name: 'Mahalaxmi Spares', person: 'Vinod Kale', mobile: '9011077452', address: 'Hadapsar, Pune', kinds: ['Spare parts', 'Filters'], creditDays: 15, openingBalance: 0, createdAt: daysAgo(800) },
  ]

  const parts: AppData['parts'] = [
    { id: 'p1', name: 'Engine oil 5W-30 (1 L)', code: 'EO-530-1L', unit: 'Litre', category: 'Oils', brand: 'Castrol', buy: 380, sell: 471, gstRate: 18, hsn: '2710', qty: 6, min: 10, rack: 'Rack A2', fits: 'Swift, Baleno, Dzire, i20', supplierId: 'sp2', createdAt: daysAgo(900) },
    { id: 'p2', name: 'Coolant (1 L)', code: 'CL-G12-1L', unit: 'Litre', category: 'Oils', buy: 210, sell: 290, gstRate: 18, hsn: '3820', qty: 1, min: 6, rack: 'Rack A4', fits: 'All cars', supplierId: 'sp2', createdAt: daysAgo(900) },
    { id: 'p3', name: 'Oil filter – Swift', code: 'OF-MS-16510', unit: 'Piece', category: 'Filters', buy: 190, sell: 280, gstRate: 18, hsn: '8421', qty: 3, min: 5, rack: 'Bin C1', fits: 'Swift, Dzire', supplierId: 'sp1', createdAt: daysAgo(900) },
    { id: 'p4', name: 'Brake pads – Swift front', code: 'BP-MS-55810', unit: 'Set', category: 'Brakes', buy: 1100, sell: 1450, gstRate: 28, hsn: '8708', qty: 5, min: 4, rack: 'Bin D2', fits: 'Swift, Dzire', supplierId: 'sp3', createdAt: daysAgo(800) },
    { id: 'p5', name: 'Air filter – Swift', code: 'AF-MS-13780', unit: 'Piece', category: 'Filters', buy: 240, sell: 350, gstRate: 18, hsn: '8421', qty: 13, min: 5, rack: 'Bin C4', fits: 'Swift', supplierId: 'sp3', createdAt: daysAgo(800) },
    { id: 'p6', name: 'Wiper blade 22″', code: 'WB-22', unit: 'Piece', category: 'Body', buy: 160, sell: 260, gstRate: 18, hsn: '8512', qty: 20, min: 8, rack: 'Rack E1', fits: 'Most hatchbacks', supplierId: 'sp1', createdAt: daysAgo(700) },
    { id: 'p7', name: 'Brake pads – Creta front', code: 'BP-HC-58101', unit: 'Set', category: 'Brakes', buy: 1850, sell: 2450, gstRate: 28, hsn: '8708', qty: 2, min: 4, rack: 'Bin D3', fits: 'Creta, Seltos', supplierId: 'sp1', createdAt: daysAgo(700) },
  ]

  const base = { waitingParts: false, notes: '', photos: [], gstRate: 18 } satisfies Partial<Job>
  const jobs: Job[] = [
    {
      ...base, id: 'j1', number: 'JC-1042', customerId: 'c1', carId: 'v1', stage: 'working', kmIn: 48230, fuel: '½',
      promisedAt: daysFromNow(1, 18), complaints: ['Brake noise', 'AC not cooling', 'General service'], mechanicId: 's1',
      notes: 'Rear tyres at 30%. Suggest replacing within 5,000 km.', gst: true, estimateNumber: est(154), createdAt: daysAgo(0, 9, 40),
      labour: [
        { id: 'l1', name: 'General service', mechanicId: 's1', hours: 2.5, amount: 1200, done: true },
        { id: 'l2', name: 'Front brake pad replacement', mechanicId: 's2', hours: 1, amount: 450, done: true },
        { id: 'l3', name: 'AC gas refill + leak test', mechanicId: 's3', amount: 800, done: false },
      ],
      parts: [
        { id: 'jp1', partId: 'p1', name: 'Engine oil 5W-30 (1 L)', unit: 'Litre', qty: 3.5, rate: 471 },
        { id: 'jp2', partId: 'p3', name: 'Oil filter – Swift', unit: 'Piece', qty: 1, rate: 280 },
        { id: 'jp3', partId: 'p4', name: 'Brake pads – Swift front', unit: 'Set', qty: 1, rate: 1450 },
        { id: 'jp4', name: 'AC gas R134a (g)', unit: 'g', qty: 450, rate: 2 },
        { id: 'jp5', partId: 'p5', name: 'Air filter – Swift', unit: 'Piece', qty: 1, rate: 350 },
      ],
    },
    {
      ...base, id: 'j2', number: 'JC-1041', customerId: 'c2', carId: 'v3', stage: 'working', waitingParts: true, kmIn: 36500, fuel: '¾',
      promisedAt: daysFromNow(2, 17), complaints: ['Brake noise', 'Wheel alignment'], mechanicId: 's2', gst: true,
      notes: 'Front pads not in stock — ordered from Shree Auto Parts.', estimateNumber: est(153), createdAt: daysAgo(2, 11, 15),
      labour: [
        { id: 'l4', name: 'Brake pad change', mechanicId: 's2', hours: 1, amount: 450, done: false },
        { id: 'l5', name: 'Wheel alignment', mechanicId: 's2', hours: 0.5, amount: 500, done: true },
      ],
      parts: [],
    },
    {
      ...base, id: 'j3', number: 'JC-1040', customerId: 'c3', carId: 'v4', stage: 'ready', kmIn: 92300, fuel: '¼',
      promisedAt: daysAgo(0, 18), complaints: ['General service', 'Suspension noise'], mechanicId: 's1', gst: false,
      estimateNumber: est(152), createdAt: daysAgo(1, 10, 0), invoice: { number: inv(318), date: daysAgo(0, 16, 0) },
      labour: [
        { id: 'l6', name: 'General service', mechanicId: 's1', hours: 3, amount: 1500, done: true },
        { id: 'l7', name: 'Suspension work', mechanicId: 's1', hours: 4, amount: 1500, done: true },
      ],
      parts: [
        { id: 'jp6', partId: 'p1', name: 'Engine oil 5W-30 (1 L)', unit: 'Litre', qty: 7, rate: 471 },
        { id: 'jp7', name: 'Front shock absorber (pair)', unit: 'Set', qty: 1, rate: 6800 },
        { id: 'jp8', partId: 'p2', name: 'Coolant (1 L)', unit: 'Litre', qty: 2, rate: 290 },
      ],
    },
    {
      ...base, id: 'j4', number: 'JC-0998', customerId: 'c2', carId: 'v3', stage: 'delivered', kmIn: 35100, fuel: '½',
      complaints: ['Denting / painting'], mechanicId: 's1', gst: false, estimateNumber: est(131), createdAt: daysAgo(19, 10),
      deliveredAt: daysAgo(18, 17), invoice: { number: inv(301), date: daysAgo(18, 16) },
      labour: [{ id: 'l8', name: 'Denting & painting – rear bumper', mechanicId: 's1', amount: 6500, done: true }],
      parts: [{ id: 'jp9', name: 'Bumper clip set', unit: 'Set', qty: 2, rate: 150 }],
    },
    {
      ...base, id: 'j5', number: 'JC-0911', customerId: 'c1', carId: 'v1', stage: 'delivered', kmIn: 43880, fuel: '½',
      complaints: ['Clutch hard'], mechanicId: 's1', gst: false, estimateNumber: est(88), createdAt: daysAgo(167, 10),
      deliveredAt: daysAgo(167, 18), invoice: { number: inv(102), date: daysAgo(167, 17) },
      notes: 'Clutch slipping on slopes, hard pedal.',
      labour: [{ id: 'l9', name: 'Clutch overhaul', mechanicId: 's1', hours: 5, amount: 2200, done: true }],
      parts: [
        { id: 'jp10', name: 'Clutch plate set', unit: 'Set', qty: 1, rate: 3650 },
        { id: 'jp11', name: 'Release bearing', unit: 'Piece', qty: 1, rate: 650 },
        { id: 'jp12', name: 'Gear oil (1 L)', unit: 'Litre', qty: 1, rate: 400 },
      ],
    },
    {
      ...base, id: 'j6', number: 'JC-0788', customerId: 'c4', carId: 'v5', stage: 'delivered', kmIn: 51200, fuel: '¾',
      complaints: ['General service'], mechanicId: 's2', gst: false, estimateNumber: est(40), createdAt: daysAgo(205, 10),
      deliveredAt: daysAgo(205, 18), invoice: { number: inv(41), date: daysAgo(205, 17) },
      labour: [{ id: 'l10', name: 'General service', mechanicId: 's2', hours: 2, amount: 1200, done: true }],
      parts: [
        { id: 'jp13', name: 'Engine oil 5W-30 (1 L)', unit: 'Litre', qty: 3.5, rate: 450 },
        { id: 'jp14', name: 'Oil filter – i20', unit: 'Piece', qty: 1, rate: 300 },
        { id: 'jp15', name: 'Air filter – i20', unit: 'Piece', qty: 1, rate: 350 },
      ],
    },
  ]

  // Past delivered + paid jobs so the P&L, charts and service history look lived-in.
  type Tpl = { name: string; labour: [string, number][]; parts: [string, number, number][]; gst: boolean; complaint: string }
  const TPL: Record<'accident' | 'engine' | 'clutch', Tpl> = {
    accident: { name: 'Accident repair', complaint: 'Denting / painting', gst: true, labour: [['Accident repair – bumper & bonnet', 24000]], parts: [['Bonnet panel', 1, 14500], ['Paint & consumables', 1, 6500]] },
    engine: { name: 'Engine overhaul', complaint: 'Engine noise', gst: false, labour: [['Engine overhaul', 15000]], parts: [['Piston ring set', 1, 6800], ['Gasket kit', 1, 3200], ['Engine oil 5W-30 (1 L)', 4, 471]] },
    clutch: { name: 'Clutch & suspension', complaint: 'Clutch hard', gst: false, labour: [['Clutch overhaul', 2200], ['Suspension work', 1500]], parts: [['Clutch plate set', 1, 3650], ['Shock absorber (pair)', 1, 6800]] },
  }
  const history: [keyof typeof TPL, string, string, number, number][] = [
    // template, carId, customerId, days ago, job no.
    ['accident', 'v4', 'c3', 4, 1039],
    ['accident', 'v2', 'c1', 9, 1038],
    ['engine', 'v3', 'c2', 13, 1037],
    ['clutch', 'v4', 'c3', 38, 976],
    ['engine', 'v2', 'c1', 66, 960],
    ['accident', 'v3', 'c2', 97, 945],
    ['clutch', 'v1', 'c1', 128, 930],
    ['engine', 'v4', 'c3', 152, 918],
  ]
  history.forEach(([t, carId, customerId, ago, no], i) => {
    const tpl = TPL[t]
    const car = cars.find((c) => c.id === carId)!
    jobs.push({
      ...base, id: 'h' + i, number: `JC-${String(no).padStart(4, '0')}`, customerId, carId, stage: 'delivered', kmIn: car.km - 900 * (i + 1), fuel: '½',
      complaints: [tpl.complaint], mechanicId: i % 2 ? 's2' : 's1', gst: tpl.gst, estimateNumber: est(140 - i * 7), createdAt: daysAgo(ago + 1, 10),
      deliveredAt: daysAgo(ago, 18), invoice: { number: inv(310 - i * 12), date: daysAgo(ago, 17) },
      labour: tpl.labour.map(([name, amount], k) => ({ id: `hl${i}${k}`, name, mechanicId: 's1', amount, done: true })),
      parts: tpl.parts.map(([name, qty, rate], k) => ({ id: `hp${i}${k}`, name, unit: 'Piece', qty, rate })),
    })
  })

  const payments: AppData['payments'] = [
    ...history.map(([, , customerId, ago], i) => {
      const j = jobs.find((x) => x.id === 'h' + i)!
      const sub = j.labour.reduce((s, l) => s + l.amount, 0) + j.parts.reduce((s, p) => s + p.qty * p.rate, 0)
      return { id: 'hp' + i, customerId, jobId: j.id, amount: Math.round(j.gst ? sub * 1.18 : sub), mode: (i % 3 === 0 ? 'cash' : 'upi') as 'cash' | 'upi', kind: 'payment' as const, date: daysAgo(ago, 18) }
    }),
    { id: 'py1', customerId: 'c1', jobId: 'j1', amount: 2000, mode: 'upi', ref: '4471', kind: 'advance', date: daysAgo(0, 9, 50) },
    { id: 'py2', customerId: 'c2', jobId: 'j4', amount: 3000, mode: 'cash', kind: 'payment', date: daysAgo(18, 17) },
    { id: 'py3', customerId: 'c1', jobId: 'j5', amount: 6900, mode: 'cash', kind: 'payment', date: daysAgo(167, 18) },
    { id: 'py4', customerId: 'c4', jobId: 'j6', amount: 3425, mode: 'upi', kind: 'payment', date: daysAgo(205, 18) },
  ]

  const purchases: AppData['purchases'] = [
    { id: 'pu1', supplierId: 'sp2', billNo: 'PL/2291', date: daysAgo(18), items: [{ partId: 'p1', qty: 20, rate: 380 }], gstRate: 18, total: 8968, dueDate: daysAgo(3) },
    { id: 'pu2', supplierId: 'sp1', billNo: 'SAP/884', date: daysAgo(26), items: [{ partId: 'p3', qty: 10, rate: 190 }, { partId: 'p6', qty: 10, rate: 160 }, { partId: 'p7', qty: 2, rate: 1850 }], gstRate: 18, total: 8496, dueDate: daysFromNow(4) },
    { id: 'pu3', supplierId: 'sp3', billNo: 'MS/120', date: daysAgo(25), items: [{ partId: 'p4', qty: 6, rate: 1100 }, { partId: 'p5', qty: 10, rate: 240 }], gstRate: 18, total: 10620, dueDate: daysAgo(10) },
  ]
  const supplierPayments: AppData['supplierPayments'] = [
    { id: 'spy1', supplierId: 'sp2', amount: 5000, mode: 'upi', ref: '8812', allocations: [{ purchaseId: 'pu1', amount: 5000 }], date: daysAgo(12, 12) },
    { id: 'spy2', supplierId: 'sp3', amount: 10620, mode: 'bank', allocations: [{ purchaseId: 'pu3', amount: 10620 }], date: daysAgo(11, 15) },
  ]

  const stockMoves: AppData['stockMoves'] = [
    { id: 'm1', partId: 'p1', qty: 20, type: 'purchase', refId: 'pu1', note: 'Bought · Pune Lubricants · PL/2291', date: daysAgo(18) },
    { id: 'm2', partId: 'p1', qty: -7, type: 'job', refId: 'j3', note: 'Used · JC-1040 Innova Crysta', date: daysAgo(1, 12) },
    { id: 'm3', partId: 'p1', qty: -3.5, type: 'job', refId: 'j1', note: 'Used · JC-1042 Swift', date: daysAgo(0, 10) },
    { id: 'm4', partId: 'p3', qty: -1, type: 'job', refId: 'j1', note: 'Used · JC-1042 Swift', date: daysAgo(0, 10) },
    { id: 'm5', partId: 'p4', qty: -1, type: 'job', refId: 'j1', note: 'Used · JC-1042 Swift', date: daysAgo(0, 10) },
    { id: 'm6', partId: 'p5', qty: -1, type: 'job', refId: 'j1', note: 'Used · JC-1042 Swift', date: daysAgo(0, 10) },
    { id: 'm7', partId: 'p2', qty: -2, type: 'job', refId: 'j3', note: 'Used · JC-1040 Innova Crysta', date: daysAgo(1, 12) },
    { id: 'm8', partId: 'p6', qty: -2, type: 'counter', refId: 'cs1', note: 'Counter sale · Cash', date: daysAgo(0, 13, 15) },
    { id: 'm9', partId: 'p4', qty: 6, type: 'purchase', refId: 'pu3', note: 'Bought · Mahalaxmi Spares · MS/120', date: daysAgo(25) },
    { id: 'm10', partId: 'p7', qty: 2, type: 'purchase', refId: 'pu2', note: 'Bought · Shree Auto Parts · SAP/884', date: daysAgo(26) },
  ]

  const counterSales: AppData['counterSales'] = [
    { id: 'cs1', number: 'CS-0040', items: [{ partId: 'p6', name: 'Wiper blade 22″', qty: 2, rate: 260 }], gst: false, total: 520, mode: 'cash', date: daysAgo(0, 13, 15) },
  ]

  const entries: AppData['entries'] = [
    { id: 'e1', kind: 'expense', amount: 320, category: 'Tea & snacks', channel: 'cash', note: '', date: daysAgo(0, 16, 30), repeatMonthly: false },
    { id: 'e2', kind: 'expense', amount: 2800, category: 'Electricity', channel: 'online', note: 'MSEB bill', date: daysAgo(0, 17, 5), repeatMonthly: false },
    { id: 'e3', kind: 'expense', amount: 18000, category: 'Rent', channel: 'online', note: 'Shop rent', date: daysAgo(20, 11), repeatMonthly: true },
    { id: 'e4', kind: 'income', amount: 1500, category: 'Scrap sale', channel: 'cash', note: 'Old battery scrap', date: daysAgo(3, 15), repeatMonthly: false },
    ...[1, 2, 3, 4, 5].map((m) => ({ id: 'rent' + m, kind: 'expense' as const, amount: 18000, category: 'Rent', channel: 'online' as const, note: 'Shop rent', date: daysAgo(20 + 30 * m, 11), repeatMonthly: false })),
  ]

  // Attendance for this month up to today.
  const attendance: Attendance = {}
  const today = dayKey()
  const thisMonth = monthKey()
  daysOfMonth(thisMonth)
    .filter((d) => d <= today)
    .forEach((d, i) => {
      const day: Record<string, 'p' | 'h' | 'a'> = {}
      for (const s of staff) {
        if (isWeeklyOff(s, d)) continue
        let m: 'p' | 'h' | 'a' = 'p'
        if (s.id === 's1' && (i === 11 || i === 18)) m = 'h'
        if (s.id === 's2' && i === 7) m = 'a'
        if (s.id === 's4' && (i % 6 === 2 || d === today)) m = 'a'
        day[s.id] = m
      }
      attendance[d] = day
    })

  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1, 10)
  const prevMonth = monthKey(addDays(monthStart, -1))
  const staffPayments: AppData['staffPayments'] = [
    ...staff.map((s, i) => ({
      id: 'sal' + i,
      staffId: s.id,
      kind: 'salary' as const,
      amount: s.salaryType === 'monthly' ? s.salary : s.salary * 24,
      channel: (i % 2 ? 'online' : 'cash') as 'cash' | 'online',
      note: 'Salary',
      month: prevMonth,
      date: monthStart.toISOString(),
    })),
    { id: 'adv1', staffId: 's1', kind: 'advance', amount: 1500, channel: 'cash', note: 'Advance', month: thisMonth, date: daysAgo(Math.min(16, new Date().getDate() - 1), 12) },
    { id: 'adv2', staffId: 's1', kind: 'advance', amount: 1500, channel: 'cash', note: 'Advance', month: thisMonth, date: daysAgo(Math.min(6, new Date().getDate() - 1), 12) },
    { id: 'adv3', staffId: 's2', kind: 'advance', amount: 2000, channel: 'online', note: 'Advance', month: thisMonth, date: daysAgo(Math.min(10, new Date().getDate() - 1), 12) },
  ]

  return {
    customers,
    cars,
    jobs,
    payments,
    parts,
    stockMoves,
    suppliers,
    purchases,
    supplierPayments,
    counterSales,
    entries,
    staff,
    attendance,
    staffPayments,
    dayCloses: [{ day: dayKey(addDays(new Date(), -1)), openingCash: 4500, countedCash: 4500, closedAt: daysAgo(1, 20) }],
    settings: defaultSettings(),
    readAlerts: [],
  }
}
