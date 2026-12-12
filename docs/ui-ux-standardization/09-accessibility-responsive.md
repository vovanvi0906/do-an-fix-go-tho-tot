# Accessibility and responsive verification

Mục tiêu WCAG 2.2 AA; **không tuyên bố toàn sản phẩm đạt AA**.

| Check | Result | Evidence / limits |
|---|---|---|
| Admin login responsive | Five widths 390/768/1280/1440/1920; no horizontal overflow | `admin-login-browser-check.json` and screenshots |
| Admin keyboard | Account → password → password toggle bằng Tab/Enter; visible outline | Playwright actual browser |
| Admin persistent error | Error stays after dismissing toast; entered account preserved | Browser + LoginPage unit tests |
| Admin CSS zoom 200% | No horizontal overflow | CSS approximation; browser chrome zoom remains NOT_VERIFIED |
| Mobile web entry | Customer/Worker at 320/390/768 | `mobile-web-login-check.json` if completed; RN Web only |
| Touch target | Customer shared button/input52; Worker56; clear/back48 | Source + browser measurements; not every legacy control verified |
| Vietnamese glyphs | 105 glyphs in Inter400/500/600/700 | `inter-vietnamese-glyphs.json`, SIL OFL1.1 |
| Contrast | 16 semantic pairs measured; danger/dangerBg light fails4.5 | `design-contract-check.json`; new error panels use text foreground |
| Reduced motion | Decorative AI loops removed; web base respects preference | Other legacy animations remain TODO |
| Native safe area | Booking footer uses actual insets; logout controls grow with text | Actual keyboard/safe-area rendering NOT_VERIFIED |
| Screen readers/font scaling | Accessible labels added; no certification | TalkBack/VoiceOver and native large fonts NOT_VERIFIED |

ADB query returned no attached device. No screenshot generated from a mock layout is used as test evidence.
