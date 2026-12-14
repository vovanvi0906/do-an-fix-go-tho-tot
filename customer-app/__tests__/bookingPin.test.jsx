import React from 'react';
import { render, fireEvent, act, waitFor } from '@testing-library/react-native';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';
import { apiClient } from '../src/services/api/apiClient';
import BookingLocationPicker from '../src/features/booking/components/BookingLocationPicker';
import { resolveBookingLocation } from '../src/features/booking/services/bookingLocation';
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('expo-location', () => ({ reverseGeocodeAsync: jest.fn(), geocodeAsync: jest.fn() }));
jest.mock('../src/services/api/apiClient', () => ({ apiClient: { post: jest.fn() } }));
jest.mock('../src/features/booking/services/bookingLocation', () => ({
  ...jest.requireActual('../src/features/booking/services/bookingLocation'),
  resolveBookingLocation: jest.fn(),
}));
const mockInject = jest.fn();
jest.mock('react-native-webview', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    WebView: React.forwardRef((props, ref) => {
      React.useImperativeHandle(ref, () => ({ injectJavaScript: mockInject }));
      return <View {...props} />;
    }),
  };
});
const pin = (ui, lat = 10.801, lng = 106.702) =>
  fireEvent(ui.UNSAFE_getByType(WebView), 'message', {
    nativeEvent: { data: JSON.stringify({ lat, lng }) },
  });
beforeEach(() => {
  jest.clearAllMocks();
  resolveBookingLocation.mockImplementation(() => new Promise(() => {}));
});
it('requires both a selected pin and a manually entered address before confirming', () => {
  const confirm = jest.fn();
  const ui = render(
    <BookingLocationPicker visible address="" onClose={jest.fn()} onConfirm={confirm} />,
  );
  fireEvent.press(ui.getByText('Xác nhận điểm nhận thợ'));
  expect(confirm).not.toHaveBeenCalled();
  pin(ui);
  fireEvent.press(ui.getByText('Xác nhận điểm nhận thợ'));
  expect(confirm).not.toHaveBeenCalled();
  fireEvent.changeText(ui.getByLabelText('Địa chỉ nhận thợ trên bản đồ'), '306 Lê Đức Thọ');
  fireEvent.press(ui.getByText('Xác nhận điểm nhận thợ'));
  expect(confirm).toHaveBeenCalledWith({
    lat: 10.801,
    lng: 106.702,
    addressText: '306 Lê Đức Thọ',
  });
});
it('uses GPS only for the pin, preserves the address and never calls address APIs', async () => {
  resolveBookingLocation.mockResolvedValue({ lat: 10.84, lng: 106.68, source: 'gps', accuracy: 6 });
  const ui = render(
    <BookingLocationPicker
      visible
      address="306 Lê Đức Thọ"
      onClose={jest.fn()}
      onConfirm={jest.fn()}
    />,
  );
  await waitFor(() => expect(ui.getByText(/Đã nhận GPS/)).toBeTruthy());
  expect(ui.getByDisplayValue('306 Lê Đức Thọ')).toBeTruthy();
  pin(ui);
  expect(ui.getByDisplayValue('306 Lê Đức Thọ')).toBeTruthy();
  expect(ui.queryByText('Địa chỉ gợi ý')).toBeNull();
  expect(ui.queryByText('Tìm địa chỉ này trên bản đồ')).toBeNull();
  expect(Location.reverseGeocodeAsync).not.toHaveBeenCalled();
  expect(Location.geocodeAsync).not.toHaveBeenCalled();
  expect(apiClient.post).not.toHaveBeenCalled();
});
it('blocks imprecise GPS until the customer explicitly positions the pin', async () => {
  resolveBookingLocation.mockResolvedValue({
    lat: 10.84,
    lng: 106.68,
    source: 'gps',
    accuracy: 200,
  });
  const confirm = jest.fn();
  const ui = render(
    <BookingLocationPicker
      visible
      address="306 Lê Đức Thọ"
      onClose={jest.fn()}
      onConfirm={confirm}
    />,
  );
  await waitFor(() => expect(ui.getByText(/GPS chưa chính xác/)).toBeTruthy());
  fireEvent.press(ui.getByText('Xác nhận điểm nhận thợ'));
  expect(confirm).not.toHaveBeenCalled();
  pin(ui);
  fireEvent.press(ui.getByText('Xác nhận điểm nhận thợ'));
  expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ addressText: '306 Lê Đức Thọ' }));
});
it('ignores a late GPS fix after manual pin selection', async () => {
  let finish;
  resolveBookingLocation.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const confirm = jest.fn();
  const ui = render(
    <BookingLocationPicker
      visible
      address="306 Lê Đức Thọ"
      onClose={jest.fn()}
      onConfirm={confirm}
    />,
  );
  pin(ui);
  await act(async () => finish({ lat: 11, lng: 107, source: 'gps', accuracy: 10 }));
  fireEvent.press(ui.getByText('Xác nhận điểm nhận thợ'));
  expect(confirm).toHaveBeenCalledWith({
    lat: 10.801,
    lng: 106.702,
    addressText: '306 Lê Đức Thọ',
  });
});
it('applies a GPS fix after the map becomes ready without reloading the document', async () => {
  resolveBookingLocation.mockResolvedValue({
    lat: 10.84,
    lng: 106.68,
    source: 'gps',
    accuracy: 15,
  });
  const ui = render(
    <BookingLocationPicker
      visible
      address="306 Lê Đức Thọ"
      onClose={jest.fn()}
      onConfirm={jest.fn()}
    />,
  );
  await waitFor(() => expect(ui.getByText(/Đã nhận GPS/)).toBeTruthy());
  expect(mockInject).not.toHaveBeenCalled();
  const source = ui.UNSAFE_getByType(WebView).props.source;
  fireEvent(ui.UNSAFE_getByType(WebView), 'message', {
    nativeEvent: { data: JSON.stringify({ type: 'ready' }) },
  });
  expect(mockInject).toHaveBeenCalledWith(
    expect.stringContaining('window.setPin(10.84,106.68,15)'),
  );
  expect(ui.UNSAFE_getByType(WebView).props.source).toBe(source);
});
