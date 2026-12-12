import { Bind, Body, Controller, Dependencies, Get, Header, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CommissionPolicyDto } from './dto/commission-policy.dto';
import { validateInput } from '../support/domain/validate-input';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { AdminCommissionsService } from './admin-commissions.service';
import { AdminFinanceService } from './admin-finance.service';
import { AdminFinanceReconcileService } from './admin-finance-reconcile.service';

@ApiTags('admin-finance-commissions')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Dependencies(AdminCommissionsService, AdminFinanceService, AdminFinanceReconcileService)
export class AdminFinanceController {
  constructor(commissions, finance, reconcile) {
    this.commissions = commissions;
    this.finance = finance;
    this.reconcile = reconcile;
  }

  @Get('commissions/summary')
  @ApiOperation({ summary: 'Tổng quan GMV, hoa hồng dự kiến/ghi nhận/đã thu và chính sách hiện hành' })
  @Bind(Query())
  commissionSummary(query) {
    return this.commissions.summary(query);
  }

  @Patch('commissions/policy')
  @ApiOperation({ summary: 'Đổi tỷ lệ hoa hồng áp dụng cho các đơn được tạo sau khi lưu' })
  @ApiBody({ type: CommissionPolicyDto })
  @Bind(Body())
  async updateCommissionPolicy(body) {
    return { success: true, data: await this.commissions.updatePolicy(validateInput(CommissionPolicyDto, body)) };
  }

  @Get('commissions')
  @ApiOperation({ summary: 'Danh sách hoa hồng theo đơn hàng (phân trang server-side)' })
  @Bind(Query())
  listCommissions(query) {
    return this.commissions.list(query);
  }

  @Get('commissions/analytics')
  @ApiOperation({ summary: 'Phân tích hoa hồng theo thời gian, danh mục và đối tác thợ' })
  @Bind(Query())
  commissionAnalytics(query) {
    return this.commissions.analytics(query);
  }

  @Get('commissions/export')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Xuất báo cáo hoa hồng CSV' })
  @Bind(Query())
  exportCommissions(query) {
    return this.commissions.exportCsv(query);
  }

  @Get('finance/payments')
  @ApiOperation({ summary: 'Danh sách giao dịch thanh toán đơn hàng' })
  @Bind(Query())
  listPayments(query) {
    return this.finance.payments(query);
  }

  @Get('finance/ledger')
  @ApiOperation({ summary: 'Sổ cái biến động ví ký quỹ thợ' })
  @Bind(Query())
  listLedger(query) {
    return this.finance.ledger(query);
  }

  @Get('finance/reconciliation')
  @ApiOperation({ summary: 'Đối soát read-only số dư ví vs tổng ledger và chứng từ ngân hàng' })
  reconciliation() {
    return this.reconcile.reconciliation();
  }
}
