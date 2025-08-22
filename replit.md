# Huntcenter - Hunting Management System

## Overview
Huntcenter is a comprehensive, cross-platform (iOS and Android) hunting management application. It facilitates hunting property management, guest hunter invitations via QR codes, hunt tracking, social interactions, and real-time communication. The project aims to deliver a production-ready, highly reliable, and user-centric native mobile platform, transitioning from a web prototype. Key capabilities include universal QR code deep-linking for hunt access, advanced shot detection, AI-assisted species classification, sophisticated dog tracking, and efficient communication, setting a new standard for digital hunting tools.

## Recent Changes (August 22, 2025)
- **AUTOMATIC HUNT PHASE TRANSITIONS - COMPLETED**: Successfully implemented automatic phase transition system
  - Hunt invitations now automatically move from Phase 2 (Planera) to Phase 3 (Genomför) the day before hunt starts
  - Created server endpoint `/api/hunt-invitations/auto-update-status` to check hunt dates and update status automatically
  - Frontend automatically calls the update check when hunt invitations page loads
  - System successfully transitioned existing hunt invitation (ID 28) from "skickad" to "aktiv" status based on hunt date
- **UI CLEANUP - Native App Preparation**: Removed "Anslut till jakt" button from navigation and hunt-start interface since this functionality will be handled in the native mobile app
- **VISUAL IMPROVEMENTS**: Updated role label styling with reduced contrast - changed from dark blue backgrounds to lighter blue (bg-blue-300) with darker blue text (text-blue-900) for better visual harmony with card design

## Previous Changes (August 21, 2025)
- **ADMIN CONTENT BACKGROUND SYSTEM - COMPLETED**: Successfully implemented admin-controlled content background image system
- **Content Background Upload Component**: Created ContentBackgroundUpload component in admin interface
- **Server Endpoints Added**: Added full CRUD endpoints for content background image management (/api/admin/content-background)
- **Hunt Invitation Integration**: Updated both Save the Date and Full Invitation views to use admin-uploaded content background instead of per-invitation images
- **Schema Cleanup**: Deprecated contentBackgroundImageUrl field from hunt_invitations table in favor of centralized admin control
- **Bird References Cleanup**: Removed final decorative birds reference that was causing LSP errors
- **Background Image System Architecture**:
  - **Container Background**: Full-page background image behind entire invitation (recommended: 1920x1080px) - still per-invitation
  - **Content Background**: Centralized admin-controlled background for content area (recommended: 800x1200px portrait)
- **CRITICAL USER REQUIREMENT**: Save the Date page layout must remain untouched when making changes to Full Invitation view

## Previous Working Changes (August 19, 2025)
- **Full Invitation Email Template Fixed & "Jaktmark" Text Removed**: Successfully resolved browser caching issue and implemented clean envelope design
  - Full Invitation template now uses identical envelope design as Save the Date (without Save the Date button)
  - Orange "INBJUDAN TILL JAKT" button correctly displays in Full Invitation emails
  - **COMPLETED**: Removed all "Jaktmark" text from email envelope templates for cleaner design
  - Fixed frontend-backend parameter mismatch (frontend sending 'full' vs server expecting 'full-invitation')
  - Added cache-busting headers to email preview endpoint to prevent future caching issues
  - Server-side template generation confirmed working correctly with envelope design
  - Both Save the Date and Full Invitation emails now share consistent envelope aesthetics without property name text
- **Safety Rules Removed from Full Invitation Text Email**: Successfully removed detailed safety rules section from text email template
  - Eliminated "VIKTIGA SÄKERHETSREGLER" and "SÄKERHETSREGLER FÖR JAKT" sections from Full Invitation text emails
  - HTML email template retains safety rules for those who prefer detailed formatting
  - Text email now focuses on essential hunt information without lengthy safety content
  - Replaced generic closing phrase with proper signature including hunt leader name and email
- **Complete Application Rebranding**: Successfully completed full rebranding from "Huntbase" to "Huntcenter" across entire application
  - Updated all client components, mobile interfaces, and server files
  - Changed all URL references from huntbase.se to huntcenter.se
  - Updated email addresses and domain references throughout
  - Modified CSS classes and logo references
  - Updated email templates and admin interfaces
  - **Logo Implementation**: Updated logos with new Huntcenter branding across application
    - Implemented new hbResurs 3.svg horizontal logo
    - Updated Huntbase_liggande.svg with proper Huntcenter branding
    - Updated Huntbase_logo_vert.svg vertical logo for mobile components
    - Changed default logo fallback text from "HB" to "HC" for Huntcenter
  - **Admin Access & Logo Upload Fix**: Resolved admin authentication and logo upload functionality
    - Fixed admin email reference from huntcenter.se to gmail.com for proper admin access
    - Corrected apiRequest function to properly handle Response objects
    - Logo upload functionality in admin interface now working correctly
  - Maintained all existing functionality while updating brand identity
- **Personal Message Envelope Override**: Successfully implemented personal message functionality for couple invitations
  - Personal message field now overrides recipient name on email envelopes and greetings
  - Save the Date template: Shows personal message (e.g., "Jörgen & Marie") on letter envelope instead of individual name
  - Full invitation template: Shows personal message in greeting (e.g., "Hej Jörgen & Marie!") instead of individual name
  - Removed personal message as separate content section - now exclusively used for name override
  - Enhanced email preview system to automatically display personal message when testing with specific recipients
  - Modified both paperless-post-email-template.ts and hunt-invitation-email-templates.ts for consistent behavior
- **Hunt Invitation UI Enhancement**: Implemented selective transparency for better visual hierarchy
  - Enhanced transparency (bg-white/70) to phase columns ("Bjud in", "Planera", "Genomför") for improved visual separation
  - Maintained solid white backgrounds for individual invitation cards for optimal readability
  - Created improved visual separation between phase containers and content cards with elegant layered effect
- **Dual Hunt Invitation System - COMPLETED**: Successfully implemented and debugged separate invitation pages
  - **Save the Date** (`/hosted-hunt-invitation/:huntId`): Simple invitation with essential information and action buttons
  - **Full Invitation** (`/hosted-hunt-invitation/:huntId?view=full`): Comprehensive invitation with detailed hunt sections
  - **Critical Bug Fixes**: Resolved JSX syntax errors, orphaned content, and component structure issues
  - **Component Separation**: Properly separated simple Save the Date view from detailed full invitation view
  - **Database Integration**: Both views display authentic hunt data from database without placeholders
  - **Function Implementation**: Added missing openPropertyMap function for property linking
  - Both invitation types now working correctly and displaying real hunt data
  - Updated email system to include links to both invitation types
  - Enhanced email templates to include links to both save-the-date and full invitation versions
  - Text email format now includes both URLs for better accessibility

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
    - **Hunt Invitation System**: Comprehensive creation, stand/area assignment with Såt area name display, draft saving, email delivery, RSVP tracking. Features robust pass assignment, duplicate name validation for hunting stands, and a comprehensive hunt day configuration system. Save the Date web pages display host contact information from the Jaktvärd section, using huntHosts array with firstName, lastName, and email fields for accurate contact display.
    - **Communication**: Real-time chat, push notifications, friend system, comments/likes.
    - **Mobile App**: Cross-platform native app development (iOS/Android) with universal links. Focus on privacy-friendly and battery-efficient shot detection using accelerometer/gyroscope and sound level monitoring, with manual confirmation fallback. Swedish voice recognition for wildlife observations (will replace web-based with native iOS/Android APIs for better performance and reliability).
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