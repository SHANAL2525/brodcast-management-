import type { Stage } from '../../domain/models'

export const stageLabels: Record<Stage, string> = {
  shooting: 'Shooting', editing: 'Editing', preview: 'Producer Preview', approval: 'Producer Approval',
  telecastHandover: 'Telecast Handover', socialHandover: 'Social Media Handover', socialUpload: 'Social Media Upload',
}
