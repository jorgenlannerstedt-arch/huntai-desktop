# Figma to Replit Import Guide

## Method 1: Figma to Code Export (Recommended)

### Step 1: Export from Figma
1. Select your mobile screens in Figma
2. Use "Figma to React" or "Figma to Code" plugin
3. Choose settings:
   - Framework: React
   - Language: TypeScript
   - Styling: Tailwind CSS
   - Components: Functional components with hooks

### Step 2: Import to Replit
1. Copy generated components to `client/src/components/mobile/`
2. Update imports to use our existing components from `@/components/ui/`
3. Replace any hardcoded data with our API calls

## Method 2: Asset Export + Manual Implementation

### Step 1: Export Assets
1. Select all images, icons, and graphics
2. Export as SVG (preferred) or PNG
3. Download as ZIP

### Step 2: Upload to Replit
1. Extract assets to `client/src/assets/mobile/`
2. Reference in components using `import assetPath from "@assets/mobile/image.svg"`

### Step 3: Implement Screens
Create component files for each screen:
- `mobile-welcome.tsx` - Hunt entry screen
- `mobile-dashboard.tsx` - Main hunt dashboard
- `mobile-map.tsx` - GPS tracking map
- `mobile-status.tsx` - Hunter status updates
- `mobile-chat.tsx` - Real-time communication

## Method 3: Direct Component Creation

I can help you create the mobile components based on your Figma design descriptions. Just describe:
- Screen layouts
- Color schemes
- Component hierarchy
- User interactions

## Current Mobile Structure

```
client/src/
├── pages/mobile-hunt.tsx          # Main mobile hunt page
├── components/mobile/
│   └── mobile-hunt-app.tsx        # Current mobile app component
└── assets/mobile/                 # Place your exported assets here
```

## Integration Points

Your Figma components will integrate with:
- Hunt invitation data: `/api/mobile-hunt/${huntId}`
- User assignments: `/api/mobile-hunt/${huntId}/my-assignments`
- Active hunters: `/api/mobile-hunt/${huntId}/active-hunters`
- GPS tracking: Real-time WebSocket updates

## Next Steps

1. Choose your preferred import method
2. If using Method 1: Share the exported React code
3. If using Method 2: Upload asset files to the `attached_assets` folder
4. If using Method 3: Describe your screen designs

Which method would you prefer to use?