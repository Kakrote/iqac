export type PublishStatus = "published" | "draft";

export type AccreditationCategory =
  | "Accreditation"
  | "Ranking"
  | "Approval"
  | "Membership";

export interface AccreditationRecord {
  id: number;
  label: string;
  category: AccreditationCategory;
  grade: string;
  asset: string;
  mediaId: number | null;
  altText: string;
  description: string;
  linkUrl: string;
  sortOrder: number;
  status: PublishStatus;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AccreditationBadgePublic {
  id?: number;
  label: string;
  asset: string;
  category?: string;
  grade?: string;
  altText?: string;
  description?: string;
  linkUrl?: string;
  isFeatured?: boolean;
}

export interface AccreditationInput {
  label: string;
  category?: AccreditationCategory;
  grade?: string;
  asset: string;
  mediaId?: number | null;
  altText?: string;
  description?: string;
  linkUrl?: string;
  sortOrder?: number;
  status?: PublishStatus;
  isFeatured?: boolean;
}

export type CmsFieldType =
  | "text"
  | "textarea"
  | "url"
  | "image"
  | "pdf"
  | "select"
  | "boolean"
  | "number";

export interface CmsFieldDefinition {
  key: string;
  label: string;
  type: CmsFieldType;
  required?: boolean;
  placeholder?: string;
  options?: string[];
  helperText?: string;
}

export interface CmsEntryRecord {
  id: number;
  moduleSlug: string;
  entryType: string;
  title: string;
  data: Record<string, unknown>;
  mediaId: number | null;
  sortOrder: number;
  status: PublishStatus;
  createdAt: string;
  updatedAt: string;
}

export interface MediaAssetMeta {
  id: number;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  moduleSlug: string;
  url: string;
  createdAt: string;
}

export interface CmsAuditLogRecord {
  id: number;
  moduleSlug: string;
  action: string;
  entityId: string | null;
  summary: string;
  createdAt: string;
}

export type CmsModuleGroup = "Homepage" | "Rankings & Docs" | "Governance" | "Global";

export interface CmsModuleDefinition {
  slug: string;
  name: string;
  shortName: string;
  group: CmsModuleGroup;
  description: string;
  routePath: string;
  jsonSource: string;
  dedicatedRoute?: string;
  itemLabel: string;
  fields: CmsFieldDefinition[];
  entryTypes?: { value: string; label: string }[];
}
