// Public bank-directory metadata only. No account lookup or transfer integration.
// Excludes wallets, finance companies and duplicate digital-brand aliases.
module.exports = {
  source: 'https://api.vietqr.io/v2/banks',
  documentation: 'https://www.vietqr.io/api-bank',
  retrievedOn: '2026-11-30',
  banks: [
    {
      code: 'ICB',
      name: 'Ngân hàng TMCP Công thương Việt Nam',
      shortName: 'VietinBank',
    },
    {
      code: 'VCB',
      name: 'Ngân hàng TMCP Ngoại Thương Việt Nam',
      shortName: 'Vietcombank',
    },
    {
      code: 'BIDV',
      name: 'Ngân hàng TMCP Đầu tư và Phát triển Việt Nam',
      shortName: 'BIDV',
    },
    {
      code: 'VBA',
      name: 'Ngân hàng Nông nghiệp và Phát triển Nông thôn Việt Nam',
      shortName: 'Agribank',
    },
    {
      code: 'OCB',
      name: 'Ngân hàng TMCP Phương Đông',
      shortName: 'OCB',
    },
    {
      code: 'MB',
      name: 'Ngân hàng TMCP Quân đội',
      shortName: 'MBBank',
    },
    {
      code: 'TCB',
      name: 'Ngân hàng TMCP Kỹ thương Việt Nam',
      shortName: 'Techcombank',
    },
    {
      code: 'ACB',
      name: 'Ngân hàng TMCP Á Châu',
      shortName: 'ACB',
    },
    {
      code: 'VPB',
      name: 'Ngân hàng TMCP Việt Nam Thịnh Vượng',
      shortName: 'VPBank',
    },
    {
      code: 'TPB',
      name: 'Ngân hàng TMCP Tiên Phong',
      shortName: 'TPBank',
    },
    {
      code: 'STB',
      name: 'Ngân hàng TMCP Sài Gòn Tài Lộc',
      shortName: 'Sacombank',
    },
    {
      code: 'HDB',
      name: 'Ngân hàng TMCP Phát triển Thành phố Hồ Chí Minh',
      shortName: 'HDBank',
    },
    {
      code: 'VCCB',
      name: 'Ngân hàng TMCP Bản Việt',
      shortName: 'BVBank',
      aliases: ['VietCapitalBank', 'Bản Việt'],
    },
    {
      code: 'SCB',
      name: 'Ngân hàng TMCP Sài Gòn',
      shortName: 'SCB',
    },
    {
      code: 'VIB',
      name: 'Ngân hàng TMCP Quốc tế Việt Nam',
      shortName: 'VIB',
    },
    {
      code: 'SHB',
      name: 'Ngân hàng TMCP Sài Gòn - Hà Nội',
      shortName: 'SHB',
    },
    {
      code: 'EIB',
      name: 'Ngân hàng TMCP Xuất Nhập khẩu Việt Nam',
      shortName: 'Eximbank',
    },
    {
      code: 'MSB',
      name: 'Ngân hàng TMCP Hàng Hải',
      shortName: 'MSB',
    },
    {
      code: 'SGICB',
      name: 'Ngân hàng TMCP Sài Gòn Công Thương',
      shortName: 'SaigonBank',
    },
    {
      code: 'BAB',
      name: 'Ngân hàng TMCP Bắc Á',
      shortName: 'BacABank',
    },
    {
      code: 'PVCB',
      name: 'Ngân hàng TMCP Đại Chúng Việt Nam',
      shortName: 'PVcomBank',
    },
    {
      code: 'MBV',
      name: 'Ngân hàng TNHH MTV Việt Nam Hiện Đại',
      shortName: 'MBV',
    },
    {
      code: 'NCB',
      name: 'Ngân hàng TMCP Quốc Dân',
      shortName: 'NCB',
    },
    {
      code: 'SHBVN',
      name: 'Ngân hàng TNHH MTV Shinhan Việt Nam',
      shortName: 'ShinhanBank',
    },
    {
      code: 'ABB',
      name: 'Ngân hàng TMCP An Bình',
      shortName: 'ABBANK',
    },
    {
      code: 'VAB',
      name: 'Ngân hàng TMCP Việt Á',
      shortName: 'VietABank',
    },
    {
      code: 'NAB',
      name: 'Ngân hàng TMCP Nam Á',
      shortName: 'NamABank',
    },
    {
      code: 'PGB',
      name: 'Ngân hàng TMCP Thịnh vượng và Phát triển',
      shortName: 'PGBank',
    },
    {
      code: 'VIETBANK',
      name: 'Ngân hàng TMCP Việt Nam Thương Tín',
      shortName: 'VietBank',
    },
    {
      code: 'BVB',
      name: 'Ngân hàng TMCP Bảo Việt',
      shortName: 'BaoVietBank',
    },
    {
      code: 'SEAB',
      name: 'Ngân hàng TMCP Đông Nam Á',
      shortName: 'SeABank',
    },
    {
      code: 'COOPBANK',
      name: 'Ngân hàng Hợp tác xã Việt Nam',
      shortName: 'COOPBANK',
    },
    {
      code: 'LPB',
      name: 'Ngân hàng TMCP Lộc Phát Việt Nam',
      shortName: 'LPBank',
    },
    {
      code: 'KLB',
      name: 'Ngân hàng TMCP Kiên Long',
      shortName: 'KienLongBank',
    },
    {
      code: 'KBANK',
      name: 'Ngân hàng Đại chúng TNHH Kasikornbank',
      shortName: 'KBank',
    },
    {
      code: 'KEBHANAHCM',
      name: 'Ngân hàng KEB Hana – Chi nhánh Thành phố Hồ Chí Minh',
      shortName: 'KEBHanaHCM',
    },
    {
      code: 'KEBHANAHN',
      name: 'Ngân hàng KEB Hana – Chi nhánh Hà Nội',
      shortName: 'KEBHANAHN',
    },
    {
      code: 'VBSP',
      name: 'Ngân hàng Chính sách Xã hội',
      shortName: 'VBSP',
    },
    {
      code: 'BNP_HN',
      name: 'Ngân hàng BNP Paribas – Chi nhánh Hà Nội',
      shortName: 'BNP HN',
    },
    {
      code: 'BIDC',
      name: 'Ngân hàng Đầu Tư Và Phát Triển Campuchia - Chi nhánh Hà Nội',
      shortName: 'BIDC',
    },
    {
      code: 'BNP_HCM',
      name: 'Ngân hàng BNP Paribas – Chi nhánh Thành phố Hồ Chí Minh',
      shortName: 'BNP HCM',
    },
    {
      code: 'BOCHK',
      name: 'Ngân hàng Bank of China (Hong Kong) Limited – Chi nhánh Hồ Chí Minh',
      shortName: 'BOCHK',
    },
    {
      code: 'BSP',
      name: 'Ngân hàng SinoPac - Chi nhánh Thành phố Hồ Chí Minh',
      shortName: 'BSP',
    },
    {
      code: 'CUBHCM',
      name: 'Ngân hàng Cathay United Bank – Chi nhánh Hồ Chí Minh',
      shortName: 'CUBHCM',
    },
    {
      code: 'ESUN',
      name: 'Ngân hàng Thương mại TNHH E.SUN – Chi nhánh Đồng Nai (ESUNBANK)',
      shortName: 'ESUN',
    },
    {
      code: 'ICBC',
      name: 'Ngân hàng Công thương Trung Quốc – Chi nhánh thành phố Hà Nội',
      shortName: 'ICBC',
    },
    {
      code: 'HSBC',
      name: 'Ngân hàng TNHH MTV HSBC (Việt Nam)',
      shortName: 'HSBC',
    },
    {
      code: 'HLBVN',
      name: 'Ngân hàng TNHH MTV Hong Leong Việt Nam',
      shortName: 'HongLeong',
    },
    {
      code: 'IBK_HN',
      name: 'Ngân hàng Công nghiệp Hàn Quốc - Chi nhánh Hà Nội',
      shortName: 'IBKHN',
    },
    {
      code: 'IBK_HCM',
      name: 'Ngân hàng Công nghiệp Hàn Quốc - Chi nhánh TP. Hồ Chí Minh',
      shortName: 'IBKHCM',
    },
    {
      code: 'IVB',
      name: 'Ngân hàng TNHH Indovina',
      shortName: 'IndovinaBank',
    },
    {
      code: 'VIKKI',
      name: 'Ngân hàng TNHH Một thành viên số Vikki',
      shortName: 'Vikki',
    },
    {
      code: 'NHB_HN',
      name: 'Ngân hàng Nonghyup - Chi nhánh Hà Nội',
      shortName: 'Nonghyup',
    },
    {
      code: 'DBS',
      name: 'DBS Bank Ltd - Chi nhánh Thành phố Hồ Chí Minh',
      shortName: 'DBSBank',
    },
    {
      code: 'PBVN',
      name: 'Ngân hàng TNHH MTV Public Việt Nam',
      shortName: 'PublicBank',
    },
    {
      code: 'SCVN',
      name: 'Ngân hàng TNHH MTV Standard Chartered Bank Việt Nam',
      shortName: 'StandardChartered',
    },
    {
      code: 'CITIBANK',
      name: 'Ngân hàng Citibank, N.A. - Chi nhánh Hà Nội',
      shortName: 'Citibank',
    },
    {
      code: 'CIMB',
      name: 'Ngân hàng TNHH MTV CIMB Việt Nam',
      shortName: 'CIMB',
    },
    {
      code: 'UOB',
      name: 'Ngân hàng United Overseas - Chi nhánh TP. Hồ Chí Minh',
      shortName: 'UnitedOverseas',
    },
    {
      code: 'CBB',
      name: 'Ngân hàng Thương mại trách nhiệm hữu hạn một thành viên Ngoại thương Công nghệ số (Vietcombank Neo Limited)',
      shortName: 'VCBNeo',
      aliases: ['CBBank', 'Ngân hàng Xây dựng'],
    },
    {
      code: 'GPB',
      name: 'Ngân hàng Thương mại TNHH MTV Dầu Khí Toàn Cầu',
      shortName: 'GPBank',
    },
    {
      code: 'VRB',
      name: 'Ngân hàng Liên doanh Việt - Nga',
      shortName: 'VRB',
    },
    {
      code: 'WVN',
      name: 'Ngân hàng TNHH MTV Woori Việt Nam',
      shortName: 'Woori',
    },
    {
      code: 'KBHN',
      name: 'Ngân hàng Kookmin - Chi nhánh Hà Nội',
      shortName: 'KookminHN',
    },
    {
      code: 'KBHCM',
      name: 'Ngân hàng Kookmin - Chi nhánh Thành phố Hồ Chí Minh',
      shortName: 'KookminHCM',
    },
  ],
  brandSources: {
    VCCB: 'https://bvbank.net.vn/',
    CBB: 'https://vcbneo.com.vn/Pages/About.aspx?ab=0',
  },
};
