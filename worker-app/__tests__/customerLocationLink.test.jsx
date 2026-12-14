import React from 'react';
import { Linking } from 'react-native';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { CustomerLocationLink, customerLocationUrl } from '../src/features/orders/components/CustomerLocationLink';

beforeEach(() => jest.clearAllMocks());
afterEach(() => jest.restoreAllMocks());

it('opens the saved customer pin on Google Maps', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  const ui = render(<CustomerLocationLink lat="10.812345" lng="106.678901" />);
  fireEvent.press(ui.getByRole('link'));
  await waitFor(() => expect(open).toHaveBeenCalledWith(
    'https://www.google.com/maps/search/?api=1&query=10.812345%2C106.678901',
  ));
});

it('does not offer a map link without valid saved coordinates', () => {
  const ui = render(<CustomerLocationLink lat={null} lng={106.7} />);
  expect(ui.queryByRole('link')).toBeNull();
  expect(customerLocationUrl(91, 106.7)).toBeNull();
  expect(customerLocationUrl(0, 0)).toContain('query=0%2C0');
});

it('shows an error and lets the worker retry opening Maps', async () => {
  const open = jest.spyOn(Linking, 'openURL')
    .mockRejectedValueOnce(new Error('Unavailable'))
    .mockResolvedValueOnce(undefined);
  const ui = render(<CustomerLocationLink lat={10.8} lng={106.7} />);
  fireEvent.press(ui.getByRole('link'));
  await ui.findByText('Chưa mở được Google Maps. Vui lòng thử lại.');
  fireEvent.press(ui.getByRole('link'));
  await waitFor(() => expect(ui.queryByRole('alert')).toBeNull());
  expect(open).toHaveBeenCalledTimes(2);
});
