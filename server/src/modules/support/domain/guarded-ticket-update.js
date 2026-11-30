// Atomic compare-and-set on a ticket + one audit history row in the same transaction.
// Returns false (or throws `conflict`) when the guard no longer matches (concurrent update).
export function guardedTicketUpdate(
  prisma,
  { where, data, history, conflict },
) {
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.supportTicket.updateMany({
      where,
      data: { ...data, version: { increment: 1 } },
    });
    if (!count) {
      if (conflict) throw conflict;
      return false;
    }
    await tx.supportTicketHistory.create({ data: history });
    return true;
  });
}
