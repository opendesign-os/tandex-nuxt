import type { Option } from '~/components'
import { flatten, nest } from '~/common'

interface Branch {
  path: string
  parent: string | null
  name: string
}

export const branches = (units: Branch[]): Option[] =>
  flatten(nest(units, (a, b) => a.name.localeCompare(b.name))).map(({ node, depth }) => ({ value: node.path, label: node.name, detail: node.path, depth }))
