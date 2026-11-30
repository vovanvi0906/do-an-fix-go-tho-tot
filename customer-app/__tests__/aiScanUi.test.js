import React from 'react';
import { Animated, ScrollView } from 'react-native';
import { AiScanResultStep } from '../src/features/home/components/ai-scan/AiScanResultStep';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('../src/services/api/catalogService', () => ({
  catalogService: { getCategories: jest.fn(async () => []), getServicesPage: jest.fn(async () => ({ items: [], hasMore: false })) },
}));
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  launchCameraAsync: jest.fn(async () => ({ canceled: true })),
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  launchImageLibraryAsync: jest.fn(async () => ({
    canceled: false,
    assets: [{ uri: 'file:///tmp/broken-ac.jpg' }],
  })),
}));

jest.mock('../src/services/api/aiService', () => ({
  diagnoseIssueImage: jest.fn(async () => ({
    status: 'suggested',
    imageUrl: 'file:///tmp/broken-ac.jpg',
    categoryName: 'Điện lạnh',
    suggestedCategoryId: 'cat-03',
    suggestedServiceId: 'svc-01',
    suggestedServiceName: 'Vệ sinh máy lạnh treo tường',
    detectedLabels: ['air-conditioner'],
    estimatedPriceRange: { formatted: '150.000 đ - 250.000 đ' },
    availableCategories: [],
    availableServices: [],
    questions: [],
  })),
}));

import AiBanner from '../src/features/home/components/AiBanner';
import AiScanModal from '../src/features/home/components/AiScanModal';

describe('Redesigned AI Scan Banner & Modal', () => {
  beforeEach(() => jest.clearAllMocks());

  it('renders redesigned AiBanner and handles scan button press', () => {
    const onScanPress = jest.fn();
    const ui = render(<AiBanner onScanPress={onScanPress} />);

    expect(ui.getByText('FIXGO AI VISION')).toBeTruthy();
    expect(ui.getByText('Chụp ảnh để AI đề xuất dịch vụ')).toBeTruthy();
    expect(ui.getByText('Bắt đầu quét')).toBeTruthy();

    fireEvent.press(ui.getByLabelText('Bắt đầu quét ảnh để AI đề xuất dịch vụ'));
    expect(onScanPress).toHaveBeenCalledTimes(1);
  });

  it('opens AiScanModal, picks an image from library, scans, and confirms booking', async () => {
    const onClose = jest.fn();
    const onConfirmBooking = jest.fn();
    const ui = render(<AiScanModal visible onClose={onClose} onConfirmBooking={onConfirmBooking} />);

    expect(ui.getByText('AI Đề Xuất Dịch Vụ')).toBeTruthy();
    expect(ui.getByText('Mở máy ảnh (Camera)')).toBeTruthy();

    fireEvent.press(ui.getByText('Chọn từ thư viện ảnh'));

    await waitFor(() => {
      expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledTimes(1);
    });

    await waitFor(() => {
      expect(ui.getByText('Cắt ảnh & Quét AI')).toBeTruthy();
    });
    fireEvent.press(ui.getByText('Focus gần'));
    fireEvent.press(ui.getByText('Cắt ảnh & Quét AI'));

    await waitFor(() => {
      expect(ui.getByText('Vệ sinh máy lạnh treo tường')).toBeTruthy();
      expect(ui.getByText('Xác nhận dịch vụ')).toBeTruthy();
    }, { timeout: 3000 });

    fireEvent.press(ui.getByText('Xác nhận dịch vụ'));
    expect(onConfirmBooking).toHaveBeenCalledWith(expect.objectContaining({
      suggestedServiceId: 'svc-01',
    }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});


it('reveals expanded categories after layout without scrolling on unrelated updates or collapse', () => {
  const result = {
    status: 'needs_more_info', categoryName: 'Sửa nước', suggestedCategoryId: 'water',
    availableCategories: [{ id: 'water', name: 'Sửa nước' }, { id: 'electric', name: 'Sửa điện' }],
    availableTargets: [],
  };
  const ui = render(<AiScanResultStep result={result} imageUri="file:///photo.jpg" fadeAnim={new Animated.Value(1)} slideAnim={new Animated.Value(0)} onResultChange={jest.fn()} onConfirm={jest.fn()} onRetake={jest.fn()} />);
  const scroll = ui.UNSAFE_getByType(ScrollView);
  const scrollToEnd = jest.spyOn(scroll.instance, 'scrollToEnd').mockImplementation(() => {});
  fireEvent(scroll, 'contentSizeChange', 400, 900);
  expect(scrollToEnd).not.toHaveBeenCalled();
  fireEvent.press(ui.getByText('Đổi / chọn danh mục'));
  expect(ui.getByText('Sửa điện')).toBeTruthy();
  expect(scrollToEnd).not.toHaveBeenCalled();
  fireEvent(scroll, 'contentSizeChange', 400, 1040);
  expect(scrollToEnd).toHaveBeenCalledWith({ animated: true });
  fireEvent(scroll, 'contentSizeChange', 400, 1100);
  expect(scrollToEnd).toHaveBeenCalledTimes(1);
  fireEvent.press(ui.getByText('Đổi / chọn danh mục'));
  fireEvent(scroll, 'contentSizeChange', 400, 900);
  expect(scrollToEnd).toHaveBeenCalledTimes(1);
  scrollToEnd.mockRestore();
});
