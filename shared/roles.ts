export type Kind = 'tenant' | 'role' | 'user'

export interface Grant {
  roles: readonly string[]
  mapping: Readonly<Record<string, readonly string[]>>
  kind?: Kind
}

export const grants = ({ roles, mapping, kind }: Grant) => [...new Set((kind === 'tenant' ? ['admin'] : roles).flatMap((role) => mapping[role] ?? []))]
