import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useWorkerStore } from '../../store/useWorkerStore';
import * as db from '../../lib/db';

// Mock DB functions used by WorkerStore
vi.mock('../../lib/db', async (importOriginal) => {
  const actual: any = await importOriginal();
  return {
    ...actual,
    listenToWorkerInstruction: vi.fn(),
    saveWorkerInstruction: vi.fn(),
    listenToSosEmergencyFromDb: vi.fn(),
    triggerSosEmergencyToDb: vi.fn(),
  };
});

describe('E2E Workflow: Worker Portal Submission & Communication', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useWorkerStore.setState({
      activeRole: 'none',
      workerInstructions: {},
      activeSos: null,
      submissions: [],
      isLoading: false,
      error: null,
    });
  });

  it('selects active worker portal role correctly', () => {
    const store = useWorkerStore.getState();
    expect(store.activeRole).toBe('none');

    store.setActiveRole('egg_worker');
    expect(useWorkerStore.getState().activeRole).toBe('egg_worker');

    store.setActiveRole('poultry_worker');
    expect(useWorkerStore.getState().activeRole).toBe('poultry_worker');

    store.setActiveRole('feed_worker');
    expect(useWorkerStore.getState().activeRole).toBe('feed_worker');
  });

  it('sends and receives manager instructions to worker portals', async () => {
    (db.saveWorkerInstruction as any).mockResolvedValueOnce(true);

    const store = useWorkerStore.getState();
    const success = await store.sendInstruction('egg_worker', 'يرجى التركيز على فرز الطبقة الخامسة اليوم');

    expect(success).toBe(true);
    expect(db.saveWorkerInstruction).toHaveBeenCalledWith('egg_worker', 'يرجى التركيز على فرز الطبقة الخامسة اليوم');

    const updatedStore = useWorkerStore.getState();
    expect(updatedStore.workerInstructions['egg_worker']).toBe('يرجى التركيز على فرز الطبقة الخامسة اليوم');
    expect(updatedStore.isLoading).toBe(false);
  });

  it('subscribes to live worker instructions broadcasting', () => {
    let instructionCallback: ((msg: string) => void) | null = null;

    (db.listenToWorkerInstruction as any).mockImplementation((role: string, cb: any) => {
      instructionCallback = cb;
      return () => {};
    });

    const store = useWorkerStore.getState();
    store.subscribeToInstructions('poultry_worker');

    expect(db.listenToWorkerInstruction).toHaveBeenCalledWith('poultry_worker', expect.any(Function));

    // Simulate incoming instruction broadcast from manager
    if (instructionCallback) {
      (instructionCallback as any)('تذكير: تنظيف صواني التغذية في القاعة الثانية الساعة 12 ظهراً');
    }

    const updatedStore = useWorkerStore.getState();
    expect(updatedStore.workerInstructions['poultry_worker']).toBe('تذكير: تنظيف صواني التغذية في القاعة الثانية الساعة 12 ظهراً');
  });

  it('triggers SOS emergency alert and broadcasts across all portals', async () => {
    (db.triggerSosEmergencyToDb as any).mockResolvedValueOnce(true);

    const sosData = {
      role: 'poultry_worker',
      hall: 'القاعة 1',
      workerName: 'سالم الكردي',
      message: 'ارتفاع حاد وغير طبيعي في درجات الحرارة!',
      timestamp: Date.now(),
    };

    const store = useWorkerStore.getState();
    const success = await store.triggerSos(sosData);

    expect(success).toBe(true);
    expect(db.triggerSosEmergencyToDb).toHaveBeenCalledWith(sosData);

    const updatedStore = useWorkerStore.getState();
    expect(updatedStore.activeSos).toEqual(sosData);
    expect(updatedStore.isLoading).toBe(false);
  });

  it('subscribes to live SOS emergency signals from DB', () => {
    let sosCallback: ((sosData: any) => void) | null = null;

    (db.listenToSosEmergencyFromDb as any).mockImplementation((cb: any) => {
      sosCallback = cb;
      return () => {};
    });

    const store = useWorkerStore.getState();
    store.subscribeToSos();

    expect(db.listenToSosEmergencyFromDb).toHaveBeenCalled();

    const emergencyPayload = {
      role: 'feed_worker',
      message: 'عطل مفاجئ في خلاط الأعلاف الرئيس!',
      active: true,
    };

    if (sosCallback) {
      (sosCallback as any)(emergencyPayload);
    }

    expect(useWorkerStore.getState().activeSos).toEqual(emergencyPayload);
  });

  it('handles instruction send failures and sets readable error message', async () => {
    (db.saveWorkerInstruction as any).mockRejectedValueOnce(new Error('Network connection offline'));

    const store = useWorkerStore.getState();
    const success = await store.sendInstruction('feed_worker', 'رسالة اختبار');

    expect(success).toBe(false);

    const updatedStore = useWorkerStore.getState();
    expect(updatedStore.isLoading).toBe(false);
    expect(updatedStore.error).toBe('Network connection offline');
  });
});
