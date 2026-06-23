import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const finalMigration = readFileSync(
  new URL("../supabase/migrations/20260622235900_final_rules_audit.sql", import.meta.url),
  "utf8"
);
const studentService = readFileSync(
  new URL("../src/features/student/student.service.ts", import.meta.url),
  "utf8"
);
const adminService = readFileSync(
  new URL("../src/features/admin/admin.service.ts", import.meta.url),
  "utf8"
);
const volunteeringMigration = readFileSync(
  new URL("../supabase/migrations/20260622020000_volunteering_automation.sql", import.meta.url),
  "utf8"
);

test("weekly schedule keeps history and runs Sunday 23:59 Sao Paulo", () => {
  assert.match(finalMigration, /cleaning_schedules_period_history_idx/);
  assert.doesNotMatch(finalMigration, /delete from public\.cleaning_assignments/i);
  assert.match(finalMigration, /'59 2 \* \* 1'/);
});

test("schedule generation enforces one cleaning per student and four unassigned slots", () => {
  assert.match(finalMigration, /cleaning_assignments_unique_student_per_schedule_idx/);
  assert.match(finalMigration, /v_unassigned_slots <> 4/);
  assert.match(finalMigration, /limit v_unassigned_slots/);
});

test("cleaning submission requires exactly two valid photos and uses a secure RPC", () => {
  assert.match(finalMigration, /jsonb_array_length\(p_photos\) <> 2/);
  assert.match(finalMigration, /20971520/);
  assert.match(finalMigration, /image\/jpeg/);
  assert.match(studentService, /images\.length !== 2/);
  assert.match(studentService, /rpc\("submit_cleaning"/);
});

test("admin validation and justification review use audited RPCs", () => {
  assert.match(adminService, /rpc\("validate_cleaning"/);
  assert.match(adminService, /rpc\("reject_cleaning"/);
  assert.match(adminService, /rpc\("review_justification"/);
  assert.match(finalMigration, /admin_approved_cleaning/);
  assert.match(finalMigration, /student_submitted_justification/);
});

test("volunteering supports cancellation and automatic credit rules", () => {
  assert.match(finalMigration, /cancel_my_volunteering/);
  assert.match(finalMigration, /status = 'available'/);
  assert.match(volunteeringMigration, /apply_volunteering_credit/);
  assert.match(volunteeringMigration, /limit 3/);
});

test("warnings are automatically created and remain permanent", () => {
  const warningsMigration = readFileSync(
    new URL("../supabase/migrations/20260622021000_absence_rules.sql", import.meta.url),
    "utf8"
  );

  assert.match(warningsMigration, /apply_absence_warning/);
  assert.match(warningsMigration, /prevent_automatic_warning_deletion/);
  assert.match(warningsMigration, /generate_series\(3/);
});
