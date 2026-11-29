'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Navbar from '@/components/Navbar'

const FONTS = `@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');`

interface Notification {
  id: string
  type: 'follow' | 'like' | 'comment'
  read: boolean
  created_at: string
  actor_id: string
  post_id?: string
  profiles: { username: string; display_name: string; avatar_url?: string }
  posts?: { title: string; country_name: string; country_code: string }
}

type Section = { title: string; items: Notification[] }

const DAY = 24 * 60 * 60 * 1000

function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'agora'
  if (mins < 60) return `${mins} min`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} h`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} d`
  return new Date(date).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' })
}

const flag = (code?: string) =>
  code ? code.toUpperCase().replace(/./g, c => String.fromCodePoint(c.charCodeAt(0) + 127397)) : ''

const actionText = (type: Notification['type']) => {
  if (type === 'follow') return 'começou a seguir-te'
  if (type === 'like') return 'gostou do teu blog'
  return 'comentou o teu blog'
}

// Novas (por ler quando a página abriu) · Esta semana · Anteriores
function groupNotifications(list: Notification[]): Section[] {
  const now = Date.now()
  const fresh = list.filter(n => !n.read)
  const week = list.filter(n => n.read && now - new Date(n.created_at).getTime() < 7 * DAY)
  const older = list.filter(n => n.read && now - new Date(n.created_at).getTime() >= 7 * DAY)
  return [
    { title: 'Novas', items: fresh },
    { title: 'Esta semana', items: week },
    { title: 'Anteriores', items: older },
  ].filter(s => s.items.length > 0)
}

