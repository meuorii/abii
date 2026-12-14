# H3.4 mascot measurements

These are local PNG measurements and mathematical predictions. Bounds are canvas coordinates in left, top, right, bottom order with exclusive right and bottom edges. Margins are left, top, right, bottom. All dimensions are in pixels. Scale means CSS pixels per source pixel.

## Source asset measurements

| Asset | Canvas | Strict alpha ≥1 bounds | Strict dimensions / aspect | Transparent margins | Optical alpha ≥128 bounds | Optical dimensions / aspect | Optical box center | Bottom strict / optical y | Optical silhouette area | Target scale |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| badges.png | 1254 × 1254 | (0, 23, 1208, 1254) | 1208 × 1231 / 0.981 | (0, 23, 46, 0) | (101, 128, 1132, 1254) | 1031 × 1126 / 0.916 | (616.5, 691) | 1254 / 1254 | 816473 | 0.14009 |
| complete.png | 1254 × 1191 | (0, 21, 1166, 1191) | 1166 × 1170 / 0.997 | (0, 21, 88, 0) | (79, 105, 1125, 1191) | 1046 × 1086 / 0.963 | (602, 648) | 1191 / 1191 | 827721 | 0.13914 |
| dashboard.png | 1402 × 1122 | (0, 0, 1396, 1122) | 1396 × 1122 / 1.244 | (0, 0, 6, 0) | (155, 97, 1187, 1122) | 1032 × 1025 / 1.007 | (671, 609.5) | 1122 / 1122 | 755187 | 0.14567 |
| my-subjects.png | 1122 × 1268 | (0, 0, 1122, 1268) | 1122 × 1268 / 0.885 | (0, 0, 0, 0) | (130, 84, 1056, 1268) | 926 × 1184 / 0.782 | (593, 676) | 1268 / 1268 | 846801 | 0.13756 |
| notifications.png | 1122 × 1402 | (0, 63, 1100, 1402) | 1100 × 1339 / 0.822 | (0, 63, 22, 0) | (50, 97, 1014, 1402) | 964 × 1305 / 0.739 | (532, 749.5) | 1402 / 1402 | 994129 | 0.12696 |
| profile-hero.png | 1122 × 1402 | (0, 25, 1094, 1402) | 1094 × 1377 / 0.794 | (0, 25, 28, 0) | (30, 104, 1089, 1402) | 1059 × 1298 / 0.816 | (559.5, 753) | 1402 / 1402 | 936613 | 0.13080 |
| progress.png | 1122 × 1284 | (0, 0, 1122, 1284) | 1122 × 1284 / 0.874 | (0, 0, 0, 0) | (43, 83, 1061, 1284) | 1018 × 1201 / 0.848 | (552, 683.5) | 1284 / 1284 | 901622 | 0.13331 |
| review.png | 1122 × 1402 | (0, 0, 1108, 1402) | 1108 × 1402 / 0.790 | (0, 0, 14, 0) | (130, 138, 1034, 1402) | 904 × 1264 / 0.715 | (582, 770) | 1402 / 1402 | 867557 | 0.13591 |
| settings.png | 1122 × 1241 | (81, 0, 1110, 1241) | 1029 × 1241 / 0.829 | (81, 0, 12, 0) | (125, 93, 1094, 1241) | 969 × 1148 / 0.844 | (609.5, 667) | 1241 / 1241 | 823148 | 0.13952 |

The optical center is the midpoint of the optical box in source coordinates. Dashboard is the widest pose relative to its optical height. Review, Subjects and Profile have tall optical boxes. Their source silhouettes and lower edges stay intact. A head rectangle cannot be reliably separated from paws, props and body pixels using alpha alone. Head measurements and pose anatomy are therefore left to manual annotation. Silhouette area below is the calibration metric.

### Threshold and component audit

Pillow read the original RGBA channels. NumPy counted pixels, and SciPy labeled eight-connected components per threshold. The optical metric includes all qualifying pixels, including Review’s detached one-pixel component. All strict components participate in containment, including faint islands, soft edges and any detached artwork. Lower-band horizontal extent measures every nonzero-alpha pixel in the last 100 source rows. No threshold authorizes removal of pixels.

