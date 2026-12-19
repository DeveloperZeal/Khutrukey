export function stockStatus(item) {
  if (item.stock <= 0) return 'out'
  if (item.stock <= item.restockLevel) return 'low'
  return 'in'
}

export const STOCK_LABEL = {
  in: 'In Stock',
  low: 'Low Stock',
  out: 'Out of Stock',
}