function TypeBadge({ type }: { type: Notification['type'] }) {
  const style = {
    follow: { bg: '#FFB800', icon: (
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#2A2520" strokeWidth="2.5" strokeLinecap="round">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
        <line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/>
      </svg>
    ) },
    like: { bg: '#E85D7A', icon: (
      <svg width="10" height="10" viewBox="0 0 24 24" fill="#fff" stroke="#fff" strokeWidth="1.5">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
      </svg>
    ) },
    comment: { bg: '#2A2520', icon: (
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#F5F0E8" strokeWidth="2.5" strokeLinecap="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
      </svg>
    ) },
  }[type]

  return (
    <div style={{
      position: 'absolute', right: -2, bottom: -2,
      width: 20, height: 20, borderRadius: '50%', background: style.bg,
      border: '2px solid #F5F0E8',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      {style.icon}
    </div>
  )
}

function NotificationRow({ n, isNew, onOpen }: { n: Notification; isNew: boolean; onOpen: () => void }) {
  const name = n.profiles?.display_name || n.profiles?.username || 'Alguém'

  return (
    <button onClick={onOpen} style={{
      display: 'flex', alignItems: 'center', gap: 14, width: '100%', textAlign: 'left',
      padding: '12px 14px', borderRadius: 16, border: 'none', cursor: 'pointer',
      background: isNew ? '#fff' : 'transparent',
      boxShadow: isNew ? '0 1px 3px rgba(42,37,32,0.06)' : 'none',
      fontFamily: 'inherit', transition: 'background 0.15s',
    }}
      onMouseEnter={e => { if (!isNew) e.currentTarget.style.background = 'rgba(42,37,32,0.04)' }}
      onMouseLeave={e => { if (!isNew) e.currentTarget.style.background = 'transparent' }}
    >
      {/* Avatar com o tipo de notificação */}
      <div style={{ position: 'relative', flexShrink: 0 }}>
        <div style={{
          width: 48, height: 48, borderRadius: '50%', overflow: 'hidden',
          background: 'radial-gradient(circle at 35% 30%, #E8C9A8, #8E6B4E)',
        }}>
          {n.profiles?.avatar_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={n.profiles.avatar_url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
          )}
        </div>
        <TypeBadge type={n.type} />
      </div>

      {/* Texto */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 14, color: '#2A2520', lineHeight: 1.4 }}>
          <span style={{ fontWeight: 600 }}>{name}</span>{' '}
          <span style={{ color: '#6B5D4A' }}>{actionText(n.type)}</span>
        </div>

        {n.type !== 'follow' && n.posts && (
          <div style={{
            marginTop: 6, display: 'inline-flex', alignItems: 'center', gap: 6, maxWidth: '100%', overflow: 'hidden',
            padding: '4px 10px', borderRadius: 100, background: 'rgba(42,37,32,0.06)',
            fontSize: 12, color: '#2A2520',
          }}>
            <span>{flag(n.posts.country_code)}</span>
            <span style={{ fontWeight: 500, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {n.posts.title}
            </span>
          </div>
        )}

        {n.type === 'follow' && (
          <div style={{ marginTop: 2, fontSize: 12, color: '#8A7A65' }}>@{n.profiles?.username}</div>
        )}
      </div>

      {/* Tempo + indicador de nova */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, flexShrink: 0 }}>
        <span style={{ fontSize: 12, color: '#B8A898' }}>{timeAgo(n.created_at)}</span>
        {isNew && <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#FFB800' }} />}
      </div>
    </button>
  )
}

export default function NotificationsPage() {
  const router = useRouter()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }

      const { data } = await supabase
        .from('notifications')
        .select('*, profiles!actor_id(username, display_name, avatar_url), posts(title, country_name, country_code)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50)

      // Guarda o estado "por ler" de quando a página abriu, para a secção "Novas"
      setNotifications(data || [])
      setLoading(false)

      await supabase.from('notifications').update({ read: true })
        .eq('user_id', user.id).eq('read', false)
    }
    load()
  }, [router])

  const open = (n: Notification) => {
    if (n.type === 'follow') router.push(`/user/${n.profiles?.username}`)
    else if (n.post_id) router.push(`/blog/${n.post_id}`)
  }

  const sections = groupNotifications(notifications)
  const newCount = notifications.filter(n => !n.read).length

  return (
    <div style={{ minHeight: '100vh', background: '#F5F0E8', fontFamily: "'DM Sans', system-ui, sans-serif", paddingBottom: 130 }}>
      <style>{FONTS}</style>

      {/* Cabeçalho */}
      <div style={{
        position: 'sticky', top: 0, zIndex: 10,
        background: 'rgba(245,240,232,0.95)', backdropFilter: 'blur(16px)',
        borderBottom: '1px solid rgba(184,168,152,0.15)',
      }}>
        <div style={{ maxWidth: 560, margin: '0 auto', padding: '40px 20px 16px' }}>
          <div style={{ fontSize: 26, fontWeight: 700, color: '#2A2520' }}>Notificações</div>
          {!loading && (
            <div style={{ fontSize: 13, color: '#8A7A65', marginTop: 4 }}>
              {newCount > 0
                ? `${newCount} ${newCount === 1 ? 'nova' : 'novas'}`
                : notifications.length > 0 ? 'Estás a par de tudo' : ''}
            </div>
          )}
        </div>
      </div>

      <div style={{ maxWidth: 560, margin: '0 auto', padding: '8px 12px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '64px 20px', color: '#8A7A65', fontSize: 14 }}>A carregar...</div>
        ) : sections.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '72px 24px' }}>
            <div style={{
              width: 64, height: 64, borderRadius: '50%', margin: '0 auto 16px',
              background: 'rgba(255,184,0,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#C89200" strokeWidth="1.6" strokeLinecap="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
              </svg>
            </div>
            <div style={{ fontSize: 16, fontWeight: 600, color: '#2A2520', marginBottom: 6 }}>Ainda não há notificações</div>
            <div style={{ fontSize: 13, color: '#8A7A65', lineHeight: 1.6, maxWidth: 280, margin: '0 auto' }}>
              Quando alguém te seguir, gostar ou comentar os teus blogs, aparece aqui.
            </div>
          </div>
        ) : (
          sections.map(section => (
            <div key={section.title} style={{ marginTop: 16 }}>
              <div style={{
                padding: '0 14px 8px', fontSize: 12, fontWeight: 600, color: '#8A7A65',
                textTransform: 'uppercase', letterSpacing: 1,
              }}>
                {section.title}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {section.items.map(n => (
                  <NotificationRow key={n.id} n={n} isNew={!n.read} onOpen={() => open(n)} />
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      <Navbar />
    </div>
  )
}
