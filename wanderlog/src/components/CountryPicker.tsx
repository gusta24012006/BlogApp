'use client'

import { useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { COUNTRIES } from '@/components/AddCountryModal'

type Country = { code: string; name: string }

interface Props {
  userId: string
  onPick: (country: Country) => void
  onCancel: () => void
}

// Primeiro passo de um blog novo criado pelo botão "+": escolher o país.
// Os países já visitados aparecem primeiro; escolher um país novo marca-o no globo.
export default function CountryPicker({ userId, onPick, onCancel }: Props) {
  const [visited, setVisited] = useState<Country[]>([])
  const [query, setQuery] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!userId) return
    supabase.from('countries_visited').select('country_code, country_name').eq('user_id', userId)
      .then(({ data }) => setVisited((data || []).map(c => ({ code: c.country_code, name: c.country_name }))))
  }, [userId])

  const visitedCodes = useMemo(() => new Set(visited.map(c => c.code)), [visited])
  const q = query.trim().toLowerCase()
  const match = (c: Country) => !q || c.name.toLowerCase().includes(q)
  const visitedList = visited.filter(match)
  const otherList = (COUNTRIES as Country[]).filter(c => !visitedCodes.has(c.code) && match(c))

  const pick = async (country: Country) => {
    if (!visitedCodes.has(country.code)) {
      setSaving(true)
      await supabase.from('countries_visited')
        .insert({ user_id: userId, country_code: country.code, country_name: country.name })
      setSaving(false)
    }
    onPick(country)
  }

  const flag = (code: string) => code.toUpperCase().replace(/./g, ch => String.fromCodePoint(ch.charCodeAt(0) + 127397))

  const row = (c: Country, isVisited: boolean) => (
    <button key={c.code} onClick={() => pick(c)} disabled={saving} style={{
      display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'left',
      padding: '10px 12px', borderRadius: 12, border: 'none', cursor: 'pointer',
      background: isVisited ? 'rgba(255,184,0,0.12)' : 'transparent',
      fontSize: 14, color: '#2A2520', fontFamily: 'system-ui, sans-serif',
    }}>
      <span style={{ fontSize: 18 }}>{flag(c.code)}</span>
      <span style={{ flex: 1 }}>{c.name}</span>
      {isVisited && <span style={{ fontSize: 11, color: '#8A6800' }}>visitado</span>}
    </button>
  )

  return (
    <div style={{ minHeight: '100vh', background: '#F5F0E8', display: 'flex', justifyContent: 'center', padding: '24px 16px' }}>
      <div style={{ width: '100%', maxWidth: 480, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={onCancel} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: '#8A7A65' }}>←</button>
          <h1 style={{ margin: 0, fontSize: 20, color: '#2A2520', fontFamily: 'Georgia, serif' }}>Sobre que país é o blog?</h1>
        </div>
        <input
          autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder="Procurar país..."
          style={{ padding: '12px 14px', borderRadius: 12, border: '1px solid rgba(184,168,152,0.4)', fontSize: 14, outline: 'none', background: '#fff' }}
        />
        <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
          {visitedList.map(c => row(c, true))}
          {visitedList.length > 0 && otherList.length > 0 && (
            <div style={{ height: 1, background: 'rgba(184,168,152,0.3)', margin: '8px 0' }} />
          )}
          {otherList.map(c => row(c, false))}
          {visitedList.length === 0 && otherList.length === 0 && (
            <div style={{ textAlign: 'center', color: '#8A7A65', fontSize: 13, padding: 24 }}>Nenhum país encontrado.</div>
          )}
        </div>
      </div>
    </div>
  )
}
