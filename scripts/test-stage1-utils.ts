import assert from "node:assert/strict";
import {
  canManageUser,
  getProfileFullRoleLabel,
  getProfileRoleLabel,
  getRoleHomePath,
  isAdminRole,
  isManagerRole,
} from "../lib/auth/roles";
import { normalizePhone, toWhatsAppUrl } from "../lib/utils/phone";
import { formatWibDate, formatWibDateTime, getTodayWibIso } from "../lib/utils/date";
import {
  formatOverdueLabel,
  formatRemainingSlaLabel,
  isLeadOverdue,
  SLA_LIMIT_MINUTES,
} from "../lib/utils/sla";
import {
  changePasswordSchema,
  loginSchema,
  updateProfileSchema,
  usernameToInternalEmail,
} from "../lib/validators/auth";

// 1. Uji normalisasi nomor HP
assert.equal(normalizePhone("0812-3456-7890"), "081234567890");
assert.equal(normalizePhone("+62 812 3456 7890"), "081234567890");
assert.equal(normalizePhone("6281234567890"), "081234567890");
assert.equal(normalizePhone("(021) 555-1234"), "0215551234");
assert.equal(toWhatsAppUrl("081234567890"), "https://wa.me/6281234567890");

assert.throws(() => normalizePhone("0812abc789"), /huruf/);
assert.throws(() => normalizePhone("08123"), /9–15 digit/);

// 2. Uji format tanggal WIB
const wibSample = formatWibDateTime("2026-12-13T13:00:00Z");
assert.ok(wibSample.includes("20.00 WIB") || wibSample.includes("20:00 WIB"), `Unexpected WIB string: ${wibSample}`);
assert.ok(formatWibDate("2026-12-13").includes("2026"));
assert.match(getTodayWibIso(), /^\d{4}-\d{2}-\d{2}$/);

// 3. Uji validator Auth
const parsedLogin = loginSchema.parse({ username: "  SPV_Aletra ", password: "secret" });
assert.equal(parsedLogin.username, "spv_aletra");
assert.equal(usernameToInternalEmail(parsedLogin.username), "spv_aletra@aletra.internal");

assert.equal(
  updateProfileSchema.safeParse({ fullName: "Budi", username: "ada spasi" }).success,
  false
);
assert.equal(
  changePasswordSchema.safeParse({
    currentPassword: "oldpassword",
    newPassword: "short",
    confirmPassword: "short",
  }).success,
  false
);
assert.equal(
  changePasswordSchema.safeParse({
    currentPassword: "oldpassword1",
    newPassword: "newpassword2",
    confirmPassword: "newpassword2",
  }).success,
  true
);

// 4. Uji helper peran (admin, spv, sales)
assert.equal(isAdminRole("admin"), true);
assert.equal(isAdminRole("spv"), false);
assert.equal(isAdminRole("sales"), false);

assert.equal(isManagerRole("admin"), true);
assert.equal(isManagerRole("spv"), true);
assert.equal(isManagerRole("sales"), false);

assert.equal(getRoleHomePath("admin"), "/dashboard");
assert.equal(getRoleHomePath("spv"), "/dashboard");
assert.equal(getRoleHomePath("sales"), "/hari-ini");

assert.equal(canManageUser("admin", "admin"), true);
assert.equal(canManageUser("admin", "spv"), true);
assert.equal(canManageUser("admin", "sales"), true);
assert.equal(canManageUser("spv", "sales"), true);
assert.equal(canManageUser("spv", "spv"), false);
assert.equal(canManageUser("spv", "admin"), false);
assert.equal(canManageUser("sales", "sales"), false);

assert.equal(getProfileRoleLabel("sales", null), "Sales Consultant");
assert.equal(getProfileRoleLabel("sales", "Sales Counter"), "Sales Counter");
assert.equal(getProfileRoleLabel("spv", null), "SPV");
assert.equal(getProfileFullRoleLabel("spv", null), "Supervisor (SPV)");
assert.equal(getProfileFullRoleLabel("sales", "Sales Counter"), "Sales Counter");

// 5. Uji SLA 1 hari (1440 menit)
assert.equal(SLA_LIMIT_MINUTES, 1440);
const baseNow = new Date("2026-12-17T12:00:00Z").getTime();
assert.equal(
  isLeadOverdue(
    { stage: "new_lead", first_contacted_at: null, created_at: "2026-12-17T00:00:00Z" },
    baseNow
  ),
  false
);
assert.equal(
  isLeadOverdue(
    { stage: "new_lead", first_contacted_at: null, created_at: "2026-12-16T10:00:00Z" },
    baseNow
  ),
  true
);
assert.equal(formatOverdueLabel("2026-12-16T10:00:00Z", baseNow), "Terlambat 1 hari 2 jam");
assert.equal(formatRemainingSlaLabel("2026-12-17T00:00:00Z", baseNow), "12 jam");

console.log("Semua uji utilitas & validasi Tahap 1 BERHASIL!");
