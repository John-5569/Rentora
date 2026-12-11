import mongoose from 'mongoose';
import { applyJsonTransform } from './plugins/jsonTransform.js';

const auditLogSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    action: { type: String, required: true },
    entityType: { type: String, required: true },
    entityId: { type: mongoose.Schema.Types.ObjectId },
    metadata: mongoose.Schema.Types.Mixed,
    ipAddress: String
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

auditLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });
auditLogSchema.index({ actor: 1, createdAt: -1 });

applyJsonTransform(auditLogSchema);

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
