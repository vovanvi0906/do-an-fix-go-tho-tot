import { MapsService } from './maps.service';
import { validateAddressDto } from './maps.controller';
import { AddressSearchDto, AddressReverseDto } from './maps.dto';
let maps;
const originalFetch = global.fetch;
beforeEach(() => {
  maps = new MapsService({ get: () => 'test-services-key' });
  global.fetch = jest.fn();
});
afterAll(() => {
  global.fetch = originalFetch;
});
const response = (data) => ({ ok: true, json: async () => data });
it('keeps provider search IDs intact, biases near the selected pin, and checks exact house numbers', async () => {
  global.fetch.mockResolvedValue(
    response([
      {
        ref_id: 'auto:306-token',
        name: '306 Lê Đức Thọ',
        display: '306 Lê Đức Thọ, Hồ Chí Minh',
        distance: 0.1,
      },
      { ref_id: 'auto:other', name: '306/5 Lê Đức Thọ', display: '306/5 Lê Đức Thọ, Hồ Chí Minh' },
    ]),
  );
  const result = await maps.search({ text: '306 Lê Đức Thọ', lat: 10.84, lng: 106.68 });
  const url = new URL(global.fetch.mock.calls[0][0]);
  expect(url.searchParams.get('focus')).toBe('10.84,106.68');
  expect(result.results.map((row) => row.houseNumberMatched)).toEqual([true, false]);
  expect(result.results[0]).toMatchObject({ referenceId: 'auto:306-token', distanceMeters: 100 });
  expect(JSON.stringify(result)).not.toContain('test-services-key');
});
it('resolves only the selected reference to its provider coordinates', async () => {
  global.fetch.mockResolvedValue(
    response({ lat: 10.84, lng: 106.68, hs_num: '306', display: '306 Lê Đức Thọ' }),
  );
  const result = await maps.place({ referenceId: 'auto:opaque-token' });
  expect(new URL(global.fetch.mock.calls[0][0]).searchParams.get('refid')).toBe(
    'auto:opaque-token',
  );
  expect(result).toMatchObject({ lat: 10.84, lng: 106.68, houseNumber: '306' });
});
it('returns provider-labelled reverse suggestions and reuses bounded cache entries', async () => {
  global.fetch.mockResolvedValue(
    response([{ lat: 10.84, lng: 106.68, display: '306 Lê Đức Thọ', distance: 0.012 }]),
  );
  const result = await maps.reverse({ lat: 10.84, lng: 106.68 });
  await maps.reverse({ lat: 10.84, lng: 106.68 });
  expect(result).toMatchObject({
    provider: 'vietmap',
    results: [{ label: '306 Lê Đức Thọ', distanceMeters: 12 }],
  });
  expect(global.fetch).toHaveBeenCalledTimes(1);
});
it('reports a missing services key before any network request', async () => {
  maps = new MapsService({ get: () => '' });
  await expect(maps.search({ text: '306 Lê Đức Thọ' })).rejects.toMatchObject({
    response: { code: 'GEOCODING_NOT_CONFIGURED' },
  });
  expect(global.fetch).not.toHaveBeenCalled();
});
it('does not leak credentials or upstream error URLs and rejects invalid geometry', async () => {
  global.fetch.mockRejectedValueOnce(new Error('https://example.invalid?apikey=test-services-key'));
  try {
    await maps.reverse({ lat: 10.84, lng: 106.68 });
    throw Error('Expected provider failure');
  } catch (error) {
    expect(JSON.stringify(error)).not.toContain('test-services-key');
    expect(error.response.code).toBe('GEOCODING_UNAVAILABLE');
  }
  global.fetch.mockResolvedValueOnce(response({ lat: 999, lng: 106 }));
  await expect(maps.place({ referenceId: 'auto:bad' })).rejects.toMatchObject({
    response: { code: 'GEOCODING_UNAVAILABLE' },
  });
});
it('validates body fields in JavaScript controllers and separates search/place rate buckets', () => {
  expect(() =>
    validateAddressDto(AddressSearchDto, { text: '306 Lê Đức Thọ', lat: '10.84', lng: 106.68 }),
  ).toThrow();
  expect(() => validateAddressDto(AddressReverseDto, { lat: 91, lng: 106.68 })).toThrow();
  expect(() =>
    validateAddressDto(AddressReverseDto, { lat: 10.84, lng: 106.68, apikey: 'injected' }),
  ).toThrow();
  maps.rateLimit('u', 'search');
  expect(() => maps.rateLimit('u', 'search')).toThrow();
  expect(() => maps.rateLimit('u', 'place')).not.toThrow();
});
