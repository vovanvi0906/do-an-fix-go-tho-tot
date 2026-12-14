import React from 'react';
import { StyleSheet } from 'react-native';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import BookingFlowScreen from '../app/(user)/booking/create-booking';
import { useAuth } from '../src/features/auth';
import { useBooking } from '../src/features/booking/hooks/useBooking';
import { useAppTheme } from '../src/theme';
import { darkColors, lightColors } from '../src/theme/palettes';
import { orderService } from '../src/services/api/orderService';
import { customerAddressService } from '../src/features/profile/services/customerAddressService';
jest.mock('../src/features/profile/services/customerAddressService', () => ({
  customerAddressService: { getDefault: jest.fn() },
  addressText: (address) => address?.street || '',
}));
import { scheduledArrivalDate, formatArrivalWindow,
} from '../src/features/booking/utils/arrivalWindow';

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons', FontAwesome: 'FontAwesome',
}));
jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn(), replace: jest.fn() }), useLocalSearchParams: () => ({ serviceId: 'service', serviceName: 'Sửa ống nước',
  }),
}));
jest.mock('../src/features/auth', () => ({ useAuth: jest.fn() }));
jest.mock('../src/theme', () => ({ useAppTheme: jest.fn() }));
jest.mock('../src/features/booking/hooks/useBooking', () => ({ useBooking: jest.fn(),
}));
jest.mock('../src/services/api/orderService', () => ({ orderService: { getMyOrders: jest.fn() },
}));
jest.mock('../src/services/storage/orderStorage', () => ({ orderStorage: { getAllOrders: jest.fn(), getLocalOrders: jest.fn(), saveOrder: jest.fn(),
  },
}));
jest.mock('../src/services/api/catalogService', () => ({ catalogService: {} }));
jest.mock('../src/features/booking/components/MatchingRadarView', () => 'MatchingRadarView',
);
jest.mock('../src/features/booking/components/WorkerFoundView', () => 'WorkerFoundView',
);
const user = { id: 'customer', fullName: 'Nguyễn Văn An', phone: '0901234567' };
const submitOrder = jest.fn();
const confirmPin = (screen) => {
  fireEvent.press(byId(screen, "btn-booking-detect-address"));
  const picker = screen.UNSAFE_getByType(
    require("../src/features/booking/components/BookingLocationPicker").default,
  );
  act(() => picker.props.onConfirm({ lat: 10.8, lng: 106.7, addressText: 'Địa chỉ khách xác nhận' }));
};
const byId = (screen, id) => screen.UNSAFE_getAllByProps({ nativeID: id })[0];

beforeEach(() => {
  jest.clearAllMocks();
  customerAddressService.getDefault.mockResolvedValue(null);
  useAuth.mockReturnValue({ user });
  useAppTheme.mockReturnValue({ colors: darkColors, isDark: true });
  orderService.getMyOrders.mockResolvedValue([]);
  submitOrder.mockResolvedValue(null);
  useBooking.mockReturnValue({ services: [], selectedService: { id: 'service', name: 'Sửa ống nước' }, evidencePhotos: [], matchingStatus: 'IDLE', submitOrder, setErrorMessage: jest.fn(),
  });
});

it('fills the saved default address and pin when opening a new booking', async () => {
  customerAddressService.getDefault.mockResolvedValue({ street: '12 Đường nhà', latitude: 10.8, longitude: 106.7 });
  const screen = render(<BookingFlowScreen />);
  await waitFor(() => expect(byId(screen, 'input-booking-address').props.value).toBe('12 Đường nhà'));
  expect(screen.getByText('✓ Đã xác nhận điểm nhận thợ · Đổi vị trí')).toBeTruthy();
});

it('preserves a typed address if the saved default arrives later', async () => {
  let resolve;
  customerAddressService.getDefault.mockReturnValue(new Promise((done) => { resolve = done; }));
  const screen = render(<BookingFlowScreen />);
  fireEvent.changeText(byId(screen, 'input-booking-address'), 'Địa chỉ khác');
  await act(async () => resolve({ street: '12 Đường nhà', latitude: 10.8, longitude: 106.7 }));
  expect(byId(screen, 'input-booking-address').props.value).toBe('Địa chỉ khác');
});

