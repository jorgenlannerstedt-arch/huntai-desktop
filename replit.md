# Huntbase - Hunting Management System

## Overview
Huntbase is a full-stack hunting management application for hunting property management, guest hunter invitations via QR codes, hunt tracking, social features, and real-time communication. It is built to provide a comprehensive, cross-platform solution (iOS and Android) for hunters. The system aims to transition from a web prototype to a native mobile application, ensuring seamless user experience and critical features like universal QR code deep-linking for hunt access. It addresses the need for robust, privacy-conscious tools in hunting management, including advanced shot detection and real-time communication, aiming for widespread adoption among hunting communities. The ambition is to deliver a production-ready, highly reliable, and user-centric platform that integrates advanced features like AI-assisted species classification, sophisticated dog tracking, and efficient communication, setting a new standard for digital hunting tools.

## Recent Changes (January 2025)
- **RESOLVED**: Pass assignment navigation - orange marker now correctly displays "39b" from Magnus Svensson's participant assignment instead of "Gryt" 
- **RESOLVED**: Navigation compass coordinates - arrow now points to correct "39b" coordinates (59.275677, 18.401175) using participant API data
- **RESOLVED**: Marker visibility issue - user's assigned pass marker now displays immediately without needing eye button toggle
- **RESOLVED**: Mode selection buttons ("Stör ej" and "Visa aktivitet") visibility issue - fixed critical currentDayStatus bug preventing button display
- **RESOLVED**: Hunt workflow progression - proper sequence now works: Waiting → Briefing → Navigation (waiting-for-leader) → Hunt Started
- **RESOLVED**: Red marker positioning issue in hunt creation form - markers now correctly appear within selected property boundaries
- **RESOLVED**: Green marker shaking issue in "Nytt vilt" form - fixed infinite loop causing jittery dragging behavior
- **RESOLVED**: Proximity detection system - simplified to pure distance-based trigger: "Jag är på plats" button appears automatically when distance < 11m (January 14, 2025)
- **NEW FEATURE**: Social event navigation in waiting mode - shows "Hitta till: [Location]" button under welcome message for first chronological event
- **Database Integrity**: Completed systematic cleanup of all duplicate hunting stands using alphabetical suffixes (250 stands, 0 duplicates)
- **Authentication Cleanup**: Removed hardcoded user data - system now uses authentic database information only
- **User Name Correction**: Fixed spelling to "Jörgen Lannerstedt" (without umlaut) in database and all server code
- **Production Readiness**: Created comprehensive deployment checklist covering hardcoded elements, authentication, and security
- **SPECIES UPDATE**: Updated bird species list to 16 curated species: Dalripa, Fasan, Fjällripa, Grågås, Gräsand, Kanadagås, Knipa, Kricka, Kråka, Morkulla, Nötskrika, Orre, Rapphöna, Ringduva, Sädgås, Tjäder (January 2025)
- **VOICE RECOGNITION**: Advanced Swedish voice recognition system with enhanced UI and popup workflow - bigger microphone button (80x80px), slower pulse animation, improved layout spacing, popup confirmation with edit/confirm options. Web Speech API has browser limitations but will be replaced with native iOS/Android speech recognition APIs in mobile app for better performance and reliability (January 15, 2025)
- **VOICE INTERFACE STATUS**: Voice recognition fully functional with manual two-click control. First click starts recording (orange→red button), second click stops and shows transcript popup. Continuous recording mode allows natural speech patterns without premature cutoffs. 30-second safety timeout prevents endless recording. Real-time transcript updates during recording session (January 15, 2025)
- **SÅTTDATA INTEGRATION**: Connected Hunt Leader Admin observations section to real hunt invitation data - såt numbering now reflects actual hunt structure, participant assignments use authentic data from hunt invitations, session headers show correct hunt dates, integrated with `/api/mobile-hunt/18/participants` endpoint (January 14, 2025)
- **HARDCODED VALUES REMOVED**: Completely eliminated all hardcoded names and user IDs from NavigateToStand.tsx - replaced "Magnus Svensson" and "43466662" with dynamic user authentication data. System now uses real hunt leader information from invitation data (Jörgen Lannerstedt) and authenticated user data throughout. Voice observations, localStorage keys, participant assignments, and all user references now pull from authentic API data (January 15, 2025)
- **HUNT LEADER DATA FIXED**: Corrected hunt leader display in ContactHuntLeader.tsx to show "Jörgen Lannerstedt" from real invitation data instead of hardcoded "Lars Andersson". Replaced mock dog handler data that was incorrectly showing as hunt leader. System now pulls huntLeaderName from `/api/mobile-hunt/18` endpoint (January 15, 2025)

## User Preferences
Preferred communication style: Simple, everyday language.
Background preferences: No SVG illustrations or fallbacks - use custom uploaded images only for backgrounds.
Text handling workflow: When user describes text that needs to be changed to another font, remove the original text from the SVG file and implement it as a React component overlay with proper styling. This approach provides better control over typography and prevents visual conflicts between SVG text and React components.
Design workflow: Import individual assets from Figma and build layouts in Replit for better positioning control - background images separate from interactive elements. This approach provides better responsive design and maintainability than trying to position elements over complete Figma screens.

