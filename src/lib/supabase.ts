// Local offline-only fallback - Supabase is completely removed/disabled as requested.

export const isSupabaseConfigured = (): boolean => {
  return false;
};

export const getSupabaseClient = () => {
  return null;
};

export const saveEggSortingToSupabase = async (_data: any): Promise<boolean> => {
  return false;
};

export const saveJointReportToSupabase = async (_data: any): Promise<boolean> => {
  return false;
};

export const saveFeedInventoryToSupabase = async (_data: any): Promise<boolean> => {
  return false;
};

export const savePasswordsToSupabase = async (_passwords: any): Promise<boolean> => {
  return false;
};

export const getPasswordsFromSupabase = async (): Promise<any | null> => {
  return null;
};

export const getEggSortingFromSupabase = async (_dateStr: string): Promise<any | null> => {
  return null;
};

export const getJointReportFromSupabase = async (_dateStr: string, _farmId: string): Promise<any | null> => {
  return null;
};

export const getFeedInventoryFromSupabase = async (): Promise<any | null> => {
  return null;
};

export const saveFarmRecordsToSupabase = async (_payload: any): Promise<{ success: boolean; error?: any }> => {
  return { success: false, error: "Supabase disabled" };
};