it('uses the app theme for the form and input fields in both modes', async () => {
  const screen = render(<BookingFlowScreen />);
  await waitFor(() => expect(orderService.getMyOrders).toHaveBeenCalledWith({ status: 'COMPLETED', limit: 1,
    }),
  );
  expect(StyleSheet.flatten(byId(screen, 'booking-flow-container').props.style).backgroundColor,
  ).toBe(darkColors.surface);
  expect(StyleSheet.flatten(byId(screen, 'input-booking-customer-name').props.style).color,
  ).toBe(darkColors.textDark);
  expect(screen.queryByText('Yêu cầu thợ cũ')).toBeNull();
  expect(orderService.getMyOrders).toHaveBeenCalledWith({ status: 'PAID', limit: 1,
  });
  useAppTheme.mockReturnValue({ colors: lightColors, isDark: false });
  screen.rerender(<BookingFlowScreen />);
  expect(StyleSheet.flatten(byId(screen, 'booking-flow-container').props.style).backgroundColor,
  ).toBe(lightColors.surface);
});

it('fills contact details when the profile finishes loading without replacing customer edits', async () => {
  useAuth.mockReturnValue({ user: null });
  const screen = render(<BookingFlowScreen />);
  useAuth.mockReturnValue({ user });
  screen.rerender(<BookingFlowScreen />);
  expect(byId(screen, 'input-booking-customer-name').props.value).toBe(user.fullName,
  );
  expect(byId(screen, 'input-booking-phone').props.value).toBe(user.phone);
  fireEvent.changeText(byId(screen, 'input-booking-customer-name'), 'Người nhận khác',
  );
  useAuth.mockReturnValue({ user: { ...user, fullName: 'Tên cập nhật' } });
  screen.rerender(<BookingFlowScreen />);
  expect(byId(screen, 'input-booking-customer-name').props.value).toBe('Người nhận khác',
  );
  await act(async () => {});
});

it.each(['IN_PROGRESS', 'AWAITING_ACCEPTANCE', 'CANCELLED'])('hides previous-worker requests for %s history', async (status) => {
  orderService.getMyOrders.mockResolvedValue([{ status }]);
  const screen = render(<BookingFlowScreen />);
  await waitFor(() => expect(orderService.getMyOrders).toHaveBeenCalled());
  expect(screen.queryByText('Yêu cầu thợ cũ')).toBeNull();
  await act(async () => {});
},
);

it.each(['COMPLETED', 'PAID'])('offers previous-worker requests only after a %s order', async (status) => {
  orderService.getMyOrders.mockResolvedValue([{ status }]);
  const screen = render(<BookingFlowScreen />);
  await waitFor(() => expect(screen.getByText('Yêu cầu thợ cũ')).toBeTruthy(),
    );
  useAuth.mockReturnValue({ user: { ...user, id: 'new-customer' } });
  orderService.getMyOrders.mockResolvedValue([]);
  screen.rerender(<BookingFlowScreen />);
  expect(screen.queryByText('Yêu cầu thợ cũ')).toBeNull();
  await act(async () => {});
},
);

it('allows empty notes and sends optional condition notes when provided', async () => {
  const screen = render(<BookingFlowScreen />);
  expect(screen.getByText('Hiện trạng & ghi chú (không bắt buộc)'),
  ).toBeTruthy();
  confirmPin(screen);
  fireEvent.press(screen.getByText('Đặt lịch ngay'));
  await waitFor(() => expect(submitOrder).toHaveBeenLastCalledWith(expect.objectContaining({ note: '', scheduleType: 'INSTANT' }),
    ),
  );
  fireEvent.changeText(byId(screen, 'input-booking-note'), 'Van bị rò nước');
  confirmPin(screen);
  fireEvent.press(screen.getByText('Đặt lịch ngay'));
  await waitFor(() => expect(submitOrder).toHaveBeenLastCalledWith(expect.objectContaining({ note: 'Van bị rò nước' }),
    ),
  );
});

