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
  similarity?: number | null;
  detectionConfidence?: number;
  detectionId?: string;
  confidence?: number | null;
  rankingScore?: number;
  provenance?: string;
}

export interface SuggestedServiceItem {
  targetId?: string;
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

export interface ObjectDetection {
  id: string;
  className: string;
  detectionConfidence: number;
  xyxy: [number, number, number, number];
  targets: TargetCandidateItem[];
}

export interface AiDiagnosisResponse {
  detections?: ObjectDetection[];
  recognitionSource?: string;
  detectorSupportStatus?: string;
  experimentalPreview?: boolean;
  requestId: string;
  hasMore?: boolean;
  status: 'suggested' | 'needs_more_info' | 'manual_selection' | 'unavailable';
  source: 'model' | 'manual' | 'unavailable';
  suggestedCategoryId: string | null;
  categoryName: string;
  suggestedTargetId?: string | null;
  suggestedTargetName?: string | null;
  suggestedServiceId: string | null;
  suggestedServiceName: string | null;
  confidence: number | null;
  detectedLabels: string[];
  recognitionStatus?: 'RECOGNIZED' | 'AMBIGUOUS' | 'UNKNOWN' | 'INVALID_IMAGE' | 'MODEL_UNAVAILABLE';
  similarity?: number | null;
  requiresConfirmation?: boolean;
  issueDescription?: string;
  target?: { id: string; name: string; slug?: string; categoryId?: string } | null;
  services?: SuggestedServiceItem[];
  needsMoreInfo?: boolean;
  decisionSource?: string;
  modelVersion?: string;
  reasonCodes?: string[];
  estimatedPriceRange: { min: number; max: number | null; formatted?: string } | null;
  estimatedPrice: { min: number | null; max: number | null };
  notes: string;
  imageUrl: string;
  requiresManualSelection: boolean;
  categoryCandidates?: CandidateItem[];
  targetCandidates?: TargetCandidateItem[];
  availableCategories: Array<{ id: string; name: string; basePrice?: number }>;
  aiTargetOptions?: Array<{ id: string; name: string; slug?: string }>;
  availableTargets?: Array<{ id: string; name: string; slug?: string; categoryId: string }>;
  availableServices: Array<{ id: string; name: string; basePrice: number; unit?: string }>;
  suggestedServices?: SuggestedServiceItem[];
}
