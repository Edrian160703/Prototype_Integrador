import { useState } from 'react'
import useAdminAccounts from './useAdminAccounts'
import useAdminProducts from './useAdminProducts'
import useAdminReservations from './useAdminReservations'
import useAdminOffers from './useAdminOffers'
import useAdminPurchases from './useAdminPurchases'

export type AdminTab = 'resumen' | 'estadisticas' | 'usuarios' | 'comercios' | 'productos' | 'reservas' | 'ofertas' | 'compras'

export default function useAdminDashboard() {
  const [activeTab, setActiveTab] = useState<AdminTab>('resumen')
  const accounts = useAdminAccounts()
  const products = useAdminProducts()
  const reservations = useAdminReservations()
  const offers = useAdminOffers()
  const purchases = useAdminPurchases()

  return {
    activeTab,
    setActiveTab,
    users: accounts.users,
    stores: accounts.stores,
    products: products.products,
    reservations: reservations.reservations,
    offers: offers.offers,
    offersCreatedCount: offers.createdCount,
    offersCreatedCountError: offers.countError,
    purchases: purchases.purchases,
    purchasesPeriodCount: purchases.periodCount,
    purchasesPeriodCountError: purchases.periodCountError,
    purchasesLoadError: purchases.loadError,
    hasMorePurchases: purchases.hasMore,
    isLoadingMorePurchases: purchases.isLoadingMore,
    loadMorePurchases: purchases.loadMore,
    accountsLoadError: accounts.loadError,
    reservationsLoadError: reservations.loadError,
    offersLoadError: offers.loadError,
    loadError: [accounts.loadError, products.loadError, reservations.loadError, offers.loadError, purchases.loadError].filter(Boolean).join(' ') || null,
    handleUserStatusChange: accounts.handleUserStatusChange,
    handleUserDelete: accounts.handleUserDelete,
    handleStoreStatusChange: accounts.handleStoreStatusChange,
    handleStoreDelete: accounts.handleStoreDelete,
    handleProductStatusChange: products.handleProductStatusChange,
    handleProductDelete: products.handleProductDelete,
    handleProductEvidenceRead: products.handleProductEvidenceRead,
    handleReservationStatusChange: reservations.handleReservationStatusChange,
    handleReservationDelete: reservations.handleReservationDelete,
  }
}
