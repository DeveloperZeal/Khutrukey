export const CATEGORIES = [
  'POS Terminals',
  'Scanners',
  'Printers',
  'Readers',
  'Ledgers',
  'Handhelds',
  'Accessories',
  'Consumables',
]

// Mirrors the inventory table: id, name, code, price, cost_price, stock, restock_level
export const initialInventory = [
  { id: 1, name: 'POS Terminal v2', code: 'KHT-POS-02', price: 21000, costPrice: 12000, stock: 420, restockLevel: 60 },
  { id: 2, name: 'Barcode Scanner Wireless', code: 'KHT-BSC-04', price: 8900, costPrice: 4500, stock: 12, restockLevel: 25 },
  { id: 3, name: 'Receipt Printer Thermal', code: 'KHT-PRN-11', price: 12500, costPrice: 6800, stock: 280, restockLevel: 40 },
  { id: 4, name: 'RFID Card Reader', code: 'KHT-RFID-09', price: 4800, costPrice: 2200, stock: 85, restockLevel: 20 },
  { id: 5, name: 'Khutrukey Ledger Mini', code: 'KHT-LDG-05', price: 16000, costPrice: 8500, stock: 310, restockLevel: 50 },
  { id: 6, name: 'Handheld Inventory PDA', code: 'KHT-PDA-02', price: 19500, costPrice: 11000, stock: 18, restockLevel: 25 },
  { id: 7, name: 'Biometric Scanner Pro', code: 'KHT-BIO-07', price: 24000, costPrice: 13500, stock: 140, restockLevel: 30 },
  { id: 8, name: 'Cash Drawer Pro', code: 'KHT-CD-12', price: 9500, costPrice: 5200, stock: 0, restockLevel: 15 },
  { id: 9, name: 'Thermal Label Roll Pack', code: 'KHT-LBL-21', price: 900, costPrice: 450, stock: 64, restockLevel: 80 },
]
