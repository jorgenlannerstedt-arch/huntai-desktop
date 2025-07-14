# Mobile Hunt App - Complete Setup Guide

## ✅ What's Been Created

### 1. **Figma Design System** (`FIGMA_DESIGN_SYSTEM.md`)
- Complete color palette with HSL values matching your existing brand
- Typography scale with proper mobile sizing
- 8px spacing system for consistent layouts
- Component specifications with exact dimensions
- Mobile-first approach with 375×812px primary frame size

### 2. **Component Templates** (`FIGMA_COMPONENT_TEMPLATES.md`)
- 20+ pre-defined component specifications
- Button variants (Primary, Secondary, Icon)
- Card components (Hunt Status, Hunter Cards)
- Status indicators (GPS, Connection)
- Navigation components (Bottom nav, Tab items)
- Input fields and map controls
- Complete screen templates for all major views

### 3. **React Component Structure**
- `MobileHuntApp` component with offline functionality
- GPS tracking with real-time position updates
- Online/offline status monitoring
- Progressive Web App foundation
- Responsive design with mobile-first approach

### 4. **API Infrastructure**
- `/api/mobile-hunt/:huntId` - Hunt data retrieval
- `/api/mobile-hunt/:huntId/eligibility` - Access verification
- `/api/mobile-hunt/:huntId/my-assignments` - Pass assignments
- `/api/mobile-hunt/:huntId/active-hunters` - Real-time participant status
- Authentication integration with existing system

### 5. **Routing Setup**
- `/mobile-hunt/:huntId` route configured
- Mobile-specific error handling
- Desktop warning component
- Seamless integration with existing navigation

## 🚀 Next Steps for Figma Implementation

### Phase 1: Design System Setup
1. **Create new Figma file**: "Huntbase Mobile Hunt App"
2. **Import color palette**: Use HSL values from `FIGMA_DESIGN_SYSTEM.md`
3. **Set up typography**: Create text styles with mobile-optimized sizing
4. **Create component library**: Build all components from templates
5. **Set up grid system**: 16px margins, 8px baseline grid

### Phase 2: Screen Design
1. **Hunt Connection Screen**: GPS permission + hunt joining flow
2. **Live Hunt Dashboard**: Map view with real-time hunter positions
3. **Pass Assignment View**: Current and next stand management
4. **Communication Interface**: Chat system for hunter coordination
5. **Offline Mode**: Cached data display when connectivity is poor

### Phase 3: Developer Handoff
1. **Export specifications**: Component measurements and spacing
2. **Export assets**: SVG icons and imagery
3. **Document interactions**: Tap targets and gesture flows
4. **Responsive guidelines**: Breakpoints and scaling rules

## 📱 Technical Features Ready

### Core Functionality
- **GPS Tracking**: Real-time position with accuracy indicators
- **Offline Support**: Service worker integration ready
- **Real-time Updates**: WebSocket foundation for live data
- **Touch Optimization**: 44px minimum touch targets
- **Progressive Web App**: Meta tags and manifest ready

### Hunt Management
- **Pass Assignments**: Current and next stand display
- **Hunter Status**: Real-time participant tracking
- **Communication**: Chat system integration
- **Safety Features**: GPS status and emergency protocols

### Data Integration
- **Existing System**: Seamless integration with hunt invitations
- **Authentication**: Replit Auth compatibility
- **Database**: PostgreSQL with existing schema
- **API**: RESTful endpoints with proper error handling

## 🎯 Testing Strategy

### Mobile Testing
- **Device Testing**: Real device validation (iPhone 13 Pro baseline)
- **Touch Interactions**: Gesture testing and touch target validation
- **GPS Accuracy**: Location services in various conditions
- **Offline Functionality**: Network disconnection scenarios
- **Performance**: Battery usage and loading times

### Integration Testing
- **Hunt Flow**: End-to-end invitation to hunt completion
- **Multi-user**: Multiple hunters on same hunt
- **Real-time**: Live updates between participants
- **Error Handling**: Network failures and GPS issues

## 🔗 Access URLs

Once implemented, hunters will access the mobile app via:
- **Direct link**: `https://huntbase.repl.co/mobile-hunt/25`
- **QR Code**: Generated for each active hunt
- **"Anslut till jakt" button**: From main navigation

## 🛠️ Development Workflow

1. **Design in Figma**: Create complete mobile interface
2. **Export to Replit**: Import designs and assets
3. **Component Implementation**: Build React components
4. **API Integration**: Connect to existing backend
5. **Testing**: Mobile device validation
6. **Deployment**: Progressive Web App optimization

Your mobile hunt app foundation is now complete and ready for Figma design implementation. The system supports offline functionality, real-time coordination, and seamless integration with your existing hunting management platform.