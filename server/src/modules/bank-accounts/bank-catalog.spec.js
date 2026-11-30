const catalog = require('./vietnam-banks.catalog');
const {
  seedVietnamBanks,
  bankDisplayMetadata,
} = require('./seed-vietnam-banks');

test('includes Vietnamese banks and searchable brands, excludes wallets and invented length rules', () => {
  const codes = catalog.banks.map((bank) => bank.code);
  expect(new Set(codes).size).toBe(codes.length);
  expect(codes).toEqual(
    expect.arrayContaining([
      'VCB',
      'ICB',
      'BIDV',
      'VBA',
      'MB',
      'TCB',
      'ACB',
      'TPB',
      'STB',
    ]),
  );
  expect(codes).not.toEqual(
    expect.arrayContaining(['MOMO', 'ZALOPAY', 'VTLMONEY']),
  );
  expect(
    bankDisplayMetadata({ code: 'VCB', name: 'Ngân hàng Ngoại Thương' })
      .shortName,
  ).toBe('Vietcombank');
});
test('repeat initialization preserves existing IDs, admin-disabled state and length rules', async () => {
  const rows = new Map([
    [
      'VCB',
      {
        id: 'existing-id',
        code: 'VCB',
        name: 'Admin label',
        isActive: false,
        accountLengths: [10],
      },
    ],
  ]);
  const db = {
    bank: {
      createMany: jest.fn(async ({ data, skipDuplicates }) => {
        expect(skipDuplicates).toBe(true);
        let count = 0;
        for (const row of data) {
          expect(row.accountLengths).toEqual([]);
          if (!rows.has(row.code)) {
            rows.set(row.code, row);
            count++;
          }
        }
        return { count };
      }),
    },
  };
  expect((await seedVietnamBanks(db)).count).toBe(catalog.banks.length - 1);
  expect((await seedVietnamBanks(db)).count).toBe(0);
  expect(rows.get('VCB')).toEqual({
    id: 'existing-id',
    code: 'VCB',
    name: 'Admin label',
    isActive: false,
    accountLengths: [10],
  });
});