| Asset | Bounds ≥8 | ≥16 | ≥32 | ≥64 | Alpha 1–7 / 1–127 pixel counts | Strict components / largest area | Optical components / largest area | Lower band x range |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| badges.png | (100, 127, 1132, 1254) | (100, 127, 1132, 1254) | (101, 127, 1132, 1254) | (101, 128, 1132, 1254) | 9245 / 12556 | 186 / 828462 | 1 / 816473 | (302, 1063) |
| complete.png | (78, 104, 1126, 1191) | (79, 104, 1126, 1191) | (79, 104, 1126, 1191) | (79, 104, 1126, 1191) | 8893 / 12207 | 112 / 839665 | 1 / 827721 | (267, 997) |
| dashboard.png | (141, 77, 1204, 1122) | (146, 83, 1196, 1122) | (151, 90, 1192, 1122) | (155, 96, 1189, 1122) | 98197 / 167829 | 972 / 916379 | 1 / 755187 | (136, 1291) |
| my-subjects.png | (113, 53, 1076, 1268) | (122, 63, 1068, 1268) | (127, 77, 1059, 1268) | (129, 83, 1056, 1268) | 118244 / 207267 | 483 / 1053007 | 1 / 846801 | (0, 1038) |
| notifications.png | (49, 96, 1016, 1402) | (49, 96, 1015, 1402) | (49, 97, 1015, 1402) | (49, 97, 1015, 1402) | 14337 / 17941 | 96 / 1011780 | 1 / 994129 | (176, 914) |
| profile-hero.png | (29, 103, 1090, 1402) | (29, 103, 1090, 1402) | (29, 104, 1090, 1402) | (29, 104, 1090, 1402) | 18470 / 22060 | 256 / 958118 | 1 / 936613 | (0, 975) |
| progress.png | (0, 38, 1106, 1284) | (0, 50, 1089, 1284) | (23, 67, 1074, 1284) | (42, 82, 1061, 1284) | 169037 / 319497 | 474 / 1219688 | 1 / 901622 | (0, 1089) |
| review.png | (107, 104, 1054, 1402) | (113, 112, 1048, 1402) | (120, 123, 1042, 1402) | (128, 132, 1036, 1402) | 108964 / 213247 | 585 / 1077913 | 2 / 867556 | (0, 1044) |
| settings.png | (122, 92, 1096, 1241) | (123, 92, 1094, 1241) | (124, 92, 1094, 1241) | (125, 92, 1094, 1241) | 48469 / 55869 | 263 / 878569 | 1 / 823148 | (121, 966) |

## H3.3 to H3.4 at 393 px

Hero width is 361px in the overlay-scrollbar reference case. H3.3 allowed 148.05 × 158px for strict bounds and reserved a 10px bottom gap. H3.4 allows 164.50 × 170px and reserves 2px. Optical equivalent length is the square root of threshold area after scaling. An optical target of 126.587px is shared across assets. See the implementation record for its derivation.

| Asset | H3.3 optical W × H | H3.4 optical W × H | Change to both | Optical equivalent length | Optical bottom clearance | H3.4 limit |
| --- | --- | --- | --- | --- | --- | --- |
| badges.png | 126.36 × 138.00 | 140.40 × 153.33 | 11.1% | 110.74 → 123.05 | 10.00 → 2.00 | Width |
| complete.png | 132.81 × 137.89 | 145.54 × 151.10 | 9.6% | 115.52 → 126.59 | 10.00 → 2.00 | Optical target |
| dashboard.png | 109.45 × 108.70 | 121.61 × 120.78 | 11.1% | 92.16 → 102.40 | 10.00 → 2.00 | Width |
| my-subjects.png | 115.38 × 147.53 | 124.15 × 158.74 | 7.6% | 114.66 → 123.37 | 10.00 → 2.00 | Height |
| notifications.png | 113.75 × 153.99 | 122.39 × 165.68 | 7.6% | 117.65 → 126.59 | 10.00 → 2.00 | Height |
| profile-hero.png | 121.51 × 148.94 | 130.74 × 160.25 | 7.6% | 111.05 → 119.48 | 10.00 → 2.00 | Height |
| progress.png | 125.27 × 147.79 | 134.78 × 159.01 | 7.6% | 116.84 → 125.72 | 10.00 → 2.00 | Height |
| review.png | 101.88 × 142.45 | 109.61 × 153.27 | 7.6% | 104.97 → 112.94 | 10.00 → 2.00 | Height |
| settings.png | 123.37 × 146.16 | 132.74 × 157.26 | 7.6% | 115.51 → 124.28 | 10.00 → 2.00 | Height |

