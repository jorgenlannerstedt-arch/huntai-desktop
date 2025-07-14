# Huntbase Mobile App - Figma Design System

## Brand Colors (HSL Format)
```
Primary Colors:
- Sage Background: hsl(48, 28%, 90%) - #efeddf
- Orange Primary: hsl(24, 95%, 53%) - #f97316
- Orange Hover: hsl(24, 95%, 47%) - #ea580c

Semantic Colors:
- Success: hsl(142, 71%, 45%) - #16a34a
- Warning: hsl(45, 93%, 47%) - #eab308
- Error: hsl(0, 84%, 60%) - #ef4444

Grayscale:
- Gray 900: hsl(224, 11%, 15%) - #1f2937
- Gray 600: hsl(220, 9%, 46%) - #4b5563
- Gray 400: hsl(218, 11%, 65%) - #9ca3af
- Gray 200: hsl(220, 13%, 91%) - #e5e7eb
- Gray 100: hsl(220, 14%, 96%) - #f3f4f6
- White: hsl(0, 0%, 100%) - #ffffff
```

## Typography Scale
```
Heading Large: 24px, font-weight: 700, line-height: 1.2
Heading Medium: 20px, font-weight: 600, line-height: 1.3
Heading Small: 18px, font-weight: 600, line-height: 1.4
Body Large: 16px, font-weight: 400, line-height: 1.5
Body Medium: 14px, font-weight: 400, line-height: 1.5
Body Small: 12px, font-weight: 400, line-height: 1.4
Caption: 10px, font-weight: 500, line-height: 1.3
```

## Spacing System (8px grid)
```
xs: 4px
sm: 8px
md: 16px
lg: 24px
xl: 32px
2xl: 48px
3xl: 64px
```

## Component Specifications

### Buttons
- **Primary Button**: 
  - Background: #f97316 (orange)
  - Height: 44px minimum (touch target)
  - Padding: 12px 24px
  - Border radius: 6px
  - Font: 14px, weight 500

- **Secondary Button**:
  - Background: transparent
  - Border: 1px solid #d1d5db
  - Same dimensions as primary

### Cards
- **Background**: #ffffff
- **Border radius**: 8px
- **Shadow**: 0 1px 3px rgba(0, 0, 0, 0.1)
- **Padding**: 16px

### Input Fields
- **Height**: 44px
- **Border**: 1px solid #d1d5db
- **Border radius**: 6px
- **Padding**: 12px 16px
- **Focus state**: Border color #f97316

## Mobile Screen Sizes
- **Primary**: 375x812px (iPhone 13 Pro)
- **Secondary**: 414x896px (iPhone 14 Plus)
- **Minimum touch target**: 44x44px

## Icons
Use Lucide React icon style:
- **Stroke width**: 2px
- **Size**: 16px (sm), 20px (md), 24px (lg)
- **Color**: Inherit from parent

## Hunt App Specific Components

### GPS Status Indicator
- **Active**: Green circle (8px) + "GPS Aktiv"
- **Searching**: Yellow circle (8px) + "Söker GPS"
- **Inactive**: Red circle (8px) + "GPS Inaktiv"

### Hunter Status Cards
- **Online**: Green border (2px), profile image, name, last seen
- **Offline**: Gray border (1px), grayed out profile image
- **Dimensions**: Full width, 60px height

### Pass Assignment Card
- **Current Stand**: Green background (#16a34a), white text
- **Next Stand**: Orange background (#f97316), white text
- **Completed**: Gray background (#6b7280), white text

### Map Controls
- **GPS Center Button**: Floating, bottom-right, 56px circle
- **Layer Toggle**: Top-left, 40px height chips
- **Zoom Controls**: Right side, 40px squares

## Offline States
- **Indicator**: Yellow banner at top
- **Message**: "Offline-läge aktiv"
- **Background**: rgba(234, 179, 8, 0.1)

## Loading States
- **Spinner**: Orange (#f97316), 24px
- **Skeleton**: Gray (#e5e7eb) background with shimmer
- **Progress**: Orange progress bar, 4px height

## Export Guidelines
1. Export all icons as SVG
2. Use CSS export for spacing values
3. Document all interactive states
4. Include responsive breakpoints
5. Export color values as HSL