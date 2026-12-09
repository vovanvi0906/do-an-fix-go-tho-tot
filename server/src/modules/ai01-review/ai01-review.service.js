import fs from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { datasetLimits } from './dataset-upload';
import { DatasetOptionsDto } from './dto/dataset-options.dto';
import path from 'node:path';
import { Injectable, Dependencies, BadRequestException, ForbiddenException, ServiceUnavailableException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { readPolicy, principalFor, requireOperation, soloPrincipalFor } from './ai01-policy';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { ImportImageDto } from './dto/import-image.dto';
import { LabelBrowserQueryDto } from './dto/label-browser-query.dto';
import { ReviewEngine } from './review-engine';
import { ReviewActionDto } from './dto/review-action.dto';
const SERVER = path.resolve(__dirname, '../../..');
const MUTATIONS = new Set(['mapping', 'annotate', 'adjudicate', 'save_provenance', 'export', 'solo_mapping', 'solo_annotate', 'solo_confirm', 'solo_save_provenance', 'solo_export', 'fast_save', 'fast_check', 'fast_export', 'fast_quality_save', 'fast_quality_export']);
const READS = new Set(['overview', 'items', 'catalog', 'mappings', 'adjudication', 'provenance', 'related', 'readiness', 'history', 'solo_catalog', 'solo_items', 'solo_mappings', 'solo_detail', 'solo_related', 'solo_readiness', 'fast_catalog', 'fast_items', 'fast_label_options', 'fast_label_items', 'fast_label_queue', 'fast_detail', 'fast_mappings', 'fast_readiness', 'fast_preparation', 'fast_quality_overview', 'fast_quality_detail', 'management_status']);
function rejectIdentity(value) {
  if (!value || typeof value !== 'object') return;
  for (const [key, item] of Object.entries(value)) {
    if (['reviewerId', 'userId', 'role', 'principal', 'authenticatedPrincipal', 'expert'].includes(key)) throw new BadRequestException('Không gửi reviewerId/role/danh tính; server lấy từ tài khoản FixGo.');
    rejectIdentity(item);
  }
}
@Injectable()
@Dependencies(PrismaService)
export class Ai01ReviewService {
  constructor(prisma) {
    this.prisma = prisma;
    this.config = { enabled: process.env.AI01_REVIEW_ENABLED === 'true', policyFile: process.env.AI01_REVIEW_POLICY_FILE || path.join(SERVER, 'config/ai01-review.example.json'), python: process.env.AI01_REVIEW_PYTHON || path.resolve(SERVER, '../ai-service/.venv/bin/python'), script: path.join(SERVER, 'scripts/ai01/review_bridge.py'), pilotDir: process.env.AI01_PILOT_DIR, stateDir: process.env.AI01_REVIEW_STATE_DIR };
    this.engine = new ReviewEngine(this.config);
  }
  onModuleDestroy() { this.engine.close(); }
  access(user) {
    const id = String(user.userId || user.id).toLowerCase(), admin = user.role === 'ADMIN';
    if (admin) {
      const principal = soloPrincipalFor(user);
      return { enabled: this.config.enabled, assigned: true, canManagePermissions: true, canUseSolo: true, recognitionEnabled: true,
        userId: id, role: principal.role, expert: false, mode: 'SOLO_THESIS',
        message: this.config.enabled ? 'ACTIVE / ADMIN có toàn quyền quản lý AI trong chế độ SOLO.' : 'Module AI-01 chưa được bật trên backend.' };
    }
    const policy = readPolicy(this.config.policyFile), assignment = policy.users.get(id);
    const principal = assignment ? principalFor(user, policy) : null;
    return { enabled: this.config.enabled, assigned: Boolean(principal), canManagePermissions: false, canUseSolo: false,
      userId: id, role: principal?.role || null, expert: principal?.expert || false,
      message: !assignment ? 'Tài khoản chưa được phân công AI.' : 'Vai trò AI được xác minh tại backend.' };
  }

  principal(user, operation) {
    if (operation === 'management_status') {
      if (user.role !== 'ADMIN') throw new ForbiddenException('ADMIN_REQUIRED');
      return soloPrincipalFor(user);
    }
    if (!this.config.enabled || !this.config.pilotDir || !this.config.stateDir) throw new ServiceUnavailableException('AI01_SETUP_REQUIRED: Module/dataset/state chưa được cấu hình.');
    if (operation.startsWith('solo_') || operation.startsWith('fast_') || operation === 'management_status') {
      if (user.role !== 'ADMIN') throw new ForbiddenException('Gán nhãn phát triển một người chỉ dành cho ADMIN active.');
      return soloPrincipalFor(user);
    }
    const principal = principalFor(user, readPolicy(this.config.policyFile)); requireOperation(principal, operation); return principal;
  }
  async objectRecognitionStatus() {
    const base = process.env.AI_SERVICE_URL || 'http://localhost:8000';
    try {
      const [healthResponse, catalogResponse] = await Promise.all([
        fetch(`${base}/health`, {signal: AbortSignal.timeout(2500)}),
        fetch(`${base}/ai/v2/catalog/status`, {signal: AbortSignal.timeout(2500)}),
      ]);
      if (!healthResponse.ok || !catalogResponse.ok) throw new Error('unavailable');
      const health = await healthResponse.json(), catalog = await catalogResponse.json();
      return { status:'online', models:{ clip:health.models_loaded?.clip === true,
        yoloClassifier:health.models_loaded?.yolo_cls === true }, catalog };
    } catch { return {status:'unavailable',models:{clip:false,yoloClassifier:false},catalog:null}; }
  }

  async read(user, operation, query = {}) {
    if (!READS.has(operation)) throw new BadRequestException('Không có thao tác đọc này.');
    const principal = this.principal(user, operation);
    if (operation === 'management_status') return {
      mode: 'SOLO_THESIS',
      recognition: await this.objectRecognitionStatus(),
      labeling: { supported: true, source: 'TASK03B + FastReview', exportType: 'solo-development' },
      training: { supported: false, status: 'not_integrated', cliSource: 'server/scripts/ai01/train_prepared.py',
        reason: 'Đã có pipeline CLI kiểm dataset và cấu hình thử nghiệm nguồn riêng. Admin Web chưa có job API training/fine-tuning; trang này không khởi chạy training.' },
      evaluation: { supported: false, status: 'not_integrated', cliSource: 'ai-service/eval/ai01/runner.py',
        reason: 'Có protocol/runner/metrics CLI; chưa có API quản lý tập test độc lập hoặc kho kết quả model đã xác minh.',
        precision: null, recall: null, f1: null, officialRuns: [] },
      deployment: { supported: false, status: 'not_integrated',
        reason: 'Chưa có model registry, API thử inference cách ly, activation hoặc rollback. Production model được giữ nguyên.' },
    };
    if (operation.startsWith('fast_label_')) {
      const dto = plainToInstance(LabelBrowserQueryDto, query);
      if (validateSync(dto, {whitelist:true, forbidNonWhitelisted:true}).length) throw new BadRequestException('Bộ lọc hoặc phân trang không hợp lệ.');
      let categories, targets;
      try {
        [categories, targets] = await Promise.all([
          this.prisma.serviceCategory.findMany({where:{isActive:true},select:{id:true,name:true,isActive:true},orderBy:{name:'asc'}}),
          this.prisma.serviceTarget.findMany({where:{isActive:true,category:{isActive:true}},select:{id:true,name:true,categoryId:true,isActive:true},orderBy:{name:'asc'}}),
        ]);
      } catch { throw new ServiceUnavailableException('Chưa đọc được taxonomy FixGo từ database. Hãy thử lại.'); }
      return this.engine.call(principal, operation, {...dto, catalog:{categories,targets}});
    }
    const payload = {};
    if (['adjudication', 'provenance', 'related', 'solo_detail', 'solo_related', 'fast_detail', 'fast_quality_detail'].includes(operation)) { if (!/^img-\d{5}$/.test(query.imageId || '')) throw new BadRequestException('ID ảnh không hợp lệ.'); payload.imageId = query.imageId; }
    return this.engine.call(principal, operation, payload);
  }
  datasetOptions(body) {
    const dto=plainToInstance(DatasetOptionsDto,body);
    if(validateSync(dto,{whitelist:true,forbidNonWhitelisted:true}).length)throw new BadRequestException('Thông tin nguồn dataset, danh mục hoặc class mapping không hợp lệ.');
    return dto;
  }
  async datasetCatalog() {
    const [categories,targets]=await Promise.all([
      this.prisma.serviceCategory.findMany({where:{isActive:true},select:{id:true,name:true,slug:true,isActive:true}}),
      this.prisma.serviceTarget.findMany({where:{isActive:true,category:{isActive:true}},select:{id:true,name:true,slug:true,categoryId:true,isActive:true}}),
    ]);return {categories,targets};
  }
  async previewDataset(user,files=[],body) {
    let folder;
    try {
      const principal=this.principal(user,'fast_dataset_preview'), options=this.datasetOptions(body), limits=datasetLimits();
      if(!files.length||files.length>limits.maxImages||files.reduce((n,f)=>n+f.size,0)>limits.maxUploadBytes)throw new BadRequestException('Dataset thiếu file hoặc vượt giới hạn dung lượng/số file.');
      const batchId=randomUUID();folder=path.join(this.config.stateDir,'dataset-import-v1',batchId);
      await fs.mkdir(path.join(folder,'input'),{recursive:true,mode:0o700});
      const inputs=[];
      for(const [i,f] of files.entries()) { const name=String(i);await fs.copyFile(f.path,path.join(folder,'input',name));inputs.push({stored:name,name:f.originalname,size:f.size}); }
      const result=await this.engine.call(principal,'fast_dataset_preview',{batchId,inputs,options,catalog:await this.datasetCatalog(),limits});
      folder=null;return result;
    } finally {
      await Promise.all(files.map(f=>fs.unlink(f.path).catch(()=>{})));
      if(folder)await fs.rm(folder,{recursive:true,force:true});
    }
  }
  async datasetOperation(user,action,batchId,itemId=null,body={}) {
    const principal=this.principal(user,'fast_dataset_'+action);
    if(!/^[0-9a-f-]{36}$/.test(batchId)||itemId!==null&&!/^item-\d{4}$/.test(itemId))throw new BadRequestException('Mã lô/ảnh không hợp lệ.');
    const payload={batchId};
    if(action==='validate')Object.assign(payload,{options:this.datasetOptions(body),catalog:await this.datasetCatalog()});
    if(action==='commit')Object.assign(payload,{itemId,catalog:await this.datasetCatalog()});
    return this.engine.call(principal,'fast_dataset_'+action,payload);
  }
  async importImage(user,file,body) {
    const principal=this.principal(user,'fast_import_image');
    if(!file?.buffer?.length||file.buffer.length>10*1024*1024)throw new BadRequestException('Cần chọn ảnh JPG/PNG/WebP tối đa 10 MB.');
    const dto=plainToInstance(ImportImageDto,body);
    if(validateSync(dto,{whitelist:true,forbidNonWhitelisted:true}).length)throw new BadRequestException('Cần danh mục, nguồn, quyền ảnh, mã nhóm và xác nhận ảnh không thuộc bộ test.');
    const [categories,targets]=await Promise.all([
      this.prisma.serviceCategory.findMany({where:{isActive:true},select:{id:true,name:true,isActive:true}}),
      this.prisma.serviceTarget.findMany({where:{isActive:true,category:{isActive:true}},select:{id:true,name:true,categoryId:true,isActive:true}}),
    ]);
    return this.engine.call(principal,'fast_import_image',{...dto,filename:file.originalname,mime:file.mimetype,content:file.buffer.toString('base64'),catalog:{categories,targets}});
  }
  async mutate(user, operation, body) {
    if (!MUTATIONS.has(operation)) throw new BadRequestException('Không có thao tác ghi này.');
    const principal = this.principal(user, operation);
    const dto = plainToInstance(ReviewActionDto, body);
    if (validateSync(dto, { whitelist: true, forbidNonWhitelisted: true }).length) throw new BadRequestException('Chỉ chấp nhận payload quyết định review hợp lệ.');
    rejectIdentity(dto.payload);
    if (Buffer.byteLength(JSON.stringify(dto.payload)) > 128000) throw new BadRequestException('Nội dung review quá lớn.');
    return this.engine.call(principal, operation, dto.payload);
  }
  async binary(user, operation, payload) {
    const principal = this.principal(user, operation);
    if (['image', 'related_image', 'solo_image', 'solo_related_image', 'fast_image', 'fast_quality_image'].includes(operation)) {
      if (!/^img-\d{5}$/.test(payload.imageId || '')) throw new BadRequestException('ID ảnh không hợp lệ.');
      if (['related_image', 'solo_related_image'].includes(operation) && !/^\d{1,6}$/.test(payload.memberId || '')) throw new BadRequestException('ID ảnh liên quan không hợp lệ.');
    } else if (['solo_download', 'fast_download'].includes(operation)) {
      if (!/^solo-development-[0-9TZ]+\.jsonl$/.test(payload.file || '')) throw new BadRequestException('Bản xuất một người không hợp lệ.');
    } else if (operation !== 'download' || !/^approved-development-[0-9TZ]+\.jsonl$/.test(payload.file || '')) throw new BadRequestException('Artifact không hợp lệ.');
    return this.engine.call(principal, operation, payload);
  }
}
