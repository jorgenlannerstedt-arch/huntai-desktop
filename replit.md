# Huntbase - Hunting Management System

## Overview
Huntbase is a full-stack hunting management application for hunting property management, guest hunter invitations via QR codes, hunt tracking, social features, and real-time communication. It is built with React (frontend) and Express.js (backend), using PostgreSQL for data persistence. The system aims to provide a comprehensive, cross-platform solution (iOS and Android) for hunters.

**Business Vision & Market Potential:** The system is designed to transition from a web prototype to a native mobile application, ensuring seamless user experience and critical features like universal QR code deep-linking for hunt access. It addresses the need for robust, privacy-conscious tools in hunting management, including advanced shot detection and real-time communication, aiming for widespread adoption among hunting communities.

**Project Ambitions:** To deliver a production-ready, highly reliable, and user-centric hunting management platform that integrates advanced features like AI-assisted species classification, sophisticated dog tracking, and efficient communication, setting a new standard for digital hunting tools.

## User Preferences

Preferred communication style: Simple, everyday language.
Background preferences: No SVG illustrations or fallbacks - use custom uploaded images only for backgrounds.
Text handling workflow: When user describes text that needs to be changed to another font, remove the original text from the SVG file and implement it as a React component overlay with proper styling. This approach provides better control over typography and prevents visual conflicts between SVG text and React components.
Design workflow: Import individual assets from Figma and build layouts in Replit for better positioning control - background images separate from interactive elements. This approach provides better responsive design and maintainability than trying to position elements over complete Figma screens.

- **CRITICAL**: Never change design elements without explicit user permission
- User wants to maintain control over all UI/UX design decisions
- Always ask before modifying layouts, positioning, or visual elements

## Recent Changes

### August 2, 2025 - Session Assignment Bug Fixed & HD2 Issue Completely Resolved
- **Critical Session Assignment Bug Fixed**: Resolved passes being placed in wrong sessions when working with Såt 2/3
  - Fixed auto-selection logic that was overriding manual session assignments
  - L-passes (L7, L8) no longer force Ponystallet back to session 0 after manual assignment to session 1
  - Auto-selection now respects existing session assignments instead of forcing session 0
  - Enhanced logging to track session preservation during pass creation
  - User can now successfully assign Ponystallet to Såt 2 and place passes correctly
- **HD2/Phantom Pass Bug Fixed**: Completely eliminated recurring unassigned pass problem
  - Implemented dual-layer filtering: display filter prevents invisible passes from appearing on map
  - Enhanced save filter prevents passes without active Såt areas from being saved to database
  - Added automatic cleanup logic to remove old unassigned pass data from additionalNotes field
  - Database manually cleaned to remove existing phantom pass data (13b)
  - System now properly handles pass visibility based on session area selection state
- **Root Cause Analysis**: Session issue was caused by auto-selection logic running after each pass creation, overriding user's manual session assignments
- **Technical Implementation**: 
  - Auto-selection logic now checks for existing session assignments before applying defaults
  - Display filtering checks `huntingDayAreas[dayIndex][sessionIndex]` before rendering unassigned passes
  - Save filtering only persists passes whose sessions have active area selections
  - Cleanup mechanism removes old UNASSIGNED_PASSES comments from database during save operations
- **User Impact**: Multi-session pass assignment system now works reliably across all sessions without interference

### August 2, 2025 - Pass Assignment Saving & Såt Zoom Enhancement Completed
- **Pass Assignment Save Fixed**: Resolved critical issue where pass assignments weren't persisting correctly
  - Fixed sessionIndex preservation when loading assignments from database
  - Enhanced save logic to properly organize passes by Såt sequence (1, 2, 3, etc.)
  - Improved data structure handling to prevent session ordering issues
  - Added comprehensive debugging for assigned vs unassigned passes
- **Såt Zoom Functionality**: Converted Såt dropdown fields into smart zoom buttons
  - Clicking Såt button with assigned area zooms map to that hunting location
  - Visual indicators: MapPin icon for zoom (area assigned), ChevronDown for dropdown (planning)
  - Preserves dropdown functionality for selecting areas when none assigned yet
  - Works for all sessions: Såt 1, Såt 2, Såt 3, etc.
