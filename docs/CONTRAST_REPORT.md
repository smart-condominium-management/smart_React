# WCAG AA Contrast Report

Target minimum ratio: **4.5:1** for normal text (WCAG 2.1 Level AA).

## Audit Findings & Fix Applied

Before this audit, Light theme MUI `Tabs` (`.Mui-selected`), outlined primary `Chip` (`SuperPlaceholderPage`), and focused `InputLabel` defaulted to `palette.primary.main` (`#E0A815`), which yielded **2.15:1** on `#FFFFFF` and **1.94:1** on `#F6F3EC` (**FAIL**).

**Fix in [`src/theme/createAppTheme.ts`](../src/theme/createAppTheme.ts):** Overrode `MuiTab` (`&.Mui-selected`), `MuiTabs` indicator, `MuiChip` (`outlinedPrimary`), `MuiInputLabel` (`&.Mui-focused`), and `MuiOutlinedInput` (`&.Mui-focused`) to use `tokens.goldText` (`#7D5500` in Light, `#F0BD35` in Dark), lifting all those pairs to **6.62:1** / **5.98:1** (Light) and **9.87:1** / **10.74:1** (Dark).

## Measured Contrast Ratios (After Fix)

### Light Theme (`DESIGN_TOKENS.light`)

| Text / Foreground | Background | Hex Pair | Contrast Ratio | Status |
| --- | --- | --- | --- | --- |
| `textPrimary` | `bgDefault` | `#181715` on `#F6F3EC` | **16.17:1** | PASS |
| `textPrimary` | `bgPaper` | `#181715` on `#FFFFFF` | **17.91:1** | PASS |
| `textPrimary` | `bgSubtle` | `#181715` on `#EFEAE0` | **14.94:1** | PASS |
| `textSecondary` | `bgDefault` | `#5E5A52` on `#F6F3EC` | **6.19:1** | PASS |
| `textSecondary` | `bgPaper` | `#5E5A52` on `#FFFFFF` | **6.86:1** | PASS |
| `textSecondary` | `bgSubtle` | `#5E5A52` on `#EFEAE0` | **5.72:1** | PASS |
| `goldContrastText` | `goldMain` (contained button / badge) | `#181715` on `#E0A815` | **8.34:1** | PASS |
| `goldContrastText` | `goldHover` | `#181715` on `#C9950E` | **6.64:1** | PASS |
| `goldText` (links, text/outlined buttons, active tabs, focused labels, primary outlined chips) | `bgPaper` | `#7D5500` on `#FFFFFF` | **6.62:1** | PASS |
| `goldText` | `bgDefault` | `#7D5500` on `#F6F3EC` | **5.98:1** | PASS |
| `navActiveText` | `navActiveBg` | `#7D5500` on `#FBF3DC` | **5.98:1** | PASS |
| `success` | `bgPaper` / `bgDefault` | `#1B6E3D` on `#FFFFFF` / `#F6F3EC` | **6.28:1** / **5.67:1** | PASS |
| `warning` | `bgPaper` / `bgDefault` | `#9A5B00` on `#FFFFFF` / `#F6F3EC` | **5.43:1** / **4.90:1** | PASS |
| `error` | `bgPaper` / `bgDefault` | `#B42318` on `#FFFFFF` / `#F6F3EC` | **6.57:1** / **5.93:1** | PASS |
| `info` | `bgPaper` / `bgDefault` | `#175CD3` on `#FFFFFF` / `#F6F3EC` | **5.99:1** / **5.40:1** | PASS |

### Dark Theme (`DESIGN_TOKENS.dark`)

| Text / Foreground | Background | Hex Pair | Contrast Ratio | Status |
| --- | --- | --- | --- | --- |
| `textPrimary` | `bgDefault` | `#F4F3F0` on `#121212` | **16.88:1** | PASS |
| `textPrimary` | `bgPaper` | `#F4F3F0` on `#1B1B1B` | **15.52:1** | PASS |
| `textPrimary` | `bgSubtle` | `#F4F3F0` on `#242424` | **13.99:1** | PASS |
| `textSecondary` | `bgDefault` | `#A8A59E` on `#121212` | **7.62:1** | PASS |
| `textSecondary` | `bgPaper` | `#A8A59E` on `#1B1B1B` | **7.01:1** | PASS |
| `textSecondary` | `bgSubtle` | `#A8A59E` on `#242424` | **6.31:1** | PASS |
| `goldContrastText` | `goldMain` (contained button / badge) | `#181715` on `#EAB320` | **9.36:1** | PASS |
| `goldContrastText` | `goldHover` | `#181715` on `#F5C43D` | **10.96:1** | PASS |
| `goldText` (links, text/outlined buttons, active tabs, focused labels, primary outlined chips) | `bgPaper` | `#F0BD35` on `#1B1B1B` | **9.87:1** | PASS |
| `goldText` | `bgDefault` | `#F0BD35` on `#121212` | **10.74:1** | PASS |
| `navActiveText` | `navActiveBg` | `#F0BD35` on `#2A2416` | **8.83:1** | PASS |
| `success` | `bgPaper` / `bgDefault` | `#4ADE80` on `#1B1B1B` / `#121212` | **9.88:1** / **10.75:1** | PASS |
| `warning` | `bgPaper` / `bgDefault` | `#FBBF24` on `#1B1B1B` / `#121212` | **10.32:1** / **11.22:1** | PASS |
| `error` | `bgPaper` / `bgDefault` | `#F87171` on `#1B1B1B` / `#121212` | **6.23:1** / **6.77:1** | PASS |
| `info` | `bgPaper` / `bgDefault` | `#60A5FA` on `#1B1B1B` / `#121212` | **6.77:1** / **7.37:1** | PASS |
