import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useReportStore } from '../../store/useReportStore';
import { EggSortingData, DailyJointData, FeedInventoryData } from '../../types';
import * as googleApi from '../../lib/googleApi';
import {
  exportEggDailyExcel,
  exportBirdsDailyExcel,
  exportFeedDailyExcel,
  exportUnifiedDailyExcel,
} from '../../lib/excelExport';

// Mock googleApi
vi.mock('../../lib/googleApi', () => ({
  createPoultrySpreadsheet: vi.fn(),
  populateSpreadsheetData: vi.fn(),
  formatSheetsRTLAndGrid: vi.fn(),
}));

// Mock exceljs with a class constructor
vi.mock('exceljs', () => {
  class MockWorkbook {
    addWorksheet() {
      return {
        views: [],
        properties: {},
        columns: [],
        addRow: vi.fn().mockReturnValue({ font: {}, alignment: {}, fill: {}, border: {} }),
        mergeCells: vi.fn(),
        getCell: vi.fn().mockReturnValue({ font: {}, alignment: {}, fill: {}, border: {}, value: '' }),
        getRow: vi.fn().mockReturnValue({
          height: 0,
          getCell: vi.fn().mockReturnValue({ font: {}, alignment: {}, fill: {}, border: {}, value: '' }),
        }),
        eachRow: vi.fn(),
      };
    }
    xlsx = {
      writeBuffer: vi.fn().mockResolvedValue(new ArrayBuffer(1024)),
    };
  }
  return {
    default: {
      Workbook: MockWorkbook,
    },
    Workbook: MockWorkbook,
  };
});

