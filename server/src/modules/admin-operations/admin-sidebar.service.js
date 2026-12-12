import { Dependencies, Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';

@Injectable()
@Dependencies(PrismaService)
export class AdminSidebarService {
  constructor(prisma) {
    this.prisma = prisma;
  }

  async _countPendingFaceReviews() {
    const now = new Date();
    const workers = await this.prisma.workerProfile.findMany({
      where: { user: { role: 'WORKER' } },
      select: {
        id: true,
        faceState: { select: { epoch: true, lastVersion: true, consentedAt: true, withdrawnAt: true } },
        biometricTemplates: {
          orderBy: { version: 'desc' },
          take: 1,
          select: {
            version: true,
            epoch: true,
            revokedAt: true,
            deletedAt: true,
            review: { select: { revokedAt: true, workerId: true, epoch: true, kind: true, evidenceReference: true } },
            enrollmentEvidence: { select: { expiresAt: true, deletedAt: true } },
          },
        },
      },
    });
    return workers.filter((w) => {
      const tpl = w.biometricTemplates[0], st = w.faceState;
      const active = tpl && !tpl.revokedAt && !tpl.deletedAt && tpl.epoch === st?.epoch && tpl.version === st?.lastVersion;
      if (!active || !st?.consentedAt || st?.withdrawnAt) return false;
      const rev = tpl.review;
      const trusted = rev && !rev.revokedAt && rev.workerId === w.id && rev.epoch === tpl.epoch && /^(remote|supervised):/.test(rev.evidenceReference || '');
      const ev = tpl.enrollmentEvidence;
      return !trusted && ev && !ev.deletedAt && ev.expiresAt > now;
    }).length;
  }

  async getBadges() {
    const [
      pendingWorkers,
      pendingWorkerServices,
      pendingFaceReviews,
      pendingBankAccounts,
      pendingWalletRequests,
      openDisputeTickets,
      unlinkedDisputedOrders,
      openSupportTickets,
      unreadFeedbacks,
    ] = await Promise.all([
      this.prisma.workerProfile.count({ where: { approvalStatus: 'PENDING' } }),
      this.prisma.workerService.count({ where: { approvalStatus: 'PENDING', worker: { approvalStatus: 'APPROVED' } } }),
      this._countPendingFaceReviews(),
      this.prisma.workerBankAccountVersion.count({ where: { status: 'PENDING' } }),
      this.prisma.workerWalletRequest.count({ where: { status: 'PENDING' } }),
      this.prisma.supportTicket.count({ where: { category: 'DISPUTE', status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
      this.prisma.order.count({ where: { status: 'DISPUTED', supportTickets: { none: { category: 'DISPUTE' } } } }),
      this.prisma.supportTicket.count({ where: { category: { not: 'DISPUTE' }, status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
      this.prisma.feedback.count({ where: { status: 'NEW' } }),
    ]);

    return {
      workers: pendingWorkers,
      'worker-services': pendingWorkerServices,
      'face-reviews': pendingFaceReviews,
      'bank-accounts': pendingBankAccounts,
      payments: pendingWalletRequests,
      disputes: openDisputeTickets + unlinkedDisputedOrders,
      support: openSupportTickets,
      feedback: unreadFeedbacks,
    };
  }
}
