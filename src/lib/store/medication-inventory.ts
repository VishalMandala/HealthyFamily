import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface MedicationInventory {
  medicationId: string;
  totalPills: number;
  remainingPills: number;
  refillThreshold: number;
  pillsPerDose: number;
  remindersEnabled: boolean;
}

interface MedicationInventoryState {
  inventories: Record<string, MedicationInventory>;
  
  setInventory: (medicationId: string, inventory: Omit<MedicationInventory, 'medicationId'>) => void;
  getInventory: (medicationId: string) => MedicationInventory | undefined;
  decrementPills: (medicationId: string) => void;
  incrementPills: (medicationId: string) => void;
  refill: (medicationId: string, amount: number) => void;
  toggleReminders: (medicationId: string, enabled: boolean) => void;
}

export const useMedicationInventoryStore = create<MedicationInventoryState>()(
  persist(
    (set, get) => ({
      inventories: {},
      
      setInventory: (medicationId, inventory) => {
        set((state) => ({
          inventories: {
            ...state.inventories,
            [medicationId]: { ...inventory, medicationId }
          }
        }));
      },
      
      getInventory: (medicationId) => get().inventories[medicationId],
      
      decrementPills: (medicationId) => {
        const inv = get().inventories[medicationId];
        if (inv) {
          set((state) => ({
            inventories: {
              ...state.inventories,
              [medicationId]: {
                ...inv,
                remainingPills: Math.max(0, inv.remainingPills - inv.pillsPerDose)
              }
            }
          }));
        }
      },
      
      incrementPills: (medicationId) => {
        const inv = get().inventories[medicationId];
        if (inv) {
          set((state) => ({
            inventories: {
              ...state.inventories,
              [medicationId]: {
                ...inv,
                remainingPills: Math.min(inv.totalPills, inv.remainingPills + inv.pillsPerDose)
              }
            }
          }));
        }
      },
      
      refill: (medicationId, amount) => {
        const inv = get().inventories[medicationId];
        if (inv) {
          set((state) => ({
            inventories: {
              ...state.inventories,
              [medicationId]: {
                ...inv,
                remainingPills: inv.remainingPills + amount,
                totalPills: inv.totalPills + amount
              }
            }
          }));
        }
      },
      
      toggleReminders: (medicationId, enabled) => {
        const inv = get().inventories[medicationId];
        if (inv) {
          set((state) => ({
            inventories: {
              ...state.inventories,
              [medicationId]: {
                ...inv,
                remindersEnabled: enabled
              }
            }
          }));
        }
      }
    }),
    {
      name: 'medication-inventory-storage',
    }
  )
);
