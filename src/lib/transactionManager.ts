/**
 * Transaction Manager for Atomic Multi-Step Operations with Rollback Capabilities
 */

export interface TransactionOperation {
  id: string;
  execute: () => Promise<any>;
  rollback: () => Promise<void>;
}

export class TransactionManager {
  /**
   * Executes a list of operations atomically.
   * If any operation fails, all previous executed operations are rolled back in reverse order.
   */
  public static async executeTransaction(
    operations: TransactionOperation[]
  ): Promise<{ success: boolean; results: any[]; error?: string }> {
    const executedOps: TransactionOperation[] = [];
    const results: any[] = [];

    for (const op of operations) {
      try {
        const result = await op.execute();
        results.push(result);
        executedOps.push(op);
      } catch (err: any) {
        console.error(`[Transaction Failed at op: ${op.id}]:`, err);

        // Rollback executed operations in reverse order
        for (let i = executedOps.length - 1; i >= 0; i--) {
          try {
            await executedOps[i].rollback();
          } catch (rollbackErr) {
            console.error(`[Rollback Error on op ${executedOps[i].id}]:`, rollbackErr);
          }
        }

        return {
          success: false,
          results: [],
          error: `حدث خطأ أثناء تنفيذ العملية (${op.id}): ${err?.message || "فشلت المعاملة الإلكترونية"}. تم التراجع عن جميع الخطوات لحماية ناهية البيانات.`
        };
      }
    }

    return {
      success: true,
      results
    };
  }
}
