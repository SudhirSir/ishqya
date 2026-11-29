import { AdminRoleCode, PrismaClient } from '@prisma/client';
import { hashAdminPassword } from '../src/admin/common/crypto.util';
import { ROLE_PERMISSION_MATRIX } from '../src/admin/rbac/permissions';

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run development seed in production.');
  }

  await prisma.$executeRawUnsafe('SET statement_timeout = 30000');

  const roleEntries = Object.entries(ROLE_PERMISSION_MATRIX);
  await prisma.adminRole.createMany({
    data: roleEntries.map(([code]) => ({
      code: code as AdminRoleCode,
      name: code.replace(/_/g, ' '),
    })),
    skipDuplicates: true,
  });

  const allPermKeys = Array.from(
    new Set(roleEntries.flatMap(([, perms]) => perms))
  );
  await prisma.adminPermission.createMany({
    data: allPermKeys.map((key) => ({ key })),
    skipDuplicates: true,
  });

  const [roles, permissions] = await Promise.all([
    prisma.adminRole.findMany(),
    prisma.adminPermission.findMany(),
  ]);
  const roleByCode = new Map(roles.map((r) => [r.code, r.id]));
  const permByKey = new Map(permissions.map((p) => [p.key, p.id]));

  const rolePermData: { roleId: string; permissionId: string }[] = [];
  for (const [code, perms] of roleEntries) {
    const roleId = roleByCode.get(code as AdminRoleCode);
    if (!roleId) continue;
    for (const key of perms) {
      const permissionId = permByKey.get(key);
      if (permissionId) {
        rolePermData.push({ roleId, permissionId });
      }
    }
  }
  const existingRolePerms = await prisma.adminRolePermission.count();
  if (existingRolePerms < rolePermData.length) {
    await prisma.adminRolePermission.createMany({
      data: rolePermData,
      skipDuplicates: true,
    });
  }

  const superRole = await prisma.adminRole.findUniqueOrThrow({
    where: { code: AdminRoleCode.SUPER_ADMIN },
  });

  const email = process.env.DEV_ADMIN_EMAIL ?? 'admin@ishqya.com';
  const password = process.env.DEV_ADMIN_PASSWORD ?? 'Admin@123456';

  await prisma.adminUser.upsert({
    where: { email },
    create: {
      email,
      fullName: 'ISHQYA Super Admin',
      passwordHash: hashAdminPassword(password),
      roleId: superRole.id,
      isActive: true,
    },
    update: {},
  });

  console.log(`Seeded development Super Admin: ${email}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
