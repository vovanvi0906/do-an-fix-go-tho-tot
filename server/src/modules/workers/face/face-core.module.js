import { FaceReadyGuard } from './face-ready.guard';
import { Module } from '@nestjs/common';
import { PrismaModule } from '../../../infrastructure/database/prisma.module';
import { AiModule } from '../../ai/ai.module';
import { FaceCoreService } from './face-core.service';
import { SupervisedFaceCoreService } from './supervised-face-core.service';
import { FaceEvidenceGateway } from './face-evidence.gateway';
import { FaceCoreController, FaceReviewController } from './face-core.controller';
import { FaceLabController } from './face-lab.controller';
import { FaceLabDebugGuard } from './face-lab.guard';
import { FaceLabInspectorService } from './face-lab-inspector.service';
import { FaceReviewGateway } from './face-review.gateway';
import { FaceReviewManagementController } from './face-review-management.controller';
import { FaceReviewManagementService } from './face-review-management.service';
@Module({ imports: [PrismaModule, AiModule], controllers: [FaceCoreController, FaceReviewController, FaceLabController, FaceReviewManagementController],
  providers: [{ provide: FaceCoreService, useClass: SupervisedFaceCoreService }, FaceReviewManagementService, FaceReviewGateway, FaceEvidenceGateway, FaceReadyGuard, FaceLabDebugGuard, FaceLabInspectorService], exports: [FaceCoreService] })
export class FaceCoreModule {}
