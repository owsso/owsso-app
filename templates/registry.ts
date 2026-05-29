import { brandMotionWebsiteV1 } from './brandMotionWebsite.v1.js'
import { sandboxV1 } from './sandbox.v1.js'
import type { PipelineTemplate } from './types.js'

const TEMPLATES = new Map<string, PipelineTemplate>([
  [brandMotionWebsiteV1.id, brandMotionWebsiteV1],
  [sandboxV1.id, sandboxV1],
])

export function getTemplateById(templateId: string): PipelineTemplate | null {
  return TEMPLATES.get(templateId) ?? null
}

export function listTemplates(): PipelineTemplate[] {
  return [...TEMPLATES.values()]
}

export { brandMotionWebsiteV1, sandboxV1 }
