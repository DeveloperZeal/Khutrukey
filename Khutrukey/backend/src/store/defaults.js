// Starting inventory seeded into an empty database (PostgreSQL or local file).
export const DEFAULT_PRODUCTS = [
  { code: "KHT-POS-02", name: "POS Terminal v2", price: 21000, costPrice: 12000, stock: 420, restockLevel: 60 },
  { code: "KHT-BSC-04", name: "Barcode Scanner Wireless", price: 8900, costPrice: 4500, stock: 12, restockLevel: 25 },
  { code: "KHT-PRN-11", name: "Receipt Printer Thermal", price: 12500, costPrice: 6800, stock: 280, restockLevel: 40 },
  { code: "KHT-RFID-09", name: "RFID Card Reader", price: 4800, costPrice: 2200, stock: 85, restockLevel: 20 },
  { code: "KHT-LDG-05", name: "Khutrukey Ledger Mini", price: 16000, costPrice: 8500, stock: 310, restockLevel: 50 },
  { code: "KHT-PDA-02", name: "Handheld Inventory PDA", price: 19500, costPrice: 11000, stock: 18, restockLevel: 25 },
  { code: "KHT-BIO-07", name: "Biometric Scanner Pro", price: 24000, costPrice: 13500, stock: 140, restockLevel: 30 },
  { code: "KHT-CD-12", name: "Cash Drawer Pro", price: 9500, costPrice: 5200, stock: 0, restockLevel: 15 },
  { code: "KHT-LBL-21", name: "Thermal Label Roll Pack", price: 900, costPrice: 450, stock: 64, restockLevel: 80 },
];
