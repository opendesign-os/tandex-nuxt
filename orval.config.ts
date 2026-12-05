import { defineConfig } from 'orval'

export default defineConfig({
  tandem: {
    input: {
      target: 'contracts/tandem.json',
      filters: { mode: 'exclude', tags: ['applications', 'plugin', 'auth', 'organizations', 'platform', 'prices', 'exclusions'], operationIds: ['health'] },
    },
    output: {
      mode: 'tags',
      workspace: 'app/queries/api',
      target: 'index.ts',
      indexFiles: true,
      workspaceExports: (exports) => exports.filter((path) => !path.includes('models')),
      schemas: { path: '../../models/api', type: 'zod', mode: 'single', importPath: '~/models/api' },
      schemaFileExtension: '.ts',
      client: 'vue-query',
      packageJson: 'package.json',
      clean: true,
      override: { mutator: { path: '../../utils/tandem.ts', name: 'tandem' }, fetch: { includeHttpResponseReturnType: false, forceSuccessResponse: true } },
    },
  },
})
