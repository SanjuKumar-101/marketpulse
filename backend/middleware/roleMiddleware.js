const roleHierarchy = {
  admin: 6,
  sales_manager: 5,
  marketing_manager: 5,
  sales_rep: 4,
  marketing_analyst: 4,
  viewer: 1,
};

const rolePermissions = {
  admin: [
    'users:create', 'users:read', 'users:update', 'users:delete',
    'companies:create', 'companies:read', 'companies:update', 'companies:delete',
    'contacts:create', 'contacts:read', 'contacts:update', 'contacts:delete',
    'activities:read', 'activities:export',
    'intent_scores:read', 'intent_scores:recalculate',
    'deals:create', 'deals:read', 'deals:update', 'deals:delete',
    'campaigns:create', 'campaigns:read', 'campaigns:update', 'campaigns:delete',
    'notifications:read', 'notifications:update',
    'audit_logs:read', 'audit_logs:export',
    'tasks:create', 'tasks:read', 'tasks:update', 'tasks:delete',
    'integrations:create', 'integrations:read', 'integrations:update', 'integrations:delete',
    'settings:read', 'settings:update',
    'reports:read', 'reports:create', 'reports:export',
    'dashboard:read', 'dashboard:customize',
  ],
  sales_manager: [
    'users:read',
    'companies:create', 'companies:read', 'companies:update',
    'contacts:create', 'contacts:read', 'contacts:update', 'contacts:delete',
    'activities:read', 'activities:export',
    'intent_scores:read', 'intent_scores:recalculate',
    'deals:create', 'deals:read', 'deals:update', 'deals:delete',
    'campaigns:read',
    'notifications:read', 'notifications:update',
    'audit_logs:read',
    'tasks:create', 'tasks:read', 'tasks:update', 'tasks:delete',
    'integrations:read',
    'reports:read', 'reports:create', 'reports:export',
    'dashboard:read', 'dashboard:customize',
  ],
  marketing_manager: [
    'users:read',
    'companies:create', 'companies:read', 'companies:update',
    'contacts:create', 'contacts:read', 'contacts:update', 'contacts:delete',
    'activities:read', 'activities:export',
    'intent_scores:read', 'intent_scores:recalculate',
    'deals:read',
    'campaigns:create', 'campaigns:read', 'campaigns:update', 'campaigns:delete',
    'notifications:read', 'notifications:update',
    'audit_logs:read',
    'tasks:create', 'tasks:read', 'tasks:update', 'tasks:delete',
    'integrations:read',
    'reports:read', 'reports:create', 'reports:export',
    'dashboard:read', 'dashboard:customize',
  ],
  sales_rep: [
    'users:read',
    'companies:read', 'companies:update',
    'contacts:create', 'contacts:read', 'contacts:update',
    'activities:read',
    'intent_scores:read',
    'deals:create', 'deals:read', 'deals:update',
    'campaigns:read',
    'notifications:read', 'notifications:update',
    'tasks:create', 'tasks:read', 'tasks:update',
    'reports:read',
    'dashboard:read',
  ],
  marketing_analyst: [
    'users:read',
    'companies:read',
    'contacts:read',
    'activities:read', 'activities:export',
    'intent_scores:read', 'intent_scores:recalculate',
    'deals:read',
    'campaigns:create', 'campaigns:read', 'campaigns:update',
    'notifications:read',
    'audit_logs:read',
    'tasks:create', 'tasks:read', 'tasks:update',
    'reports:read', 'reports:create', 'reports:export',
    'dashboard:read', 'dashboard:customize',
  ],
  viewer: [
    'users:read',
    'companies:read',
    'contacts:read',
    'activities:read',
    'intent_scores:read',
    'deals:read',
    'campaigns:read',
    'notifications:read',
    'tasks:read',
    'reports:read',
    'dashboard:read',
  ],
};

export const hasPermission = (userRole, permission) => {
  const permissions = rolePermissions[userRole] || [];
  return permissions.includes(permission);
};

export const hasRoleLevel = (userRole, requiredRole) => {
  const userLevel = roleHierarchy[userRole] || 0;
  const requiredLevel = roleHierarchy[requiredRole] || 0;
  return userLevel >= requiredLevel;
};

export const canAccessResource = (userRole, resource, action) => {
  const permission = `${resource}:${action}`;
  return hasPermission(userRole, permission);
};

export const requirePermission = (permission) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
        code: 'AUTH_REQUIRED',
      });
    }

    if (!hasPermission(req.user.role, permission)) {
      return res.status(403).json({
        success: false,
        message: `Permission denied: ${permission} required`,
        code: 'PERMISSION_DENIED',
      });
    }

    next();
  };
};

export const requireRoleLevel = (requiredRole) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
        code: 'AUTH_REQUIRED',
      });
    }

    if (!hasRoleLevel(req.user.role, requiredRole)) {
      return res.status(403).json({
        success: false,
        message: `Role ${requiredRole} or higher required`,
        code: 'INSUFFICIENT_ROLE',
      });
    }

    next();
  };
};

export const requireOwnershipOrPermission = (resource, permission) => {
  return async (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
        code: 'AUTH_REQUIRED',
      });
    }

    if (hasPermission(req.user.role, permission)) {
      return next();
    }

    const resourceId = req.params.id || req.params.resourceId;
    if (!resourceId) {
      return res.status(400).json({
        success: false,
        message: 'Resource ID required',
        code: 'RESOURCE_ID_REQUIRED',
      });
    }

    try {
      const Model = (await import(`../models/${resource.charAt(0).toUpperCase() + resource.slice(1)}.js`)).default;
      const doc = await Model.findById(resourceId);

      if (!doc) {
        return res.status(404).json({
          success: false,
          message: 'Resource not found',
          code: 'RESOURCE_NOT_FOUND',
        });
      }

      const ownerField = doc.owner || doc.createdBy || doc.assignee;
      if (ownerField && ownerField.toString() === req.user._id.toString()) {
        return next();
      }

      return res.status(403).json({
        success: false,
        message: 'Access denied: not owner and insufficient permissions',
        code: 'ACCESS_DENIED',
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Error checking ownership',
        code: 'OWNERSHIP_CHECK_FAILED',
      });
    }
  };
};

export const getRolePermissions = (role) => {
  return rolePermissions[role] || [];
};

export const getAllRoles = () => {
  return Object.keys(roleHierarchy);
};

export default {
  hasPermission,
  hasRoleLevel,
  canAccessResource,
  requirePermission,
  requireRoleLevel,
  requireOwnershipOrPermission,
  getRolePermissions,
  getAllRoles,
  roleHierarchy,
  rolePermissions,
};