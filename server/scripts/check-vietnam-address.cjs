// Read-only provider verification; no invented coordinates and no automatic selection.
require('dotenv').config({ quiet: true });
require('@babel/register')({ extensions: ['.js'] });
const { ConfigService } = require('@nestjs/config');
const { MapsService } = require('../src/modules/maps/maps.service');
const query = process.env.ADDRESS_QUERY || '306 Lê Đức Thọ, Gò Vấp, Hồ Chí Minh';
(async () => {
  if (!process.env.VIETMAP_API_KEY) {
    console.log(
      JSON.stringify(
        {
          query,
          provider: 'vietmap',
          status: 'NOT_CONFIGURED',
          verified: false,
          reason: 'VIETMAP_API_KEY is required for live verification.',
        },
        null,
        2,
      ),
    );
    process.exitCode = 2;
    return;
  }
  const maps = new MapsService(new ConfigService());
  const body = { text: query };
  if (process.env.ADDRESS_FOCUS_LAT && process.env.ADDRESS_FOCUS_LNG) {
    body.lat = Number(process.env.ADDRESS_FOCUS_LAT);
    body.lng = Number(process.env.ADDRESS_FOCUS_LNG);
  }
  const found = await maps.search(body),
    results = [];
  for (const candidate of found.results.slice(0, 3)) {
    const place = await maps.place({ referenceId: candidate.referenceId });
    const reverse = await maps.reverse({ lat: place.lat, lng: place.lng });
    results.push({
      searchLabel: candidate.label,
      houseNumberMatched: candidate.houseNumberMatched,
      place,
      reverse,
    });
  }
  console.log(
    JSON.stringify(
      {
        query,
        provider: 'vietmap',
        status: 'QUERIED',
        verified: false,
        note: 'Matching provider text is not a surveyed entrance coordinate. Confirm the entrance in the field.',
        results,
      },
      null,
      2,
    ),
  );
})().catch(() => {
  console.error(
    'Provider verification failed; check services key, quota, network and provider availability.',
  );
  process.exitCode = 1;
});
