import { useCallback, useEffect, useState } from 'react'
import { useAuth } from './useAuth'
import { getProfile } from '../services/profile'
import { formatDate, DateFormatKey, isDateFormatKey } from '../utils/formatDate'

export function useDateFormat() {
  const { user } = useAuth()
  const [dateFormat, setDateFormat] = useState<DateFormatKey>('DD/MM/YYYY')

  useEffect(() => {
    if (!user) return
    getProfile(user.id).then(({ data }) => {
      const raw = data?.date_format
      if (raw && isDateFormatKey(raw)) setDateFormat(raw)
    })
  }, [user])

  const fmt = useCallback(
    (iso: string | null | undefined, empty = '—') => formatDate(iso, dateFormat, empty),
    [dateFormat],
  )

  return { dateFormat, formatDate: fmt }
}
