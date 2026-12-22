/**
 * Normalize record lifecycle fields without conflating inactive and deleted.
 * is_deleted takes precedence; is_active is a deletion fallback only when
 * the entity has no is_deleted field in its schema.
 */
export function getRecordState(record, schemaFields = []) {
  const hasDeleted = schemaFields.includes('is_deleted') || Object.prototype.hasOwnProperty.call(record || {}, 'is_deleted');
  const hasActive = schemaFields.includes('is_active') || Object.prototype.hasOwnProperty.call(record || {}, 'is_active');
  if (hasDeleted && Boolean(record?.is_deleted)) return 'deleted';
  if (hasDeleted) return hasActive && record?.is_active === false ? 'inactive' : 'active';
  if (hasActive) return record?.is_active === false ? 'inactive_or_deleted' : 'active';
  return 'unknown';
}

export function getSoftDeletePayload(record, schemaFields = []) {
  const hasDeleted = schemaFields.includes('is_deleted') || Object.prototype.hasOwnProperty.call(record || {}, 'is_deleted');
  const hasActive = schemaFields.includes('is_active') || Object.prototype.hasOwnProperty.call(record || {}, 'is_active');
  if (hasDeleted) return { is_deleted: 1, ...(hasActive ? { is_active: 0 } : {}) };
  if (hasActive) return { is_active: 0 };
  return null;
}
