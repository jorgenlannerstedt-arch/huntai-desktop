# HuntAi - Hunting Management System

## Overview
HuntAi is a comprehensive, cross-platform (iOS and Android) hunting management application. It facilitates hunting property management, guest hunter invitations via QR codes, hunt tracking, social interactions, and real-time communication. The project aims to deliver a production-ready, highly reliable, and user-centric native mobile platform, transitioning from a web prototype. Key capabilities include universal QR code deep-linking for hunt access, advanced shot detection, AI-assisted species classification, sophisticated dog tracking, and efficient communication, setting a new standard for digital hunting tools. The business vision is to become the leading digital tool for hunters, offering unparalleled features for property management and hunt organization, with market potential in the global hunting community.

## User Preferences
Preferred communication style: Simple, everyday language.
Background preferences: No SVG illustrations or fallbacks - use custom uploaded images only for backgrounds.
Text handling workflow: When user describes text that needs to be changed to another font, remove the original text from the SVG file and implement it as a React component overlay with proper styling. This approach provides better control over typography and prevents visual conflicts between SVG text and React components.
Design workflow: Import individual assets from Figma and build layouts in Replit for better positioning control - background images separate from interactive elements. This approach provides better responsive design and maintainability than trying to position elements over complete Figma screens.

- **CRITICAL**: Never change design elements without explicit user permission
- User wants to maintain control over all UI/UX design decisions
- Always ask before modifying layouts, positioning, or visual elements
- **CRITICAL LESSON LEARNED**: Do not attempt major layout restructuring without user approval - this broke the Full Invitation page completely
- **Save the Date page is OFF-LIMITS**: Never modify the Save the Date page design under any circumstances
- **Layout positioning system is fundamentally broken**: Current absolute positioning causes overlaps and ignores user instructions

## Recent Changes

### August 29, 2025 - Critical Hunt Security Fixes Complete
- **SECURITY CRITICAL**: Fixed hunt assignment API that was hardcoded to hunt 18, now works for all hunts including hunt 28
- **HUNT SAFETY**: Resolved hunting stands loading issue (0 stands) by fixing property access checks for invited hunters
- **API SECURITY**: Hunt assignment endpoint now properly validates users and returns correct pass assignments (Jörgen → stand "39b")
- **ACCESS CONTROL**: Mobile users with active hunt invitations can now see hunting stands even without property ownership
- **DATA INTEGRITY**: All 250 hunting stands from property 54 (Bergvik) now load correctly for hunt participants
- **AUTHENTICATION**: Mobile hunt API endpoints working properly with isMobileAuthenticated middleware

### August 27, 2025 - Mobile Authentication & UI Fixes Complete
- **AUTHENTICATION FIX**: Fixed mobile device authentication bypass causing unauthorized access to property borders
- **UI LOADING FIX**: Resolved "Användare, laddar..." loading state stuck on TheBox for unauthenticated mobile users
- **ADMIN MENU FIX**: Restricted "Jaktledare admin" menu item to only show for authenticated users with active hunts
- **MOBILE ROUTING**: Enhanced mobile app startup logic to prevent unauthenticated users from accessing NavigateToStand component
- **DATA CLEANUP**: Added automatic clearing of stale localStorage authentication data for proper mobile testing

### August 24, 2025 - Trophy Card Species Filtering System Complete
- **CRITICAL BUG FIX**: Fixed trophy card click handlers that were completely broken due to React Hook order violations
- **Navigation Fix**: Replaced window.location.href with React Router navigation using wouter's useLocation hook
- **URL Parameter Fix**: Corrected hunt list page to use window.location.search for reading query parameters instead of wouter location
- **Species Filtering**: Trophy cards now properly navigate to filtered hunt lists showing "Jaktminnen – [Species]" headers
- **Parameter Consistency**: Standardized on 'art' URL parameter throughout the system for species filtering
- **User Experience**: Trophy card clicks now instantly filter hunt memories by species, showing only relevant hunts

