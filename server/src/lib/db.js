/** True when a Supabase error means "that table doesn't exist yet" (migration not run). */
export function isMissingTable(error) {
  if (!error) return false
  return (
    error.code === 'PGRST205' ||
    error.code === '42P01' ||
    /could not find the table|relation .* does not exist/i.test(error.message || '')
  )
}

export const MIGRATION_HINT = 'This feature needs database migration 004 (supabase/migrations/004_content_backend.sql).'
