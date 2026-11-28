import { AdminRoleCode, PrismaClient } from '@prisma/client';
import { hashAdminPassword } from '../src/admin/common/crypto.util';
import { ROLE_PERMISSION_MATRIX } from '../src/admin/rbac/permissions';

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run development seed in production.');
  }

  for (const [code, perms] of Object.entries(ROLE_PERMISSION_MATRIX)) {
    const roleCode = code as AdminRoleCode;
    const role = await prisma.adminRole.upsert({
      where: { code: roleCode },
      create: {
        code: roleCode,
        name: roleCode.replace(/_/g, ' '),
      },
      update: {},
    });

    for (const key of perms) {
      const perm = await prisma.adminPermission.upsert({
        where: { key },
        create: { key },
        update: {},
      });
      await prisma.adminRolePermission.upsert({
        where: {
          roleId_permissionId: { roleId: role.id, permissionId: perm.id },
        },
        create: { roleId: role.id, permissionId: perm.id },
        update: {},
      });
    }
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