Dashboard remains width-bound and Review remains height-bound. The optical equivalent lengths are 102.40px and 112.94px at this width. Equal perceived size requires visual review. Making Dashboard wider or Review taller here would exceed the available safety rectangle.

## Responsive matrix

Dashboard, Subjects, Review, Progress, Badges, Settings, Profile and Notifications all use 16px mobile workspace gutters in source. The matrix uses viewport minus 32px, with overlay scrollbars. Dashboard and Profile can reserve a classic scrollbar gutter. Subtract its actual width from the hero width before recalculating. The production layout uses the real available width. The Complete asset has no current hero assignment and uses the same reference gutters for comparison.

Each 180px hero has 12px left padding, 6px right padding and an 8px gap between equal tracks. The artwork width column deducts the 3px corner guard. Artwork height is 170px after 8px top and 2px bottom clearance. Slack is width × height remaining inside that artwork area. Right slack is the remaining width after clamping the optical center, excluding the 9px total clearance to the hero’s right edge. Unrounded values drive the calculation. Longer copy increases available height naturally.

| Asset | Viewport | Hero | Text | Art W | Art H | Safe scale | Target scale | Final scale | Safety W × H | Optical W × H | Optical bottom | W × H slack | Right slack | Limit |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| badges.png | 320 | 288 | 131.00 | 128.00 | 170 | 0.10596 | 0.14009 | 0.10596 | 128.00 × 130.44 | 109.25 × 119.31 | 2.00 | 0.00 × 39.56 | 0.00 | Width |
| badges.png | 375 | 343 | 158.50 | 155.50 | 170 | 0.12873 | 0.14009 | 0.12873 | 155.50 × 158.46 | 132.72 × 144.94 | 2.00 | 0.00 × 11.54 | 0.00 | Width |
| badges.png | 390 | 358 | 166.00 | 163.00 | 170 | 0.13493 | 0.14009 | 0.13493 | 163.00 × 166.10 | 139.12 × 151.94 | 2.00 | 0.00 × 3.90 | 0.00 | Width |
| badges.png | 393 | 361 | 167.50 | 164.50 | 170 | 0.13618 | 0.14009 | 0.13618 | 164.50 × 167.63 | 140.40 × 153.33 | 2.00 | 0.00 × 2.37 | 0.00 | Width |
| badges.png | 430 | 398 | 186.00 | 183.00 | 170 | 0.13810 | 0.14009 | 0.13810 | 166.82 × 170.00 | 142.38 × 155.50 | 2.00 | 16.18 × 0.00 | 9.81 | Height |
| badges.png | 639 | 607 | 290.50 | 287.50 | 170 | 0.13810 | 0.14009 | 0.13810 | 166.82 × 170.00 | 142.38 × 155.50 | 2.00 | 120.68 × 0.00 | 62.06 | Height |
| complete.png | 320 | 288 | 131.00 | 128.00 | 170 | 0.10978 | 0.13914 | 0.10978 | 128.00 × 128.44 | 114.83 × 119.22 | 2.00 | 0.00 × 41.56 | 0.00 | Width |
| complete.png | 375 | 343 | 158.50 | 155.50 | 170 | 0.13336 | 0.13914 | 0.13336 | 155.50 × 156.03 | 139.50 × 144.83 | 2.00 | 0.00 × 13.97 | 0.00 | Width |
| complete.png | 390 | 358 | 166.00 | 163.00 | 170 | 0.13979 | 0.13914 | 0.13914 | 162.24 × 162.79 | 145.54 × 151.10 | 2.00 | 0.76 × 7.21 | 0.76 | Optical target |
| complete.png | 393 | 361 | 167.50 | 164.50 | 170 | 0.14108 | 0.13914 | 0.13914 | 162.24 × 162.79 | 145.54 × 151.10 | 2.00 | 2.26 × 7.21 | 2.26 | Optical target |
| complete.png | 430 | 398 | 186.00 | 183.00 | 170 | 0.14530 | 0.13914 | 0.13914 | 162.24 × 162.79 | 145.54 × 151.10 | 2.00 | 20.76 × 7.21 | 13.03 | Optical target |
| complete.png | 639 | 607 | 290.50 | 287.50 | 170 | 0.14530 | 0.13914 | 0.13914 | 162.24 × 162.79 | 145.54 × 151.10 | 2.00 | 125.26 × 7.21 | 65.28 | Optical target |
| dashboard.png | 320 | 288 | 131.00 | 128.00 | 170 | 0.09169 | 0.14567 | 0.09169 | 128.00 × 102.88 | 94.62 × 93.98 | 2.00 | 0.00 × 67.12 | 0.00 | Width |
| dashboard.png | 375 | 343 | 158.50 | 155.50 | 170 | 0.11139 | 0.14567 | 0.11139 | 155.50 × 124.98 | 114.95 × 114.17 | 2.00 | 0.00 × 45.02 | 0.00 | Width |
| dashboard.png | 390 | 358 | 166.00 | 163.00 | 170 | 0.11676 | 0.14567 | 0.11676 | 163.00 × 131.01 | 120.50 × 119.68 | 2.00 | 0.00 × 38.99 | 0.00 | Width |
| dashboard.png | 393 | 361 | 167.50 | 164.50 | 170 | 0.11784 | 0.14567 | 0.11784 | 164.50 × 132.21 | 121.61 × 120.78 | 2.00 | 0.00 × 37.79 | 0.00 | Width |
| dashboard.png | 430 | 398 | 186.00 | 183.00 | 170 | 0.13109 | 0.14567 | 0.13109 | 183.00 × 147.08 | 135.28 × 134.37 | 2.00 | 0.00 × 22.92 | 0.00 | Width |
| dashboard.png | 639 | 607 | 290.50 | 287.50 | 170 | 0.15152 | 0.14567 | 0.14567 | 203.35 × 163.44 | 150.33 × 149.31 | 2.00 | 84.15 × 6.56 | 38.14 | Optical target |
| my-subjects.png | 320 | 288 | 131.00 | 128.00 | 170 | 0.11408 | 0.13756 | 0.11408 | 128.00 × 144.66 | 105.64 × 135.07 | 2.00 | 0.00 × 25.34 | 0.00 | Width |
| my-subjects.png | 375 | 343 | 158.50 | 155.50 | 170 | 0.13407 | 0.13756 | 0.13407 | 150.43 × 170.00 | 124.15 × 158.74 | 2.00 | 5.07 × 0.00 | 5.07 | Height |
| my-subjects.png | 390 | 358 | 166.00 | 163.00 | 170 | 0.13407 | 0.13756 | 0.13407 | 150.43 × 170.00 | 124.15 × 158.74 | 2.00 | 12.57 × 0.00 | 10.58 | Height |
| my-subjects.png | 393 | 361 | 167.50 | 164.50 | 170 | 0.13407 | 0.13756 | 0.13407 | 150.43 × 170.00 | 124.15 × 158.74 | 2.00 | 14.07 × 0.00 | 11.33 | Height |
| my-subjects.png | 430 | 398 | 186.00 | 183.00 | 170 | 0.13407 | 0.13756 | 0.13407 | 150.43 × 170.00 | 124.15 × 158.74 | 2.00 | 32.57 × 0.00 | 20.58 | Height |
| my-subjects.png | 639 | 607 | 290.50 | 287.50 | 170 | 0.13407 | 0.13756 | 0.13407 | 150.43 × 170.00 | 124.15 × 158.74 | 2.00 | 137.07 × 0.00 | 72.83 | Height |
| notifications.png | 320 | 288 | 131.00 | 128.00 | 170 | 0.11636 | 0.12696 | 0.11636 | 128.00 × 155.81 | 112.17 × 151.85 | 2.00 | 0.00 × 14.19 | 0.00 | Width |
| notifications.png | 375 | 343 | 158.50 | 155.50 | 170 | 0.12696 | 0.12696 | 0.12696 | 139.66 × 170.00 | 122.39 × 165.68 | 2.00 | 15.84 × 0.00 | 5.64 | Height |
| notifications.png | 390 | 358 | 166.00 | 163.00 | 170 | 0.12696 | 0.12696 | 0.12696 | 139.66 × 170.00 | 122.39 × 165.68 | 2.00 | 23.34 × 0.00 | 9.39 | Height |
| notifications.png | 393 | 361 | 167.50 | 164.50 | 170 | 0.12696 | 0.12696 | 0.12696 | 139.66 × 170.00 | 122.39 × 165.68 | 2.00 | 24.84 × 0.00 | 10.14 | Height |
| notifications.png | 430 | 398 | 186.00 | 183.00 | 170 | 0.12696 | 0.12696 | 0.12696 | 139.66 × 170.00 | 122.39 × 165.68 | 2.00 | 43.34 × 0.00 | 19.39 | Height |
| notifications.png | 639 | 607 | 290.50 | 287.50 | 170 | 0.12696 | 0.12696 | 0.12696 | 139.66 × 170.00 | 122.39 × 165.68 | 2.00 | 147.84 × 0.00 | 71.64 | Height |
| profile-hero.png | 320 | 288 | 131.00 | 128.00 | 170 | 0.11700 | 0.13080 | 0.11700 | 128.00 × 161.11 | 123.90 × 151.87 | 2.00 | 0.00 × 8.89 | 0.00 | Width |
| profile-hero.png | 375 | 343 | 158.50 | 155.50 | 170 | 0.12346 | 0.13080 | 0.12346 | 135.06 × 170.00 | 130.74 × 160.25 | 2.00 | 20.44 × 0.00 | 11.76 | Height |
| profile-hero.png | 390 | 358 | 166.00 | 163.00 | 170 | 0.12346 | 0.13080 | 0.12346 | 135.06 × 170.00 | 130.74 × 160.25 | 2.00 | 27.94 × 0.00 | 15.51 | Height |
| profile-hero.png | 393 | 361 | 167.50 | 164.50 | 170 | 0.12346 | 0.13080 | 0.12346 | 135.06 × 170.00 | 130.74 × 160.25 | 2.00 | 29.44 × 0.00 | 16.26 | Height |
| profile-hero.png | 430 | 398 | 186.00 | 183.00 | 170 | 0.12346 | 0.13080 | 0.12346 | 135.06 × 170.00 | 130.74 × 160.25 | 2.00 | 47.94 × 0.00 | 25.51 | Height |
| profile-hero.png | 639 | 607 | 290.50 | 287.50 | 170 | 0.12346 | 0.13080 | 0.12346 | 135.06 × 170.00 | 130.74 × 160.25 | 2.00 | 152.44 × 0.00 | 77.76 | Height |
| progress.png | 320 | 288 | 131.00 | 128.00 | 170 | 0.11408 | 0.13331 | 0.11408 | 128.00 × 146.48 | 116.14 × 137.01 | 2.00 | 0.00 × 23.52 | 0.00 | Width |
| progress.png | 375 | 343 | 158.50 | 155.50 | 170 | 0.13240 | 0.13331 | 0.13240 | 148.55 × 170.00 | 134.78 × 159.01 | 2.00 | 6.95 × 0.00 | 2.28 | Height |
| progress.png | 390 | 358 | 166.00 | 163.00 | 170 | 0.13240 | 0.13331 | 0.13240 | 148.55 × 170.00 | 134.78 × 159.01 | 2.00 | 14.45 × 0.00 | 6.03 | Height |
| progress.png | 393 | 361 | 167.50 | 164.50 | 170 | 0.13240 | 0.13331 | 0.13240 | 148.55 × 170.00 | 134.78 × 159.01 | 2.00 | 15.95 × 0.00 | 6.78 | Height |
| progress.png | 430 | 398 | 186.00 | 183.00 | 170 | 0.13240 | 0.13331 | 0.13240 | 148.55 × 170.00 | 134.78 × 159.01 | 2.00 | 34.45 × 0.00 | 16.03 | Height |
| progress.png | 639 | 607 | 290.50 | 287.50 | 170 | 0.13240 | 0.13331 | 0.13240 | 148.55 × 170.00 | 134.78 × 159.01 | 2.00 | 138.95 × 0.00 | 68.28 | Height |
| review.png | 320 | 288 | 131.00 | 128.00 | 170 | 0.11552 | 0.13591 | 0.11552 | 128.00 × 161.96 | 104.43 × 146.02 | 2.00 | 0.00 × 8.04 | 0.00 | Width |
| review.png | 375 | 343 | 158.50 | 155.50 | 170 | 0.12126 | 0.13591 | 0.12126 | 134.35 × 170.00 | 109.61 × 153.27 | 2.00 | 21.15 × 0.00 | 13.97 | Height |
| review.png | 390 | 358 | 166.00 | 163.00 | 170 | 0.12126 | 0.13591 | 0.12126 | 134.35 × 170.00 | 109.61 × 153.27 | 2.00 | 28.65 × 0.00 | 17.72 | Height |
| review.png | 393 | 361 | 167.50 | 164.50 | 170 | 0.12126 | 0.13591 | 0.12126 | 134.35 × 170.00 | 109.61 × 153.27 | 2.00 | 30.15 × 0.00 | 18.47 | Height |
| review.png | 430 | 398 | 186.00 | 183.00 | 170 | 0.12126 | 0.13591 | 0.12126 | 134.35 × 170.00 | 109.61 × 153.27 | 2.00 | 48.65 × 0.00 | 27.72 | Height |
| review.png | 639 | 607 | 290.50 | 287.50 | 170 | 0.12126 | 0.13591 | 0.12126 | 134.35 × 170.00 | 109.61 × 153.27 | 2.00 | 153.15 × 0.00 | 79.97 | Height |
| settings.png | 320 | 288 | 131.00 | 128.00 | 170 | 0.12439 | 0.13952 | 0.12439 | 128.00 × 154.37 | 120.54 × 142.80 | 2.00 | 0.00 × 15.63 | 0.00 | Width |
| settings.png | 375 | 343 | 158.50 | 155.50 | 170 | 0.13699 | 0.13952 | 0.13699 | 140.96 × 170.00 | 132.74 × 157.26 | 2.00 | 14.54 × 0.00 | 9.19 | Height |
| settings.png | 390 | 358 | 166.00 | 163.00 | 170 | 0.13699 | 0.13952 | 0.13699 | 140.96 × 170.00 | 132.74 × 157.26 | 2.00 | 22.04 × 0.00 | 12.94 | Height |
| settings.png | 393 | 361 | 167.50 | 164.50 | 170 | 0.13699 | 0.13952 | 0.13699 | 140.96 × 170.00 | 132.74 × 157.26 | 2.00 | 23.54 × 0.00 | 13.69 | Height |
| settings.png | 430 | 398 | 186.00 | 183.00 | 170 | 0.13699 | 0.13952 | 0.13699 | 140.96 × 170.00 | 132.74 × 157.26 | 2.00 | 42.04 × 0.00 | 22.94 | Height |
| settings.png | 639 | 607 | 290.50 | 287.50 | 170 | 0.13699 | 0.13952 | 0.13699 | 140.96 × 170.00 | 132.74 × 157.26 | 2.00 | 146.54 × 0.00 | 75.19 | Height |
