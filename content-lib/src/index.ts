import type { ReactNode } from 'react';

/**
 * Standalone compatibility wrapper for Airo's editor-only content-list context.
 * The content values themselves are compiled into the virtual:content module;
 * this wrapper intentionally renders children unchanged in exported deployments.
 */
export function ContentListContext({
  children,
}: {
  field: string;
  children: ReactNode;
}) {
  return <>{children}</>;
}
