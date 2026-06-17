import { useShiftStore } from '@/stores/shift'

/**
 * Composable wrapper around the shift store for views/components.
 */
export function useShift() {
  const store = useShiftStore()

  return {
    shift: store.shift,
    hasOpenShift: store.hasOpenShift,
    isShiftRequired: store.isShiftRequired,
    loadOpenShift: store.loadOpenShift,
    openShift: store.openShift,
    closeShift: store.closeShift,
    addSaleToShift: store.addSaleToShift,
  }
}
