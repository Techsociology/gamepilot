import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { dataProvider } from '../data'
import { useAuth } from './AuthContext'
import type { Shop, Product } from '../types'
import { setDefaultCountryCode } from '../utils/phone'

interface ShopContextValue {
  shop: Shop | null
  catalog: Product[]
  shopLoading: boolean
  refreshShop: () => Promise<void>
}

const ShopContext = createContext<ShopContextValue>({
  shop: null,
  catalog: [],
  shopLoading: false,
  refreshShop: async () => {},
})

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const [shop, setShop] = useState<Shop | null>(null)
  const [catalog, setCatalog] = useState<Product[]>([])
  const [shopLoading, setShopLoading] = useState(false)

  const refreshShop = useCallback(async () => {
    // Load branding for logged-out visitors.
    setShopLoading(true)
    try {
      const [s, c] = await Promise.all([
        dataProvider.getShop().catch(() => null),
        user ? dataProvider.getProducts().catch(() => []) : Promise.resolve([]),
      ])
      if (s) { setDefaultCountryCode(s.defaultCountryCode); setShop(s) }
      setCatalog(c ?? [])
    } finally {
      setShopLoading(false)
    }
  }, [user])

  useEffect(() => { refreshShop() }, [refreshShop])

  return (
    <ShopContext.Provider value={{ shop, catalog, shopLoading, refreshShop }}>
      {children}
    </ShopContext.Provider>
  )
}

export const useShop = () => useContext(ShopContext)
