# Figma Component Templates for Mobile Hunt App

## Component Library Structure

### 1. **Buttons**
Create these as Figma components with variants:

**Primary Button (Orange)**
```
Component: Button/Primary
Variants: Default, Hover, Disabled
Size: 375×44px (full width), 120×44px (small)
Background: #F97316
Text: #FFFFFF, 14px, weight 500
Border radius: 6px
```

**Secondary Button**
```
Component: Button/Secondary  
Variants: Default, Hover, Disabled
Size: 375×44px (full width), 120×44px (small)
Background: transparent
Border: 1px solid #D1D5DB
Text: #374151, 14px, weight 500
Border radius: 6px
```

**Icon Button**
```
Component: Button/Icon
Variants: Default, Hover, Disabled
Size: 44×44px (minimum touch target)
Background: #F97316
Icon: 20×20px, stroke-width 2px
Border radius: 50%
```

### 2. **Cards**
**Hunt Status Card**
```
Component: Card/HuntStatus
Variants: Current (Green), Next (Orange), Completed (Gray)
Size: 343×80px (mobile full width - 32px padding)
Background: variant color at 10% opacity
Border: 1px solid variant color
Border radius: 8px
Padding: 16px
```

**Hunter Card**
```
Component: Card/Hunter
Variants: Online, Offline
Size: 343×60px
Background: #FFFFFF
Border: 1px solid #E5E7EB
Border radius: 8px
Padding: 12px
```

### 3. **Status Indicators**
**GPS Status**
```
Component: Indicator/GPS
Variants: Active (Green), Searching (Yellow), Inactive (Red)
Size: Auto-layout
Circle: 8×8px
Text: 12px, weight 400
```

**Connection Status**
```
Component: Indicator/Connection
Variants: Online (WiFi), Offline (WiFi-off)
Size: 24×24px
Icon: 16×16px
Background: #F3F4F6
Border radius: 4px
```

### 4. **Navigation**
**Bottom Navigation**
```
Component: Navigation/Bottom
Size: 375×80px (full width)
Background: #FFFFFF
Border-top: 1px solid #E5E7EB
Items: 3 columns, auto-layout
Item size: 110×60px each
```

**Tab Item**
```
Component: Navigation/TabItem
Variants: Active, Inactive
Size: 110×60px
Icon: 20×20px
Text: 10px, weight 500
```

### 5. **Input Fields**
**Search Input**
```
Component: Input/Search
Size: 343×44px
Background: #F9FAFB
Border: 1px solid #D1D5DB
Border radius: 6px
Padding: 12px 16px
Placeholder: #9CA3AF
```

### 6. **Map Components**
**Map Container**
```
Component: Map/Container
Size: 375×400px (or full screen)
Background: #F3F4F6 (placeholder)
Border radius: 8px (if not full screen)
```

**Map Controls**
```
Component: Map/Controls
GPS Button: 56×56px circle, bottom-right
Zoom Controls: 40×40px each, right side
Layer Toggles: 80×32px chips, top-left
```

### 7. **Offline Banner**
```
Component: Banner/Offline
Size: 375×48px
Background: rgba(234, 179, 8, 0.1)
Border-bottom: 1px solid #FCD34D
Icon: WiFi-off 16×16px
Text: 14px, weight 500, #92400E
```

## Screen Templates

### 1. **Hunt Connection Screen**
```
Frame: 375×812px
Components:
- Header (with GPS status)
- Hunt info card
- Connection button (primary)
- Safety instructions
- Bottom navigation
```

### 2. **Live Hunt Dashboard**
```
Frame: 375×812px
Components:
- Header (with connection status)
- Map container (full width)
- Current assignment card
- Quick actions (2×2 grid)
- Active hunters list
- Bottom navigation
```

### 3. **Pass Assignment View**
```
Frame: 375×812px
Components:
- Header
- Current pass card (green)
- Next pass card (orange)
- Time remaining indicator
- Navigation to pass button
- Bottom navigation
```

### 4. **Chat Interface**
```
Frame: 375×812px
Components:
- Header (with participant count)
- Message list (scrollable)
- Input field with send button
- Bottom navigation
```

## Design System Setup Instructions

1. **Create Master Frame**: Start with 375×812px frame
2. **Set up Grid**: 16px margins, 16px gutters
3. **Create Color Styles**: Add all HSL values as color styles
4. **Text Styles**: Create typography scale as text styles
5. **Component Library**: Build all components with variants
6. **Auto-layout**: Use for responsive components
7. **Constraints**: Set proper constraints for responsiveness

## Export Guidelines

**For Developer Handoff:**
- Export spacing tokens as CSS variables
- Export color palette as HSL values
- Export typography scale with line-heights
- Export component measurements with padding/margin
- Include interaction states (hover, active, disabled)
- Document touch target sizes (minimum 44×44px)

## Testing Considerations

**Mobile Usability:**
- Test on actual device size (375×812px)
- Check touch target sizes
- Verify text readability
- Test offline state visibility
- Validate GPS indicator placement
- Check one-handed usage patterns

**Accessibility:**
- Ensure color contrast meets WCAG standards
- Test with larger text sizes
- Verify focus states for keyboard navigation
- Check screen reader compatibility

This template provides a complete foundation for designing your mobile hunt app in Figma with all the components needed for smooth implementation in Replit.