it('submits the chosen start time and includes the two-hour arrival window for the worker', async () => {
  const screen = render(<BookingFlowScreen />);
  fireEvent.press(screen.getByText('Đặt thời gian'));
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
  const weekday = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][tomorrow.getDay()];
  fireEvent.press(byId(screen, `booking-day-pill-${weekday}-${tomorrow.getDate()}`),
  );
  fireEvent.press(byId(screen, 'booking-time-dropdown-btn'));
  fireEvent.scroll(screen.getByTestId('arrival-wheel-hour'), { nativeEvent: { contentSize: { width: 150, height: 3200 }, layoutMeasurement: { width: 150, height: 240 }, contentOffset: { x: 0, y: 10 * 48 },
    },
  });
  fireEvent.scroll(screen.getByTestId('arrival-wheel-minute'), { nativeEvent: { contentSize: { width: 150, height: 3200 }, layoutMeasurement: { width: 150, height: 240 }, contentOffset: { x: 0, y: 35 * 48 },
    },
  });
  expect(screen.getByText('10:35 - 12:35')).toBeTruthy();
  fireEvent.press(screen.getByText('Xác nhận giờ đến'));
  expect(screen.getByText('Khung giờ thợ đến = giờ bạn chọn + 2 tiếng.'),
  ).toBeTruthy();
  fireEvent.changeText(byId(screen, 'input-booking-note'), 'Van rò nước');
  confirmPin(screen);
  fireEvent.press(screen.getByText('Đặt lịch ngay'));
  await waitFor(() => expect(submitOrder).toHaveBeenCalled());
  const payload = submitOrder.mock.calls[0][0];
  expect(payload.scheduleType).toBe('SCHEDULED');
  expect(new Date(payload.scheduledAt).getHours()).toBe(10);
  expect(new Date(payload.scheduledAt).getMinutes()).toBe(35);
  expect(payload.note).toContain('10:35 - 12:35');
  expect(payload.note).toContain('Van rò nước\nKhung giờ thợ đến:');
});

it('formats windows across midnight and rejects past appointments', () => {
  expect(formatArrivalWindow(23 * 60 + 45)).toBe('23:45 - 01:45 (ngày hôm sau)',
  );
  expect(formatArrivalWindow(8 * 60 + 15)).toBe('08:15 - 10:15');
  expect(() => scheduledArrivalDate({ year: 2020, month: 1, dayOfMonth: 1 }, 8 * 60),
  ).toThrow('tương lai');
});


it('shows date and time fields only in scheduled mode and preserves the chosen schedule when switching', async () => {
  const screen = render(<BookingFlowScreen />);
  expect(screen.getByText('Thời gian')).toBeTruthy();
  expect(screen.getByRole('radio', { name: 'Cần thợ ngay' }),
  ).toHaveAccessibilityState({ checked: true });
  expect(screen.UNSAFE_queryByProps({ nativeID: 'booking-scheduled-fields' }),
  ).toBeNull();
  fireEvent.press(screen.getByText('Đặt thời gian'));
  expect(screen.getByRole('radio', { name: 'Đặt thời gian' }),
  ).toHaveAccessibilityState({ checked: true });
  expect(byId(screen, 'booking-schedule-days-scroll')).toBeTruthy();
  fireEvent.press(byId(screen, 'booking-time-dropdown-btn'));
  fireEvent.scroll(screen.getByTestId('arrival-wheel-hour'), { nativeEvent: { contentSize: { width: 150, height: 3200 }, layoutMeasurement: { width: 150, height: 240 }, contentOffset: { x: 0, y: 14 * 48 },
    },
  });
  fireEvent.press(screen.getByText('Xác nhận giờ đến'));
  expect(screen.getByText('14:00 - 16:00')).toBeTruthy();
  fireEvent.press(screen.getByText('Cần thợ ngay'));
  expect(screen.UNSAFE_queryByProps({ nativeID: 'booking-scheduled-fields' }),
  ).toBeNull();
  confirmPin(screen);
  fireEvent.press(screen.getByText('Đặt lịch ngay'));
  await waitFor(() => expect(submitOrder).toHaveBeenLastCalledWith(expect.objectContaining({ scheduleType: 'INSTANT', scheduledAt: null, note: '',
      }),
    ),
  );
  fireEvent.press(screen.getByText('Đặt thời gian'));
  expect(screen.getByText('14:00 - 16:00')).toBeTruthy();
  await act(async () => {});
});

it('shows a location notice in the form after submit without stacking a native alert and map modal', async () => {
  const alert = jest.spyOn(require('../src/components/feedback/appAlert').AppAlert, 'alert').mockImplementation(() => {});
  const screen = render(<BookingFlowScreen />);
  expect(byId(screen, 'input-booking-address').props.value).toBe('');
  fireEvent.press(screen.getByText('Đặt lịch ngay'));
  expect(screen.getByText('Chọn vị trí nhận thợ')).toBeTruthy();
  expect(screen.UNSAFE_getByType(require('../src/features/booking/components/BookingLocationPicker').default).props.visible).toBe(false);
  expect(alert).not.toHaveBeenCalled();
  fireEvent.press(screen.getByText('Chọn vị trí nhận thợ'));
  expect(screen.UNSAFE_getByType(require('../src/features/booking/components/BookingLocationPicker').default).props.visible).toBe(true);
  await act(async () => {});alert.mockRestore();
});
