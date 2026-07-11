/** Parse the single "Unit" field into DB quantity + unit label. */
export const parseUnitField = (raw: string): { quantity: number; unit: string | null } => {
  const trimmed = raw.trim()
  if (!trimmed) return { quantity: 1, unit: null }
  const asNumber = parseFloat(trimmed)
  if (!Number.isNaN(asNumber) && String(asNumber) === trimmed) {
    return { quantity: asNumber, unit: null }
  }
  return { quantity: 1, unit: trimmed }
}

/** Display value for the Unit input when loading an existing line item. */
export const formatUnitField = (unit: string | null, quantity: number): string => {
  if (unit) return unit
  if (quantity !== 1) return String(quantity)
  return ''
}

export const lineItemTotal = (unitField: string, unitPrice: string): number => {
  const { quantity } = parseUnitField(unitField)
  const price = parseFloat(unitPrice) || 0
  return quantity * price
}