### August 24, 2025 - Adaptive Wind Particle Colors Complete
- **FEATURE ENHANCEMENT**: Wind particles now adapt to map background for optimal visibility
- **Color Logic**: Blue particles (bg-blue-400) display on light map style for better contrast
- **Fallback Colors**: Yellow particles (bg-yellow-400) continue on outdoors/satellite styles
- **Visual Polish**: Updated particle glow effects and gradients to match color schemes
- **Technical Implementation**: Uses mapStyleType state to conditionally render appropriate particle colors

### August 24, 2025 - App Rebranding to HuntAi Complete
- **APP NAME CHANGE**: Complete rebranding from "Huntcenter" to "HuntAi" throughout the entire application
- **Email Templates**: Updated all email templates, calendar invitations, and footer signatures to use HuntAi branding
- **Mobile Components**: Updated login forms, account creation, and mobile interface copyright notices to HuntAi
- **Documentation**: Updated all markdown files, system status pages, and design system documentation
- **Logo References**: Updated alt text and component references to reflect new HuntAi branding
- **Domain References**: Updated calendar UIDs and website links to use huntai.se domain
- **Comprehensive Coverage**: Updated fallback SVG logos, error messages, and footer text across the platform

### August 23, 2025 - Professional Wind Visualization System Complete
- **FEATURE COMPLETED**: Advanced scent flow visualization with sophisticated particle animation system
- **Wide Arc Pattern**: 30 particles shooting from hunter position in 60-degree cone showing realistic scent dispersion
- **Refined Animation**: Smooth, slow-moving particles (120ms intervals) with extended 400px range for comprehensive wind assessment
- **Professional Aesthetics**: Small, elegant particles (8px) with subtle glow effects that complement hunting interface
- **Technical Excellence**: Session storage for wind persistence, individual particle trajectories, gradual opacity fading
- **User Experience**: 8-second automatic display, consistent wind direction throughout hunt session

### August 23, 2025 - Mobile Admin Pass Assignment System Complete
- **SYSTEM COMPLETED**: Mobile admin pass assignment (passfördelning) fully functional with proper database persistence
- **API Integration**: Fixed API call format to use correct participant IDs from database rather than generated session data
- **React Optimization**: Resolved duplicate key warnings by implementing unique composite keys for all mapped components
- **Data Integrity**: Pass assignments now properly save and restore from database without clearing unmodified assignments
- **Error Handling**: Enhanced logging and error states for debugging complex assignment scenarios
- **UI Polish**: Fixed all React warnings and improved component stability

### Previous Enhancements - Enhanced Wildlife Observation System
- **Major Enhancement**: Advanced parsing for complex hunting reports with both shots and observations
- **Smart Detection**: System now distinguishes between hunting verbs ("sköt", "träffade", "fällde") and observation verbs ("såg", "observerat", "upptäckt")
- **Complex Sentence Support**: Handles reports like "jag sköt ett rådjur och såg ytterligare ett rådjur och ett vildsvin" correctly parsing as 1 shot + 1 observation + 1 observation
- **Alternative Names**: Supports "gris" as alternative name for "vildsvin", plus animal types "sugga"/"galt" (vildsvin) and "råbock"/"råget" (rådjur)
- **Integrated Workflow**: Wildlife observations automatically detected through existing voice recognition system - no additional UI needed
- **Enhanced OpenAI Prompt**: Updated to provide clear examples and distinguish between shot and observation actions
- **Map Integration**: Mobile hunt voice observations now appear as blue dots on property maps with proper coordinates from hunting stands
- **UI Labels Updated**: Changed to "Fällt vilt" (instead of "Vilt (skott)") and "Viltobservationer" (one word)
- **Smart Filtering**: Art filter works with mobile voice observations through text analysis of Swedish animal names
- **Dot Positioning**: Circular offset pattern prevents overlapping observation dots at same location
- **Heatmap Integration**: Heatmap respects visibility toggles and combines both shot and observation data; individual dots hidden when heatmap active
- **RSVP System**: RSVP counting system compatibility fixed for mixed status formats

