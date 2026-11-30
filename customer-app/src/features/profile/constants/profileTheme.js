import { lightColors } from '../../../theme';

export const PROFILE_COLORS = lightColors;

export const buildAccountMenuItems = (colors = lightColors) => [
  {
    id: 'edit',
    nativeID: 'btn-profile-edit',
    icon: 'create-outline',
    iconColor: colors.primary,
    iconBg: colors.primaryLight,
    title: 'Chỉnh sửa thông tin',
    subtitle: 'Họ tên, số điện thoại, email & ảnh đại diện',
    route: '/(user)/profile/edit',
  },
  {
    id: 'wallet',
    nativeID: 'btn-profile-wallet',
    icon: 'wallet-outline',
    iconColor: colors.emerald,
    iconBg: colors.emeraldLight,
    title: 'Ví FixGo',
    subtitle: 'Quản lý số dư, nạp rút & phương thức thanh toán',
    route: '/(user)/profile/wallet',
  },
  {
    id: 'vouchers',
    nativeID: 'btn-profile-vouchers',
    icon: 'pricetag-outline',
    iconColor: colors.amber,
    iconBg: colors.amberLight,
    title: 'Mã giảm giá',
    subtitle: 'Ưu đãi dịch vụ và mã khuyến mãi của bạn',
    route: '/(user)/profile/vouchers',
  },
];

export const buildPreferenceMenuItems = (colors = lightColors) => [
  {
    id: 'settings',
    nativeID: 'btn-profile-settings',
    icon: 'settings-outline',
    iconColor: colors.indigo,
    iconBg: colors.indigoLight,
    title: 'Cài đặt',
    subtitle: 'Thông báo, quyền vị trí, bảo mật & bộ nhớ đệm',
    route: '/common/settings',
  },
  {
    id: 'help',
    nativeID: 'btn-profile-help',
    icon: 'chatbox-ellipses-outline',
    iconColor: colors.teal,
    iconBg: colors.tealLight,
    title: 'Đóng góp ý kiến & Hỗ trợ',
    subtitle: 'Tổng đài 24/7, gửi góp ý & xem phản hồi từ Admin',
    route: '/common/help',
  },
];
