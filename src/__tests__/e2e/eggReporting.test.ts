import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useEggStore } from '../../store/useEggStore';
import { EggSortingData } from '../../types';
import * as db from '../../lib/db';

// Mock DB module
vi.mock('../../lib/db', async (importOriginal) => {
  const actual: any = await importOriginal();
  return {
    ...actual,
    getEggSortingFromDb: vi.fn(),
    saveEggSortingToDb: vi.fn(),
    deleteEggSortingFromDb: vi.fn(),
    listenToEggSorting: vi.fn(),
  };
});

describe('E2E Workflow: Egg Reporting (Fill -> Validate -> Save -> Sync)', () => {
  const mockEggData: EggSortingData = {
    date: '2026-08-10',
    workerName: 'علي جاسم - فني الفرز',
    deviceInfo: 'Android Tablet - Hall 1',
    submittedAt: '10:00 ص',
    hall1: [
      { floor: 'السادس', red: 1500, pale: 150, rough: 60, broken: 15, dirty: 30, damaged: 5 },
      { floor: 'الخامس', red: 1200, pale: 100, rough: 40, broken: 10, dirty: 20, damaged: 2 },
      { floor: 'الرابع', red: 1100, pale: 90, rough: 30, broken: 8, dirty: 15, damaged: 1 },
      { floor: 'الثالث', red: 1000, pale: 80, rough: 25, broken: 5, dirty: 10, damaged: 0 },
      { floor: 'الثاني', red: 900, pale: 70, rough: 20, broken: 4, dirty: 8, damaged: 0 },
      { floor: 'الأول', red: 800, pale: 60, rough: 15, broken: 3, dirty: 5, damaged: 0 },
    ],
    hall2: [
      { floor: 'السادس', red: 1600, pale: 160, rough: 70, broken: 20, dirty: 35, damaged: 8 },
      { floor: 'الخامس', red: 1300, pale: 110, rough: 45, broken: 12, dirty: 25, damaged: 3 },
      { floor: 'الرابع', red: 1200, pale: 95, rough: 35, broken: 9, dirty: 18, damaged: 2 },
      { floor: 'الثالث', red: 1100, pale: 85, rough: 30, broken: 6, dirty: 12, damaged: 1 },
      { floor: 'الثاني', red: 1000, pale: 75, rough: 22, broken: 5, dirty: 9, damaged: 0 },
      { floor: 'الأول', red: 900, pale: 65, rough: 18, broken: 4, dirty: 6, damaged: 0 },
    ],
    notes: 'تم فحص جميع الطوابق بنجاح ولا توجد مشاكل ملحوظة',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    useEggStore.setState({
      currentEggData: null,
      eggsList: [],
      isLoading: false,
      error: null,
      selectedDate: '2026-08-10',
    });
  });

  it('calculates total egg metrics and tray/carton conversions accurately', () => {
    // Helper calculation checks
    const calculateHallTotal = (hallFloors: typeof mockEggData.hall1) => {
      return hallFloors.reduce((sum, f) => {
        return sum + f.red + f.pale + f.rough + f.broken + f.dirty + f.damaged;
      }, 0);
    };

    const hall1Total = calculateHallTotal(mockEggData.hall1);
    const hall2Total = calculateHallTotal(mockEggData.hall2);
    const grandTotal = hall1Total + hall2Total;

    expect(hall1Total).toBe(7381);
    expect(hall2Total).toBe(8085);
    expect(grandTotal).toBe(15466);

    // Standard conversions in poultry management (30 eggs/tray, 360 eggs/carton)
    const trays = Math.floor(grandTotal / 30);
    const cartons = Math.floor(grandTotal / 360);

    expect(trays).toBe(515);
    expect(cartons).toBe(42);
  });

  it('executes full workflow: fetch -> validate -> save -> state update', async () => {
    (db.saveEggSortingToDb as any).mockResolvedValueOnce(true);

    const store = useEggStore.getState();
    expect(store.currentEggData).toBeNull();

    // Fill form and save data
    const saveSuccess = await store.saveEggData(mockEggData);

    expect(saveSuccess).toBe(true);
    expect(db.saveEggSortingToDb).toHaveBeenCalledWith(mockEggData);

    const updatedStore = useEggStore.getState();
    expect(updatedStore.currentEggData).toEqual(mockEggData);
    expect(updatedStore.isLoading).toBe(false);
    expect(updatedStore.error).toBeNull();
  });

  it('subscribes to real-time synchronization updates and updates state automatically', async () => {
    let subscriptionCallback: ((data: EggSortingData | null) => void) | null = null;

    (db.listenToEggSorting as any).mockImplementation((date: string, cb: any) => {
      subscriptionCallback = cb;
      return () => {};
    });

    const store = useEggStore.getState();
    const mockCb = vi.fn();

    store.subscribeToEggData('2026-08-10', mockCb);

    expect(db.listenToEggSorting).toHaveBeenCalledWith('2026-08-10', expect.any(Function));

    // Simulate incoming real-time cloud data
    const updatedCloudData: EggSortingData = {
      ...mockEggData,
      notes: 'تم التحديث المباشر من السحابة بواسطة الإدارة',
    };

    if (subscriptionCallback) {
      (subscriptionCallback as any)(updatedCloudData);
    }

    const currentStoreState = useEggStore.getState();
    expect(currentStoreState.currentEggData?.notes).toBe('تم التحديث المباشر من السحابة بواسطة الإدارة');
    expect(mockCb).toHaveBeenCalledWith(updatedCloudData);
  });

  it('handles database saving failure gracefully and sets error message', async () => {
    (db.saveEggSortingToDb as any).mockRejectedValueOnce(new Error('Connection timeout during save'));

    const store = useEggStore.getState();
    const result = await store.saveEggData(mockEggData);

    expect(result).toBe(false);

    const updatedStore = useEggStore.getState();
    expect(updatedStore.isLoading).toBe(false);
    expect(updatedStore.error).toBe('Connection timeout during save');
  });

  it('deletes egg data for a specified date and clears current selection', async () => {
    (db.deleteEggSortingFromDb as any).mockResolvedValueOnce(true);

    useEggStore.setState({
      currentEggData: mockEggData,
      selectedDate: '2026-08-10',
    });

    const store = useEggStore.getState();
    const success = await store.deleteEggData('2026-08-10');

    expect(success).toBe(true);
    expect(db.deleteEggSortingFromDb).toHaveBeenCalledWith('2026-08-10');

    const updatedStore = useEggStore.getState();
    expect(updatedStore.currentEggData).toBeNull();
    expect(updatedStore.isLoading).toBe(false);
  });
});
