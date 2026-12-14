import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import BookingAddressSearch from '../src/features/booking/components/BookingAddressSearch';
import {
  searchBookingAddresses,
  resolveBookingAddress,
} from '../src/features/booking/services/addressSearchService';
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('../src/features/booking/services/addressSearchService', () => ({
  searchBookingAddresses: jest.fn(),
  resolveBookingAddress: jest.fn(),
}));
beforeEach(() => {
  jest.clearAllMocks();
  searchBookingAddresses.mockResolvedValue({
    provider: 'vietmap',
    results: [
      { referenceId: 'auto:306', label: '306 Lê Đức Thọ', houseNumberMatched: true },
      { referenceId: 'auto:near', label: '308 Lê Đức Thọ', houseNumberMatched: false },
    ],
  });
  resolveBookingAddress.mockResolvedValue({
    lat: 10.84,
    lng: 106.68,
    label: '306 Lê Đức Thọ',
    provider: 'vietmap',
  });
});
it('lists provider results and updates a pin only after explicit selection', async () => {
  const choose = jest.fn();
  const ui = render(<BookingAddressSearch query="306 Lê Đức Thọ" active onSelect={choose} />);
  expect(searchBookingAddresses).not.toHaveBeenCalled();
  fireEvent.press(ui.getByText('Tìm địa chỉ này trên bản đồ'));
  await waitFor(() => expect(ui.getByText('306 Lê Đức Thọ')).toBeTruthy());
  expect(choose).not.toHaveBeenCalled();
  expect(ui.getByText(/Chưa khớp số nhà/)).toBeTruthy();
  fireEvent.press(ui.getByLabelText('Đặt ghim tại 306 Lê Đức Thọ'));
  await waitFor(() =>
    expect(choose).toHaveBeenCalledWith(expect.objectContaining({ lat: 10.84, lng: 106.68 })),
  );
  expect(resolveBookingAddress).toHaveBeenCalledTimes(1);
});
it('discards late search results after the customer changes the address', async () => {
  let finish;
  searchBookingAddresses.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const ui = render(<BookingAddressSearch query="306 Lê Đức Thọ" active onSelect={jest.fn()} />);
  fireEvent.press(ui.getByText('Tìm địa chỉ này trên bản đồ'));
  ui.rerender(<BookingAddressSearch query="Địa chỉ khác" active onSelect={jest.fn()} />);
  await act(async () =>
    finish({ provider: 'vietmap', results: [{ referenceId: 'old', label: 'Kết quả cũ' }] }),
  );
  expect(ui.queryByText('Kết quả cũ')).toBeNull();
});

it('does not overwrite a manually moved pin when selected-place details arrive late', async () => {
  let finish;
  resolveBookingAddress.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const choose = jest.fn();
  const ui = render(
    <BookingAddressSearch
      query="306 Lê Đức Thọ"
      focus={{ lat: 10.84, lng: 106.68 }}
      active
      onSelect={choose}
    />,
  );
  fireEvent.press(ui.getByText('Tìm địa chỉ này trên bản đồ'));
  await waitFor(() => expect(ui.getByText('306 Lê Đức Thọ')).toBeTruthy());
  fireEvent.press(ui.getByLabelText('Đặt ghim tại 306 Lê Đức Thọ'));
  ui.rerender(
    <BookingAddressSearch
      query="306 Lê Đức Thọ"
      focus={{ lat: 10.85, lng: 106.69 }}
      active
      onSelect={choose}
    />,
  );
  await act(async () => finish({ lat: 10.84, lng: 106.68, provider: 'vietmap' }));
  expect(choose).not.toHaveBeenCalled();
});
