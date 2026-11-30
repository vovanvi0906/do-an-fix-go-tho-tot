import { generateTicketCode } from './support-ticket-code';
import { sanitizeTechnicalContext } from './technical-context';

// Ticket + attachments + CREATED history as one nested (atomic) Prisma create.
export function ticketCreateData(user, dto, uploaded) {
  return {
    ticketCode: generateTicketCode(),
    requesterId: user.id,
    requesterRole: user.role,
    orderId: dto.orderId || null,
    category: dto.category,
    subject: dto.subject,
    description: dto.description,
    technicalContext:
      sanitizeTechnicalContext(dto.category, dto.technicalContext) ?? undefined,
    clientRequestId: dto.clientRequestId,
    requesterReadAt: new Date(),
    attachments: {
      create: uploaded.map((a) => ({ ...a, uploadedById: user.id })),
    },
    histories: {
      create: { action: 'CREATED', toStatus: 'OPEN', actorId: user.id },
    },
  };
}
