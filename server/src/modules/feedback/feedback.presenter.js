export const FEEDBACK_USER_SELECT = {
  id: true,
  name: true,
  phone: true,
  email: true,
  role: true,
  customerProfile: { select: { fullName: true } },
};

export function formatFeedback(row) {
  const fullName = row.user?.customerProfile?.fullName || row.user?.name || 'Khách hàng FixGo';
  const adminName = row.repliedBy?.name || 'Quản trị viên FixGo';
  return {
    id: row.id,
    feedbackCode: row.feedbackCode,
    category: row.category,
    title: row.title,
    content: row.content,
    status: row.status,
    adminReply: row.adminReply,
    readAt: row.readAt,
    repliedAt: row.repliedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    sender: row.user
      ? { id: row.user.id, fullName, phone: row.user.phone, email: row.user.email, role: row.user.role }
      : undefined,
    repliedByName: row.repliedBy ? adminName : null,
  };
}