- **CRITICAL**: Never change design elements without explicit user permission
- User wants to maintain control over all UI/UX design decisions
- Always ask before modifying layouts, positioning, or visual elements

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
    - **Hunt Invitation System**: Comprehensive creation, stand/area assignment with Såt area name display, draft saving, email delivery, RSVP tracking. Features robust pass assignment, duplicate name validation for hunting stands, and a comprehensive hunt day configuration system.
    - **Communication**: Real-time chat, push notifications, friend system, comments/likes.
    - **Mobile App**: Cross-platform native app development (iOS/Android) with universal links. Focus on privacy-friendly and battery-efficient shot detection using accelerometer/gyroscope and sound level monitoring, with manual confirmation fallback. Swedish voice recognition for wildlife observations implemented in web prototype using Web Speech API. **NATIVE APP NOTE**: Replace web-based voice recognition with native iOS/Android speech recognition APIs when deploying to app stores for better performance and offline capability.
    - **Advanced Dog Tracking**: Universal dog visibility, proximity safety alerts, AI-powered game contact detection, real-time trail visualization, support for various GPS brands.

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
- **Map Services**: Google Maps API (referenced), OpenStreetMap/Mapbox GL JS.
- **OpenAI API**: For AI-assisted species classification.
- **OpenWeather API**: For weather data.
- **GPS Dog Trackers**: Support for various manufacturers (e.g., Tractive, MiniFinder Rex, Tracker Artemis, Garmin Alpha, EasyHunt eTrack Pro).
- **GPX Import**: For importing hunting boundaries.

## Mobile App Deployment Strategy

### Natively.dev Integration Workflow (For Final Release)
- **Automated CI/CD Pipeline**: Set up GitHub integration to automatically deploy code updates
  - Connect Replit → GitHub → Natively.dev for seamless deployment
  - No manual export/import required after initial setup
  - Code changes in Replit automatically trigger mobile app builds
- **Development Flow**: Continue using Replit for development, backend stays hosted on Replit
- **Update Process**: Push changes from Replit → GitHub Actions builds React Native app → Natively.dev publishes to app stores
- **Technical Compatibility**: Current React/TypeScript codebase compatible with React Native conversion
- **Database Integration**: Backend API endpoints remain functional, mobile app connects to Replit-hosted services

## Production Deployment Checklist

### Critical Pre-Production Tasks (MUST COMPLETE BEFORE LIVE)

#### 1. Hardcoded Elements Cleanup
- **Authentication System**: Remove hardcoded demo user (ID: 43466662) from `/api/auth/user` endpoint
- **Development Bypasses**: Remove all `req.hostname === 'localhost'` and `process.env.NODE_ENV === 'development'` bypasses
- **Mobile Authentication**: Update mobile login endpoint to use real authentication instead of accepting any email/password
- **Demo Data**: Remove hardcoded hunt data, user profiles, and property information
- **URLs & Domains**: Update all localhost references to production domains (www.huntbase.se)
- **Email Templates**: Replace placeholder content with final production text
- **Database Seeds**: Remove development data and ensure clean production database

#### 2. Security & Authentication
- **Production OIDC**: Configure proper Replit Auth for production environment
- **Session Management**: Verify secure session configuration for production
- **API Keys**: Ensure all external service keys are production-ready
- **Environment Variables**: Audit all secrets and remove development keys
- **CORS Settings**: Configure proper CORS for www.huntbase.se domain
- **HTTPS**: Ensure all endpoints use HTTPS in production

#### 3. Mobile App Preparation
- **Universal Links**: Configure deep linking for huntbase.se domain
- **App Store Compliance**: Review privacy policies and data handling
- **Push Notifications**: Set up production notification services
- **Offline Functionality**: Verify offline-first features work without development data
- **Native Integration**: Test QR code scanning and GPS features on real devices
- **Voice Recognition**: Replace Web Speech API with native iOS Speech Framework and Android SpeechRecognizer for better performance and offline capability

#### 4. Database & Performance
- **Production Database**: Migrate to production PostgreSQL instance
- **Data Migration**: Transfer essential reference data (no personal/development data)
- **Performance Testing**: Load test with realistic user scenarios
- **Backup Strategy**: Implement automated database backups
- **Monitoring**: Set up application and database monitoring

#### 5. External Services Configuration
- **Email Services**: Configure production email settings (SendGrid/Resend)
- **Maps Integration**: Set up production Mapbox/Google Maps API keys
- **Weather API**: Configure OpenWeather for production usage
- **AI Services**: Set up production OpenAI API access

#### 6. Final Testing
- **Cross-Platform Testing**: Test on multiple iOS/Android devices
- **Real Hunt Scenarios**: Test complete hunt workflows end-to-end
- **QR Code Integration**: Verify guest hunter invitations work properly
- **GPS Tracking**: Test real-time location features
- **Communication**: Test chat, notifications, and email delivery

### Post-Deployment Monitoring
- **User Registration**: Monitor new account creation flow
- **Hunt Creation**: Track successful hunt setup and completion
- **Performance Metrics**: Monitor response times and error rates
- **User Feedback**: Collect and respond to initial user feedback