import { initialInventory } from '../data/inventory'
import { initialTransactions } from '../data/transactions'
import { ApiError } from './http'

// Demo adapter — mirrors what the backend must do, so swapping to the real API changes nothing in the UI.

const PROFILE_KEY = 'khutrukey.demo.profile'
const DEFAULT_PROFILE = {
  id: '3kLb5I...I0Kf',
  name: 'Adrian',
  email: 'adrian@khutrukey.com',
  phone: '+977 98XXXXXXXX',
  role: 'Owner',
  businessName: 'Khutrukey',
  panNumber: '',
  address: 'Pokhara, Gandaki Pradesh, Nepal',
}

let inventory = initialInventory.map((item) => ({ ...item }))
let transactions = initialTransactions.map((tx) => ({ ...tx }))
let nextTx = 94823
let nextItemId = Math.max(0, ...inventory.map((item) => item.id)) + 1

const wait = (ms = 220) => new Promise((resolve) => setTimeout(resolve, ms))
const clone = (value) => JSON.parse(JSON.stringify(value))

function loadProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_KEY)
    return raw ? { ...DEFAULT_PROFILE, ...JSON.parse(raw) } : { ...DEFAULT_PROFILE }
  } catch {
    return { ...DEFAULT_PROFILE }
  }
}

export const mockApi = {
  async getInventory() {
    await wait()
    return clone(inventory)
  },
  async getTransactions() {
    await wait()
    return clone(transactions)
  },
  async getProfile() {
    await wait(120)
    return loadProfile()
  },

  async createTransaction(draft) {
    await wait()
    const item = inventory.find((entry) => entry.id === draft.itemId) || null
    if (draft.type === 'SELL' && item && draft.qty > item.stock) {
      throw new ApiError(`Only ${item.stock} units of ${item.name} in stock.`, 422)
    }
    const total = draft.qty * draft.unitPrice
    const pnl =
      draft.type === 'SELL'
        ? (item ? (draft.unitPrice - item.costPrice) * draft.qty : total) - draft.fee - draft.discount
        : -(draft.fee + draft.discount)

    const tx = {
      id: `TX-${nextTx++}`,
      ...draft,
      item: item ? item.name : draft.itemName,
      sku: item ? item.code : 'CUSTOM',
      category: draft.category || '',
      icon: 'box',
      total,
      pnl,
      date: draft.date || new Date().toISOString(),
    }
    transactions = [tx, ...transactions]
    if (item) {
      inventory = inventory.map((entry) => {
        if (entry.id !== item.id) return entry
        const stock = Math.max(0, entry.stock + (draft.type === 'BUY' ? draft.qty : -draft.qty))
        return { ...entry, stock }
      })
    }
    return clone(tx)
  },

  async createHardware(draft) {
    await wait()
    if (inventory.some((entry) => entry.code.toLowerCase() === draft.code.toLowerCase())) {
      throw new ApiError(`Code ${draft.code} already exists.`, 409)
    }
    const item = { id: nextItemId++, ...draft }
    inventory = [item, ...inventory]
    return clone(item)
  },
  async updateHardware(id, patch) {
    await wait()
    inventory = inventory.map((entry) => (entry.id === id ? { ...entry, ...patch, id: entry.id } : entry))
    return clone(inventory.find((entry) => entry.id === id))
  },
  async deleteHardware(id) {
    await wait()
    inventory = inventory.filter((entry) => entry.id !== id)
    return null
  },

  async updateProfile(patch) {
    await wait()
    const next = { ...loadProfile(), ...patch }
    localStorage.setItem(PROFILE_KEY, JSON.stringify(next))
    return next
  },
  async changePassword({ currentPassword, newPassword }) {
    await wait()
    if (!currentPassword) throw new ApiError('Enter your current password.', 422)
    if (newPassword.length < 8) throw new ApiError('New password must be at least 8 characters.', 422)
    return null
  },

  subscribe({ onOpen }) {
    onOpen?.('demo')
    return () => {}
  },
}
