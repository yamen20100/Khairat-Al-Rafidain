import { Migration } from "../types";
import { migration_001_initial_core_schema } from "./001_initial_core_schema";
import { migration_002_performance_and_indexes } from "./002_performance_and_indexes";
import { migration_003_sync_and_audit_tables } from "./003_sync_and_audit_tables";
import { migration_004_create_audit_logs_system } from "./004_create_audit_logs_system";
import { migration_005_performance_optimization_indexes } from "./005_performance_optimization_indexes";
import { migration_006_relational_integrity_and_foreign_keys } from "./006_relational_integrity_and_foreign_keys";

/**
 * Ordered Registry of all Database Migrations
 * Migrations MUST have strictly increasing positive integer versions.
 */
export const ALL_MIGRATIONS: Migration[] = [
  migration_001_initial_core_schema,
  migration_002_performance_and_indexes,
  migration_003_sync_and_audit_tables,
  migration_004_create_audit_logs_system,
  migration_005_performance_optimization_indexes,
  migration_006_relational_integrity_and_foreign_keys,
].sort((a, b) => a.version - b.version);

/**
 * Validate that there are no duplicate version numbers in the migration registry.
 */
(() => {
  const versions = new Set<number>();
  for (const m of ALL_MIGRATIONS) {
    if (versions.has(m.version)) {
      throw new Error(`[Database Migrations] Duplicate migration version detected: ${m.version} (${m.name})`);
    }
    versions.add(m.version);
  }
})();