## System Architecture

### UI/UX Decisions
- **Color Scheme**: HSL color palette with specific choices for different UI elements (e.g., #2563eb for parking markers, #f97316 for selected passes).
- **Templates**: Professional postcard aesthetic, clean white background with gray borders for markers, consistent use of Shadcn/ui and Radix UI components.
- **Design Approaches**: Mobile-first responsive design, dynamic island spacing for mobile, adaptive text sizing for buttons, and clean minimal design for sub-pages. Emphasis on tactile feedback (vibrations) and clear visual cues.

### Technical Implementations
- **Frontend**: React 18 with TypeScript, Vite, Shadcn/ui, Radix UI, Tailwind CSS, Leaflet.js (transitioning to Mapbox GL JS), TanStack Query for state, Wouter for routing, React Hook Form with Zod for forms.
- **Backend**: Express.js with TypeScript, Drizzle ORM for PostgreSQL, Replit Auth for authentication, Multer for file storage, multi-provider email system, QRCode library.
- **Core Features**:
    - **Authentication**: Secure session-based authentication with user profile and admin roles.
    - **Property Management**: Interactive boundary drawing, GPX import, stand management, role-based access, analytics.
    - **Guest Hunter System**: QR code invitations, email delivery, time-based access control.
    - **Hunt Tracking**: GPS-based recording, AI-assisted species classification, photo uploads, weather data integration.
    - **Hunt Invitation System**: Comprehensive creation, stand/area assignment with Såt area name display, draft saving, email delivery, RSVP tracking, automatic phase transitions, notification badge system for RSVP responses. Features robust pass assignment, duplicate name validation, and hunt day configuration. Admin-controlled content background image system for invitations.
    - **Communication**: Real-time chat, push notifications, friend system, comments/likes.
    - **Mobile App**: Cross-platform native app development (iOS/Android) with universal links. Focus on privacy-friendly and battery-efficient shot detection using accelerometer/gyroscope and sound level monitoring, with manual confirmation fallback. Swedish voice recognition for wildlife observations.
    - **Advanced Dog Tracking**: Universal dog visibility, proximity safety alerts, AI-powered game contact detection, real-time trail visualization, support for various GPS brands.
- **Hunt Leader Admin Interface**: Complete administrative control with participant management, pass assignment system, hunt status control, voice observation monitoring, and real-time participant tracking.

### System Design Choices
- **Database Schema**: Comprehensive tables for users, hunts, properties, social features, GPS tracking, and system settings.
- **Data Flow**: Structured flows for hunt creation, guest invitation, and property management with robust state persistence.
- **Data Integrity**: Complete duplicate name validation for hunting stands and service markers, with automatic numbering for GPX imports and user-friendly error messages for manual creation.
- **State Management**: Sophisticated temporary state system with automatic cleanup, cross-session persistence, and seamless database integration for hunt pass assignments.
- **Deployment**: Replit deployment with autoscale, Vite for frontend, ESBuild for backend, PostgreSQL with Drizzle migrations, local filesystem for image uploads.
- **Cross-Platform Compatibility**: All features must work identically on both iOS and Android. QR code universal links are critical for seamless transition from web to native app.
- **Privacy and Battery Optimization**: Critical consideration for native app features like shot detection and GPS tracking.

## External Dependencies

- **PostgreSQL Database**: Primary data storage.
- **Email Providers**: Resend, SendGrid, Mailgun.
- **Map Services**: Google Maps API, OpenStreetMap/Mapbox GL JS.
- **OpenAI API**: For AI-assisted species classification.
- **OpenWeather API**: For weather data.
- **GPS Dog Trackers**: Support for various manufacturers (e.g., Tractive, MiniFinder Rex, Tracker Artemis, Garmin Alpha, EasyHunt eTrack Pro).
- **GPX Import**: For importing hunting boundaries.