# Huntbase - Hunting Management System

## Overview
Huntbase is a full-stack hunting management application for hunting property management, guest hunter invitations via QR codes, hunt tracking, social features, and real-time communication. It is built to provide a comprehensive, cross-platform solution (iOS and Android) for hunters. The system aims to transition from a web prototype to a native mobile application, ensuring seamless user experience and critical features like universal QR code deep-linking for hunt access. It addresses the need for robust, privacy-conscious tools in hunting management, including advanced shot detection and real-time communication, aiming for widespread adoption among hunting communities. The ambition is to deliver a production-ready, highly reliable, and user-centric platform that integrates advanced features like AI-assisted species classification, sophisticated dog tracking, and efficient communication, setting a new standard for digital hunting tools.

## Recent Changes (January 2025)
- **Pass Assignment System Completed**: Full workflow for Såt area selection, map marker creation, and pass assignment with reliable state persistence and database integration
- **Data Integrity Enhanced**: Comprehensive duplicate name validation for all hunting stands and service markers with automatic conflict resolution for GPX imports
- **State Management Improved**: Robust temporary state system that preserves user work across page reloads until formal database saving
- **UI Enhancement Added**: Collapsible Såt sections with chevron controls for managing long pass lists, improving usability when dealing with multiple sessions and many pass assignments
- **"Ej jaktdag" Fix Completed (August 2025)**: Resolved critical state persistence issue where "non-hunting day" button states weren't saving. Fixed complete data flow from frontend button clicks through backend API routes to database storage and state restoration on page reload.
- **Multi-Day Hunt Activation System (August 2025)**: Implemented comprehensive date validation for hunt leader admin interface. "Aktivera jakt" button now appears prominently above other controls, disappears after first activation, and reappears on subsequent hunt days for multi-day hunts. Added localStorage tracking of activated days and proper hunt date validation against invitation data.
- **Hunt Day Configuration System (August 2025)**: Replaced "Plats och samlingsplats" section in ALL "Fullständig jaktinbjudan" forms with date-based hunt day list. Features include: individual "Jaktdag" toggles for each date in range, time fields before dates, meeting point and OpenStreetMap navigation on same line, "Samma adress som ovan" toggle for subsequent days that only copies meeting point and navigation fields (not time fields). Hunt day data integrates with mobile app "Hitta" button navigation functionality.
- **Phase 3 Full Mode Enforcement (August 2025)**: HuntInvitationForm automatically forces full invitation mode (no save-the-date toggle) when invitation status is 'active' or 'aktiv' (Phase 3/Execute phase). This ensures only complete invitations are available during the execution phase of hunts.
- **Phase 2 & 3 Hunt Day Configuration Fix (August 2025)**: Resolved critical issue where huntDayConfigs weren't loading when editing sent/active invitations. Fixed API routes to explicitly include huntDayConfigs field and enforced full invitation mode for Phase 2 (sent/skickad) with proper status preservation during saves.
- **External URL Access & Admin Authentication Fixed (August 2025)**: Resolved session cookie configuration for external .replit.dev domain access and corrected admin email check from "jorgen.lannerstedt@gmail.com" to "jorgen.lannerstedt@huntbase.se" to match demo user credentials. Admin interface now properly recognizes authorized users and displays admin-specific features.
- **Hunt Day Configuration Data Persistence Fixed (August 2025)**: Resolved critical issue where hunt day configurations (Socialt/Jaktdag button states, times, meeting points) weren't persisting after form saves. Fixed missing `hunt_day_configs` field in storage layer SQL query and added field to formatted invitation object. Hunt day settings now properly save to database and restore on form reload, ensuring complete workflow continuity for multi-day hunt management.
- **Hunt Day State Override Bug Fixed (August 2025)**: Identified and resolved React state management issue where correctly loaded hunt day configurations from database were being overridden by useEffect that generated blank default values. Modified useEffect to only generate new hunt day configurations when none exist, preserving saved button states during form edits. Hunt day persistence now works completely end-to-end.
- **Mobile Interface Route Fix (August 2025)**: Corrected mobile hunt interface routing to display actual NavigateToStand component with TheBox overlay instead of generic MobileHuntApp. Fixed authentication middleware to properly handle demo user access. Mobile interface now shows correct Figma graphics, camo backgrounds, and custom UI components at `/mobile-hunt/:huntId` route. All mobile endpoints (eligibility, assignments, active-hunters, hunting-stands, allowed-wildlife) working properly with hunt data loading successfully.
- **Briefing Phase Auto-Zoom Prevention Fixed (August 2025)**: Resolved critical auto-zoom issue during briefing mode where map automatically zoomed to user's assigned pass, breaking surprise element. Implemented comprehensive zoom prevention system that respects both 'briefing' and 'waiting' hunt modes. Fixed delayed timeout zoom triggers and ensured user's assigned pass remains hidden during briefing while other passes stay visible for situational awareness. Map now properly stays at hunting area overview until hunt begins.
- **Hunt Assignment Override Bug Fixed (August 2025)**: Resolved critical issue where dev button was hardcoding "S2" pass assignment, overriding Magnus Svensson's real assignment "Gryt" from the database. Fixed dev button to use actual hunt assignments from API instead of hardcoded values. Mobile interface now correctly displays "Gryt" as Magnus's assigned pass, matching Passfördelning interface. System now respects authentic assignment data from hunt_invitation_states table.
- **Desktop Wildlife Creation Form Fixed (August 2025)**: Resolved critical form submission bug where "Lägg till Jaktminne" button clicks registered but React Hook Form's handleSubmit never triggered onSubmit handler. Root cause was latitude/longitude coordinate objects {lat, lng} being passed to validation schema expecting numbers. Fixed with automatic coordinate object-to-number conversion in form submission flow. Wildlife creation now works completely end-to-end with proper coordinate handling and database persistence.
- **Authentication Display Issue Fixed (August 2025)**: Resolved "Okänd användare" (Unknown user) display problem where user showed as anonymous instead of "Huntbase Admin". Root cause was email domain mismatch between demo user (huntbase.se) and database user (gmail.com). Fixed authentication route to fetch actual user data from database first, with proper fallback. Added missing profile update API routes. User now displays correctly as "JL" (Jörgen Lännerstedt) with full profile data loading properly.
- **Settings Page Profile Data Fixed (August 2025)**: Resolved empty settings page by adding missing API routes for profile updates (/api/auth/profile/update) and username availability checks (/api/user/check-username/:username). Settings page now properly loads and updates user profile information including username, country, and profile image.
- **GPX Import Duplicate Prevention System Implemented (August 2025)**: Discovered critical data integrity issue with 39 duplicate pass names across 34 different pass types in Bergvik property (250 total stands, only 211 unique names). Implemented comprehensive duplicate detection system that blocks ALL GPX imports containing duplicate pass names. System checks both internal GPX file duplicates and conflicts with existing database entries. Users receive detailed error messages with specific duplicate names and clear remediation instructions. Removed automatic "Pass 2, Pass 3" suffix system that was masking the duplicate problem. GPX imports now require completely unique pass names for data integrity.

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
    - **Hunt Invitation System**: Comprehensive creation, stand/area assignment with Såt area name display, draft saving, email delivery, RSVP tracking. Enhanced with alphabetical Såt sorting, automatic map zoom, intelligent auto-selection of areas, and session-specific clear functionality with X buttons that remove both area selection and all hunters/passes for that specific session. Includes robust phantom marker cleanup system, proper pass marker persistence, and comprehensive duplicate name validation. Features complete workflow from Såt selection → marker creation → persistent state management → database saving with full data integrity and reliable cross-session persistence. UI includes collapsible Såt sections for better organization of long pass lists. **Hunt Day Configuration**: All "Fullständig jaktinbjudan" forms now use date-based hunt day system with individual toggles, time configuration, meeting points, and navigation integration that connects to mobile app functionality.
    - **Communication**: Real-time chat, push notifications, friend system, comments/likes.
    - **Mobile App**: Cross-platform native app development (iOS/Android) with universal links. Focus on privacy-friendly and battery-efficient shot detection using accelerometer/gyroscope and sound level monitoring, with manual confirmation fallback. Swedish voice recognition for wildlife observations is planned.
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