from typing import List, Optional, Literal, Dict, Any
from pydantic import BaseModel, Field

class CategoryCandidate(BaseModel):
    id: str
    slug: str
    name: str
    confidence: float
    provenance: str = 'category_support'

class TargetCandidate(BaseModel):
    targetId: str
    targetName: str
    targetCategory: str
    similarity: Optional[float] = None
    detectionConfidence: Optional[float] = None
    detectionId: Optional[str] = None
    rankingScore: float
    margin: Optional[float] = None
    comparisons: int = 0
    provenance: str = 'clip_global_cosine'

class DiagnosisV2Request(BaseModel):
    imageUrl: Optional[str] = None
    description: Optional[str] = ''

class DiagnosisV2Response(BaseModel):
    recognitionStatus: Literal['RECOGNIZED','AMBIGUOUS','UNKNOWN','INVALID_IMAGE','MODEL_UNAVAILABLE'] = 'MODEL_UNAVAILABLE'
    suggestedCategoryId: Optional[str] = None
    suggestedCategoryName: Optional[str] = None
    suggestedTargetId: Optional[str] = None
    suggestedTargetName: Optional[str] = None
    categoryCandidates: List[CategoryCandidate] = Field(default_factory=list)
    targetCandidates: List[TargetCandidate] = Field(default_factory=list)
    similarity: Optional[float] = None
    confidence: None = None  # No calibrated probability is available.
    detectedLabels: List[str] = Field(default_factory=list)
    requiresConfirmation: bool = True
    decision_source: str = 'unavailable'
    engine: str = 'unavailable'
    model_version: str = 'fixgo-object-v1'
    modelInfo: Dict[str, Any] = Field(default_factory=lambda: {'objectRecognition':'CLIP ViT-B/32', 'categoryClassification':'YOLOv8n-cls FixGo'})
    recognitionSource: str = 'clip_global_cosine'
    detectorSupportStatus: str = 'DISABLED'
    detections: List[Dict[str, Any]] = Field(default_factory=list)
    notes: str = ''

class CatalogSyncResponse(BaseModel):
    status: str
    version: str
    categoryCount: int
    targetCount: int
