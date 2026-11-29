'use client'

import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'

// Conta as páginas visitadas dentro da app nesta sessão do separador.
// Se o utilizador abriu um link diretamente (ex.: um perfil partilhado), não há
// página anterior da app para onde voltar, e a seta usa o destino por omissão.
let pagesVisited = 0

export function NavigationTracker() {
  const pathname = usePathname()
  useEffect(() => { pagesVisited++ }, [pathname])
  return null
}

// Seta "voltar": regressa à página anterior da app; sem histórico, vai para `fallback`.
export function useGoBack(fallback: string) {
  const router = useRouter()
  return () => {
    if (pagesVisited > 1) router.back()
    else router.push(fallback)
  }
}
