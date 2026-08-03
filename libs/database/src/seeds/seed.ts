import 'reflect-metadata';
import { config as loadEnv } from 'dotenv';
import dataSource from '../data-source';
import { RoleName, PermissionName } from '@app/common';
import { Role } from '@app/users/entities/role.entity';
import { Permission } from '@app/users/entities/permission.entity';
import { User } from '@app/users/entities/user.entity';

loadEnv();

// Seeds baseline permissions, roles (as bundles of permissions), and one
// super-admin user. Safe to re-run: everything is upserted by unique name.
async function run() {
  const ds = await dataSource.initialize();
  const permissionRepo = ds.getRepository(Permission);
  const roleRepo = ds.getRepository(Role);
  const userRepo = ds.getRepository(User);

  const permissionDefs = Object.values(PermissionName);
  const permissions: Permission[] = [];
  for (const name of permissionDefs) {
    let perm = await permissionRepo.findOne({ where: { name } });
    if (!perm) {
      perm = await permissionRepo.save(permissionRepo.create({ name }));
    }
    permissions.push(perm);
  }

  const roleDefs: { name: RoleName; permissionNames: PermissionName[] }[] = [
    { name: RoleName.SUPER_ADMIN, permissionNames: permissionDefs },
    {
      name: RoleName.ADMIN,
      permissionNames: [
        PermissionName.USERS_READ,
        PermissionName.USERS_CREATE,
        PermissionName.USERS_UPDATE,
        PermissionName.ROLES_READ,
      ],
    },
    { name: RoleName.MANAGER, permissionNames: [PermissionName.USERS_READ] },
    { name: RoleName.USER, permissionNames: [] },
  ];

  for (const def of roleDefs) {
    let role = await roleRepo.findOne({ where: { name: def.name } });
    const rolePermissions = permissions.filter((p) =>
      def.permissionNames.includes(p.name),
    );
    if (!role) {
      role = roleRepo.create({ name: def.name, permissions: rolePermissions });
    } else {
      role.permissions = rolePermissions;
    }
    await roleRepo.save(role);
  }

  const superAdminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@example.com';
  const existingAdmin = await userRepo.findOne({ where: { email: superAdminEmail } });
  if (!existingAdmin) {
    const superAdminRole = await roleRepo.findOne({ where: { name: RoleName.SUPER_ADMIN } });
    const admin = userRepo.create({
      email: superAdminEmail,
      password: process.env.SEED_ADMIN_PASSWORD || 'ChangeMe123!',
      firstName: 'Super',
      lastName: 'Admin',
      roles: superAdminRole ? [superAdminRole] : [],
    });
    await userRepo.save(admin);
    // eslint-disable-next-line no-console
    console.log(`Seeded super admin: ${superAdminEmail}`);
  }

  // eslint-disable-next-line no-console
  console.log('Seed complete.');
  await ds.destroy();
}

run().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
