export interface FocusBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CandidateItem {
  id: string;
  name: string;
  slug?: string;
  confidence: number;
  provenance?: string;
}

export interface TargetCandidateItem {
  targetId: string;
  targetName: string;
  targetCategory: string;
  similarity?: number;
  confidence: number;
  provenance?: string;
}

export interface SuggestedServiceItem {
  id: string;
  name: string;
  slug?: string;
  basePrice: number;
  maxPrice?: number | null;
  unit?: string;
  confidence?: number | null;
  rankingScore?: number;
  matchScore?: number;
  reason?: string;
  provenance?: string;
}

export interface AiDiagnosisResponse {
  requestId: string;
  symptomCatalogEnabled?: boolean;
  selectedSymptomIds?: string[];
  hasMore?: boolean;
  status: 'suggested' | 'needs_more_info' | 'manual_selection' | 'unavailable';
  source: 'model' | 'rules' | 'manual' | 'unavailable';
  suggestedCategoryId: string | null;
  categoryName: string;
  suggestedTargetId?: string | null;
  suggestedTargetName?: string | null;
  suggestedServiceId: string | null;
  suggestedServiceName: string | null;
  suggestedServiceConfidence: number | null;
  confidence: number | null;
  detectedLabels: string[];
  observableSigns?: string[];
  observableAnalysis?: {
    status: 'disabled' | 'unavailable' | 'no_detection' | 'proposed';
    labelStatus: 'AI_UNVERIFIED';
    modelVersion?: string | null;
    contextStatus?: 'unsupported_category' | 'category_scoped' | 'unscoped' | null;
    releaseSha256?: string | null;
    degradedModels?: string[];
    unavailableSigns?: Array<{ code: string; name: string; reason: 'insufficient_development_quality' }>;
    evaluationStatus?: 'development_only' | 'limited_scope_evaluated';
    evaluationSampleCount?: number;
    absenceMeans: 'NOT_DETECTED_DOES_NOT_MEAN_NORMAL';
    coverage?: Array<{ categorySlug: string; status: 'experimental_sign_proposals' | 'no_domain_dataset'; signCodes: string[] }>;
    proposals: Array<{ code: string; name: string; definition: string; confidence: number; xyxy: number[]; objectId: null; modelId?: string; geometryType?: 'visible_region' | 'device_context'; relatedServiceGroups?: string[] }>;
  };
  reportedSymptoms?: string[];
  needsMoreInfo?: boolean;
  decisionSource?: string;
  modelVersion?: string;
  reasonCodes?: string[];
  estimatedPriceRange: { min: number; max: number | null; formatted?: string } | null;
  estimatedPrice: { min: number; max: number | null };
  notes: string;
  imageUrl: string;
  requiresManualSelection: boolean;
  questions: Array<{ id: string; label: string; options: Array<{ value: string; label: string; code?: string; kind?: 'VISUAL_OBSERVABLE' | 'USER_REPORTED' | 'REQUIRES_TECHNICIAN_CHECK' }> }>;
  categoryCandidates?: CandidateItem[];
  targetCandidates?: TargetCandidateItem[];
  availableCategories: Array<{ id: string; name: string; basePrice: number }>;
  aiTargetOptions?: Array<{ id: string; name: string; slug?: string }>;
  availableTargets?: Array<{ id: string; name: string; slug?: string; categoryId: string }>;
  availableServices: Array<{ id: string; name: string; basePrice: number; unit?: string }>;
  suggestedServices?: SuggestedServiceItem[];
  visualAnalysisStatus?: 'disabled' | 'unavailable' | 'no_evidence' | 'no_approved_match' | 'suggestions';
  visualServiceSuggestions?: Array<SuggestedServiceItem & {
    categoryId: string; targetId: string; targetName: string;
    requiresUserConfirmation: true; requiresInspection: true;
    visualEvidence: Array<{code:string;name:string;boxes:Array<{xyxy:number[];confidence:number;objectId:string}>}>;
  }>;
}
