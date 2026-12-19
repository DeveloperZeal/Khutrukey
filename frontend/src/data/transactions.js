import { initialInventory } from './inventory'

const itemByCode = (code) => initialInventory.find((item) => item.code === code)

// Display-only metadata for demo transactions; inventory itself has no category/icon columns.
const META = {
  'KHT-POS-02': { category: 'POS Terminals', icon: 'monitor' },
  'KHT-BSC-04': { category: 'Scanners', icon: 'scan' },
  'KHT-PRN-11': { category: 'Printers', icon: 'printer' },
  'KHT-RFID-09': { category: 'Readers', icon: 'card' },
  'KHT-LDG-05': { category: 'Ledgers', icon: 'book' },
  'KHT-PDA-02': { category: 'Handhelds', icon: 'phone' },
  'KHT-BIO-07': { category: 'Scanners', icon: 'fingerprint' },
  'KHT-CD-12': { category: 'Accessories', icon: 'archive' },
  'KHT-LBL-21': { category: 'Consumables', icon: 'tag' },
}

function build({ id, type, code, qty, unitPrice, fee = 0, discount = 0, date, status = 'Completed', party, notes = '' }) {
  const item = itemByCode(code)
  const total = qty * unitPrice
  const pnl = type === 'SELL'
    ? (unitPrice - item.costPrice) * qty - fee - discount
    : -(fee + discount)

  return {
    id,
    type,
    itemId: item.id,
    item: item.name,
    sku: item.code,
    category: META[code]?.category || '',
    icon: META[code]?.icon || 'box',
    qty,
    unitPrice,
    fee,
    discount,
    total,
    pnl,
    date,
    status,
    party,
    notes,
  }
}

export const initialTransactions = [
  build({ id: 'TX-94822', type: 'SELL', code: 'KHT-POS-02', qty: 4, unitPrice: 21000, fee: 350, date: '2026-12-19T10:14:00', party: 'Himalayan Retail Mart', notes: 'Counter rollout — 4 branches' }),
  build({ id: 'TX-94821', type: 'BUY', code: 'KHT-POS-02', qty: 20, unitPrice: 12000, fee: 1200, date: '2026-12-19T09:02:00', status: 'Processing', party: 'Kathmandu POS Supplies', notes: 'Year-end restock batch' }),
  build({ id: 'TX-94820', type: 'SELL', code: 'KHT-BSC-04', qty: 6, unitPrice: 8900, fee: 200, date: '2026-12-18T16:30:00', party: 'Lalitpur Hardware Hub' }),
  build({ id: 'TX-94819', type: 'SELL', code: 'KHT-PRN-11', qty: 3, unitPrice: 12500, fee: 300, date: '2026-12-18T11:15:00', party: 'Pokhara Electronics' }),
  build({ id: 'TX-94818', type: 'SELL', code: 'KHT-LDG-05', qty: 5, unitPrice: 16000, fee: 400, date: '2026-12-17T14:22:00', party: 'Everest Mart Chain' }),
  build({ id: 'TX-94817', type: 'SELL', code: 'KHT-BIO-07', qty: 2, unitPrice: 24000, fee: 250, date: '2026-12-17T10:05:00', party: 'Bhaktapur Traders' }),
  build({ id: 'TX-94816', type: 'BUY', code: 'KHT-RFID-09', qty: 30, unitPrice: 2200, fee: 600, date: '2026-12-16T15:40:00', party: 'Kathmandu POS Supplies' }),
  build({ id: 'TX-94815', type: 'SELL', code: 'KHT-PDA-02', qty: 2, unitPrice: 19500, fee: 200, date: '2026-12-16T11:20:00', party: 'Himalayan Retail Mart' }),
  build({ id: 'TX-94814', type: 'SELL', code: 'KHT-RFID-09', qty: 12, unitPrice: 4800, fee: 150, date: '2026-12-15T13:05:00', party: 'Lalitpur Hardware Hub' }),
  build({ id: 'TX-94813', type: 'SELL', code: 'KHT-LBL-21', qty: 20, unitPrice: 900, fee: 100, date: '2026-12-14T10:45:00', party: 'Everest Mart Chain' }),
  build({ id: 'TX-94812', type: 'SELL', code: 'KHT-POS-02', qty: 2, unitPrice: 21000, fee: 200, date: '2026-12-12T16:10:00', status: 'Processing', party: 'Pokhara Electronics' }),
  build({ id: 'TX-94811', type: 'BUY', code: 'KHT-PRN-11', qty: 15, unitPrice: 6800, fee: 800, date: '2026-12-10T12:30:00', party: 'Kathmandu POS Supplies' }),
  build({ id: 'TX-94810', type: 'SELL', code: 'KHT-BSC-04', qty: 1, unitPrice: 8900, fee: 100, date: '2026-12-08T15:05:00', party: 'Bhaktapur Traders' }),
  build({ id: 'TX-94809', type: 'SELL', code: 'KHT-LDG-05', qty: 3, unitPrice: 16000, fee: 250, date: '2026-12-04T11:40:00', party: 'Himalayan Retail Mart' }),
  build({ id: 'TX-94808', type: 'BUY', code: 'KHT-BIO-07', qty: 10, unitPrice: 13500, fee: 900, date: '2026-11-29T14:15:00', party: 'Kathmandu POS Supplies' }),
  build({ id: 'TX-94807', type: 'SELL', code: 'KHT-PRN-11', qty: 1, unitPrice: 12500, fee: 120, date: '2026-11-27T10:20:00', party: 'Lalitpur Hardware Hub' }),
  build({ id: 'TX-94790', type: 'BUY', code: 'KHT-LBL-21', qty: 100, unitPrice: 450, fee: 500, date: '2026-10-21T09:35:00', party: 'Kathmandu POS Supplies' }),
]