- **Participant Response Integration**: Enhanced hunt invitation form with response status indicators
  - Added green checkmarks (ja), red X (nej), yellow clock (väntar) in recipients section
  - Keeps invitation cards clean while showing detailed responses in form
  - Only displays for sent/active invitations where responses are relevant

### August 1, 2025 - Hunter Assignment Independence & Navigation Updates Completed
- **Hunter Assignment Logic Enhanced**: Fixed filtering so each Såt has independent hunter lists
  - Same hunter can now be assigned to different sessions (Såt 1, 2, 3, etc.)
  - Hunter availability only filtered within same session, not across all sessions
  - Maintains prevention of duplicate assignments within individual sessions
- **Terminology Standardized**: Updated all map interaction text from "Klicka på kartan för att skapa pass" to "Klicka på kartan för att placera skyttar"
  - Provides clearer user instructions about placing hunters vs creating passes
  - Applied consistently across all session interfaces
- **Navigation Menu Reordered**: Moved "Inbjudningar" to appear after "Jaktmarker" for better logical flow
  - Updated sequence: Jaktminnen → Nytt vilt → Jaktmarker → Inbjudningar → Vänner
  - Applied consistently to both desktop and mobile navigation
- **Remaining Issue Noted**: User reports some mix-ups still occurring in pass assignment functionality - needs future investigation

### August 1, 2025 - Session Layout Structure Completely Restructured & Authentication Resolved
- **Critical Session Layout Restructuring**: Completely reorganized session interface to match user's exact requirements
  - Implemented logical sequence: Dropdown → Display → Passes → Add Button → Repeat for each session
  - Each session is now self-contained with its own planning workflow
  - Fixed session numbering to correctly increment (Såt 1, 2, 3, etc.)
  - Removed duplicate components and streamlined user interface flow
- **Authentication System Restored**: Resolved 401/403 authentication errors preventing app access
- **Complete Hunt Pass System Enhancement & Critical Bug Fixes**
- **Hunt Days Calculation Fixed**: Corrected day counting logic to show accurate number of hunting days (Aug 9-10 = 2 days, not 3)
- **Universal Auto-Selection Implemented**: Enhanced auto-selection to work across all hunt invitations with comprehensive pattern recognition
  - L-passes (L2, L5, L7, etc.) → Auto-selects Ponystallet
  - Custom passes (Gryt, 39, etc.) → Auto-selects appropriate area (e.g., Långdalen)
  - S/T-passes → Activates day for manual selection with intelligent matching
  - Fallback system when hunting areas API is slow
- **Duplicate Pass Name Handling Restored**: Fixed missing GPX import deduplication feature
  - Restored automatic numbering for duplicate pass names during import (Gryt, Gryt 2, Gryt 3)
  - Fixed existing database duplicates with unique naming
  - Updated pass assignments to use correct unique names
- **Database Consistency**: All hunt invitations now reference correct property ID (Bergvik, ID 54)
- **Enhanced Routing**: Added English route paths alongside Swedish for international compatibility
- **Session Layout Optimization**: Fixed positioning of additional sessions (Såt 2, 3, etc.) to appear in logical sequence
  - Såt 1 managed by top button bar
  - Pass assignments display first
  - Additional sessions (Såt 2+) appear after pass assignments, replacing + button position
  - + button moves down below all sessions for adding more
  - Applied consistently across both Phase 2 and Phase 3 interfaces via shared component
- **Zoom to Såt Functionality Restored**: Fixed broken map zoom functionality in Passfördelning
  - Enhanced zoom system with pending zoom state to handle timing issues
  - Added comprehensive debugging for zoom conditions
  - Fixed synchronization between area selection and map rendering
  - Fixed critical `whenCreated` to `whenReady` prop issue preventing map reference from being set
  - Zoom now works correctly for both first session and additional sessions
- **Pass Assignment Clearing Bug Fixed**: Critical backend issue where removed pass assignments persisted after save
  - Backend now clears all existing assignments before applying new ones
  - Ensures complete database consistency when assignments are removed
