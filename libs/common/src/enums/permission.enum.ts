// Fine-grained permissions. Roles are just named bundles of these.
export enum PermissionName {
  USERS_READ = 'users:read',
  USERS_CREATE = 'users:create',
  USERS_UPDATE = 'users:update',
  USERS_DELETE = 'users:delete',

  ROLES_READ = 'roles:read',
  ROLES_MANAGE = 'roles:manage',
}