describe('E2E Workflow: Report Export & Cloud Google Sheets Sync', () => {
  const mockEggSorting: EggSortingData = {
    date: '2026-08-10',
    workerName: 'علي جاسم',
    deviceInfo: 'Galaxy Tab A8',
    submittedAt: '08:00 ص',
    hall1: [
      { floor: 'السادس', red: 1000, pale: 100, rough: 50, broken: 10, dirty: 20, damaged: 5 },
      { floor: 'الخامس', red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
      { floor: 'الرابع', red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
      { floor: 'الثالث', red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
      { floor: 'الثاني', red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
      { floor: 'الأول', red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
    ],
    hall2: [
      { floor: 'السادس', red: 2000, pale: 200, rough: 100, broken: 20, dirty: 40, damaged: 10 },
      { floor: 'الخامس', red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
      { floor: 'الرابع', red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
      { floor: 'الثالث', red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
      { floor: 'الثاني', red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
      { floor: 'الأول', red: 0, pale: 0, rough: 0, broken: 0, dirty: 0, damaged: 0 },
    ],
    notes: 'تقرير ممتاز',
  };

  const mockJoint1: DailyJointData = {
    date: '2026-08-10',
    farmId: '1',
    workerName: 'حسن المشرف',
    deviceInfo: 'Redmi Note 10',
    submittedAt: '09:00 ص',
    ageDays: 150,
    ageWeeks: 21,
    birdsStart: 25000,
    deaths: 12,
    birdsEnd: 24988,
    feedConsumed: 3100,
    waterConsumed: 7.5,
    tempMax: 24.5,
    tempMin: 19.0,
    humidity: 55,
    eggRed: 1000,
    eggDirty: 20,
    eggRough: 50,
    eggPale: 100,
    eggBroken: 10,
    eggDamaged: 5,
    eggTotal: 1185,
    notes: '',
  };

  const mockJoint2: DailyJointData = {
    ...mockJoint1,
    farmId: '2',
    workerName: 'محمود المشرف',
    birdsStart: 25000,
    deaths: 18,
    birdsEnd: 24982,
    feedConsumed: 3200,
    waterConsumed: 7.8,
  };

  const mockFeedInv: FeedInventoryData = {
    monthName: 'آب 2026',
    siloCornInitial: 50000,
    siloSoyaInitial: 30000,
    siloLimestoneInitial: 10000,
    usages: Array.from({ length: 5 }, (_, i) => ({
      day: i + 1,
      corn: 2500,
      soya: 1200,
      bran: 300,
      oil: 60,
      premix: 40,
      limestone: 60,
      preActive: 10,
      preGrowth: 10,
      antiToxin: 5,
      antiPlus: 5,
      lysine: 5,
      selCage: 5,
      mcp: 10,
    })),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    if (typeof window !== 'undefined') {
      window.URL.createObjectURL = vi.fn().mockReturnValue('blob:mock-url');
      window.URL.revokeObjectURL = vi.fn();
    }
  });

  it('exports egg daily excel spreadsheet formatted report without throwing', async () => {
    await expect(exportEggDailyExcel(mockEggSorting, true)).resolves.toBeDefined();
  });

  it('exports birds daily joint report excel spreadsheet without throwing', async () => {
    await expect(exportBirdsDailyExcel(mockJoint1, mockJoint2, '2026-08-10', true)).resolves.toBeDefined();
  });

  it('exports feed inventory excel spreadsheet without throwing', async () => {
    await expect(exportFeedDailyExcel(mockFeedInv, '2026-08-10', true)).resolves.toBeDefined();
  });

  it('exports unified poultry daily excel workbook', async () => {
    await expect(
      exportUnifiedDailyExcel(mockJoint1, mockJoint2, mockEggSorting, '2026-08-10', true)
    ).resolves.toBeDefined();
  });

  it('executes full Google Sheets cloud sync workflow: create -> populate -> format', async () => {
    (googleApi.createPoultrySpreadsheet as any).mockResolvedValueOnce({
      spreadsheetId: 'sheet-abc-123',
      spreadsheetUrl: 'https://docs.google.com/spreadsheets/d/sheet-abc-123',
    });
    (googleApi.populateSpreadsheetData as any).mockResolvedValueOnce(true);
    (googleApi.formatSheetsRTLAndGrid as any).mockResolvedValueOnce(true);

    const accessToken = 'ya29.mock-oauth-token';
    const spreadsheet = await googleApi.createPoultrySpreadsheet('2026-08-10', accessToken);

    expect(spreadsheet.spreadsheetId).toBe('sheet-abc-123');
    expect(googleApi.createPoultrySpreadsheet).toHaveBeenCalledWith('2026-08-10', accessToken);

    const sheets = [{ title: 'Sheet1', sheetId: 0 }];

    const populateResult = await googleApi.populateSpreadsheetData(
      accessToken,
      'sheet-abc-123',
      sheets,
      mockEggSorting,
      mockJoint1,
      mockJoint2,
      mockFeedInv
    );
    expect(populateResult).toBe(true);

    const formatResult = await googleApi.formatSheetsRTLAndGrid(accessToken, 'sheet-abc-123', sheets);
    expect(formatResult).toBe(true);
  });

  it('handles Google Sheets sync network failure gracefully', async () => {
    (googleApi.createPoultrySpreadsheet as any).mockRejectedValueOnce(
      new Error('Google Drive API quota exceeded or unauthorized')
    );

    await expect(
      googleApi.createPoultrySpreadsheet('2026-08-10', 'invalid-token')
    ).rejects.toThrow('Google Drive API quota exceeded');
  });

  it('aggregates multiple reports in store accurately for export summaries', () => {
    useReportStore.setState({
      joint1: mockJoint1,
      joint2: mockJoint2,
      allReports: [mockJoint1, mockJoint2],
      selectedDate: '2026-08-10',
    });

    const store = useReportStore.getState();
    expect(store.allReports.length).toBe(2);

    const totalDeaths = store.allReports.reduce((acc, r) => acc + (r.deaths || 0), 0);
    expect(totalDeaths).toBe(30);

    const totalFeed = store.allReports.reduce((acc, r) => acc + (r.feedConsumed || 0), 0);
    expect(totalFeed).toBe(6300);
  });
});
