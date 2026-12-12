import { Fragment, createElement, type ReactNode } from 'react';

/**
 * Standalone compatibility wrapper for Airo's editor-only content-list context.
 * Content values are compiled into virtual:content; this wrapper renders its
 * children unchanged in the exported application.
 */
export function ContentListContext({
  children,
}: {
  field: string;
  children: ReactNode;
}) {
  return createElement(Fragment, null, children);
}