- **Complete Session Visual Distinction System**: Fixed critical issue where all sessions appeared with same styling
  - Enhanced active session tracking with priority-based logic for pass creation
  - Implemented dynamic color system supporting unlimited sessions (Orange→Blue→Purple→Green→Amber→Red)
  - Fixed hardcoded session styling in pass lists and session badges
  - Map markers now correctly display session-specific colors
  - Pass creation logic prioritizes actively selected session over fallback detection
  - Session labels (Såt 2, Såt 3) now display correctly with proper color coding

## System Architecture

### UI/UX Decisions
- **Color Scheme**: HSL color palette with specific choices for different UI elements (e.g., #2563eb for parking markers, #f97316 for selected passes).
- **Templates**: Professional postcard aesthetic, clean white background with gray borders for markers, consistent use of Shadcn/ui and Radix UI components.
- **Design Approaches**: Mobile-first responsive design, dynamic island spacing for mobile, adaptive text sizing for buttons, and clean minimal design for sub-pages. Emphasis on tactile feedback (vibrations) and clear visual cues (e.g., WiFi-off button, signalframe).

### Technical Implementations
- **Frontend**: React 18 with TypeScript, Vite, Shadcn/ui, Radix UI, Tailwind CSS, Leaflet.js (for maps, transitioning to Mapbox GL JS), TanStack Query for state, Wouter for routing, React Hook Form with Zod for forms.
- **Backend**: Express.js with TypeScript, Drizzle ORM for PostgreSQL, Replit Auth for authentication, Multer for file storage, multi-provider email system (Resend, SendGrid, Mailgun), QRCode library for guest access.
- **Core Features**:
    - **Authentication**: Secure session-based authentication with user profile and admin roles.
    - **Property Management**: Interactive boundary drawing, GPX import, stand management, role-based access, analytics.
    - **Guest Hunter System**: QR code invitations, email delivery, time-based access control.
    - **Hunt Tracking**: GPS-based recording, AI-assisted species classification (OpenAI), photo uploads, weather data integration.
    - **Hunt Invitation System**: Comprehensive creation, stand/area assignment with Såt area name display, draft saving, email delivery, RSVP tracking. Enhanced with alphabetical Såt sorting, automatic map zoom to selected areas, and intelligent auto-selection of areas containing existing pass assignments.
    - **Communication**: Real-time chat, push notifications, friend system, comments/likes.
    - **Mobile App**: Cross-platform native app development (iOS/Android) with universal links. Focus on privacy-friendly and battery-efficient shot detection using accelerometer/gyroscope and sound level monitoring, with manual confirmation fallback. Swedish voice recognition for wildlife observations is planned.
    - **Advanced Dog Tracking**: Universal dog visibility, proximity safety alerts, AI-powered game contact detection, real-time trail visualization, support for various GPS brands.

### System Design Choices
- **Database Schema**: Comprehensive tables for users, hunts, properties, social features, GPS tracking, and system settings.
- **Data Flow**: Structured flows for hunt creation (GPS, photos, species, weather), guest invitation (QR, email, access validation), and property management (boundary, areas, members, analytics).
- **Deployment**: Replit deployment with autoscale, Vite for frontend, ESBuild for backend, PostgreSQL with Drizzle migrations, local filesystem for image uploads.
- **Cross-Platform Compatibility**: All features must work identically on both iOS and Android. QR code universal links are critical for seamless transition from web to native app.
- **Privacy and Battery Optimization**: Critical consideration for native app features like shot detection (no audio recording, only motion/volume data) and GPS tracking (sleep mode, smart scheduling).

## External Dependencies

- **PostgreSQL Database**: Primary data storage.
- **Email Providers**: Resend (recommended), SendGrid, Mailgun.
- **Google Maps API**: For mapping services (note: project migrated to OpenStreetMap/Mapbox GL JS, but API key still referenced).
- **OpenAI API**: For AI-assisted species classification (optional).
- **OpenWeather API**: For weather data (optional).
- **GPS Dog Trackers**: Support for various manufacturers (e.g., Tractive, MiniFinder Rex, Tracker Artemis, Garmin Alpha, EasyHunt eTrack Pro).
- **GPX Import**: For importing hunting boundaries.