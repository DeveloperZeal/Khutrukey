import { initialInventory } from '../data/inventory'
import { initialTransactions } from '../data/transactions'
import { ApiError } from './http'

// Demo adapter — mirrors what the backend does, so swapping to the real API changes nothing in the UI.
// Demo mode only (VITE_API_URL empty): data lives in memory and resets on page refresh.

let inventory = initialInventory.map((item) => ({ ...item }))
let transactions = initialTransactions.map((tx) => ({ ...tx }))
let nextTx = 94823
let nextItemId = Math.max(0, ...inventory.map((item) => item.id)) + 1

const wait = (ms = 220) => new Promise((resolve) => setTimeout(resolve, ms))
const clone = (value) => JSON.parse(JSON.stringify(value))

export const mockApi = {
  async getInventory() {
    await wait()
    return clone(inventory)
  },
  async getTransactions() {
    await wait()
    return clone(transactions)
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
    inventory = [...inventory, item]
    return clone(item)
  },
  async updateHardware(id, patch) {
    await wait()
    if (patch.code && inventory.some((entry) => entry.id !== id && entry.code.toLowerCase() === patch.code.toLowerCase())) {
      throw new ApiError(`Code ${patch.code} already exists.`, 409)
    }
    inventory = inventory.map((entry) => (entry.id === id ? { ...entry, ...patch, id: entry.id } : entry))
    return clone(inventory.find((entry) => entry.id === id))
  },
  async deleteHardware(id) {
    await wait()
    inventory = inventory.filter((entry) => entry.id !== id)
    return null
  },

  subscribe({ onOpen }) {
    onOpen?.('demo')
    return () => {}
  },
}
