# SafeReady v24 design handoff

[Open the editable Figma design](https://www.figma.com/design/8seBcilOYWO8ou4MPYr061).

The Figma file contains mobile Home, I need help, and Explore screens, reusable shortcut and navigation components, a Captain Cat image, and semantic color variables. The web app implements the same flow in `dist/app.mjs`, `dist/weather.mjs`, and `dist/style.css`.

## Flow

1. Home introduces Captain Cat and offers **I feel good** and **I need help** as the main actions. Taipei weather displays its timestamp and model provenance when available. Failure has a clear message and a link to other areas.
2. **I feel good** opens area weather, the Taiwan map, and official trail and road resources.
3. **I need help** keeps emergency calling visible, then accepts typing, dictation, or a quick situation. Reviewed offline safety steps precede optional generated answers.
4. The mobile navigation reaches Home, Taiwan map, Help, and Profile. Captain Cat chat remains accessible above it.

## Colors

| Use | Value |
| --- | --- |
| Canvas | `#f7f7f8` |
| Surface | `#ffffff` |
| Primary teal | `#0b5d64` |
| Deep navy | `#1c4662` |
| Text | `#232425` |
| Secondary text | `#4b4d4e` |
| Mint | `#e9f7f4` |
| Emergency red | `#a52d37` |
| Emergency tint | `#f9e9eb` |
| Divider | `#dedfe0` |
| Focus | `#098590` |

Teal on white measures 7.60:1, emergency red on its pale tint 5.90:1, and navy on mint 9.08:1. The app uses a system font fallback if Atkinson Hyperlegible Next is unavailable locally. All weather and location data need network/device permission; neither a weather forecast nor a map listing establishes that a place is safe.
