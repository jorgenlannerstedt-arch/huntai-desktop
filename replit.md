# HuntAi - Hunting Management System

## Overview
HuntAi is a comprehensive, cross-platform (iOS and Android) hunting management application designed to become the leading digital tool for hunters. It transitions from a web prototype to a production-ready native mobile platform, offering unparalleled features for property management and hunt organization. Key capabilities include universal QR code deep-linking for hunt access, advanced shot detection, AI-assisted species classification, sophisticated dog tracking, and real-time communication.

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
- **Color Scheme**: HSL color palette with specific choices for UI elements (e.g., #2563eb for parking markers, #f97316 for selected passes).
- **Templates**: Professional postcard aesthetic, clean white background with gray borders for markers, consistent use of Shadcn/ui and Radix UI components.
- **Design Approaches**: Mobile-first responsive design, dynamic island spacing for mobile, adaptive text sizing for buttons, and clean minimal design for sub-pages. Emphasis on tactile feedback and clear visual cues.
- **Wind Visualization**: Adaptive wind particle colors based on map background for optimal visibility (blue on light, yellow on others), with professional aesthetics and smooth animations.
- **Branding**: Complete rebranding to "HuntAi" across all application elements, including emails, mobile components, documentation, and logos.

### Technical Implementations
- **Frontend**: React 18 with TypeScript, Vite, Shadcn/ui, Radix UI, Tailwind CSS, Leaflet.js (transitioning to Mapbox GL JS), TanStack Query, Wouter, React Hook Form with Zod.
- **Backend**: Express.js with TypeScript, Drizzle ORM for PostgreSQL, Replit Auth, Multer, multi-provider email system, QRCode library.
- **Core Features**:
    - **Authentication**: Secure session-based authentication with user profiles and admin roles. Mobile authentication system fixed to prevent unauthorized access.
    - **Property Management**: Interactive boundary drawing, GPX import, stand management, role-based access, analytics. Property boundary visualization fixed for mobile maps.
    - **Guest Hunter System**: QR code invitations, email delivery, time-based access control. Location-free hunt access enabled for invited hunters.
    - **Hunt Tracking**: GPS-based recording, AI-assisted species classification, photo uploads, weather data integration. Enhanced wildlife observation system distinguishes between shots and observations, supporting complex sentences and alternative animal names. Mobile hunt voice observations appear as blue dots on maps. Trophy card filtering by species implemented.
    - **Hunt Invitation System**: Comprehensive creation, stand/area assignment, draft saving, email delivery, RSVP tracking, automatic phase transitions, notification badges. Includes robust pass assignment (fixed for all hunts and participants), duplicate name validation, and hunt day configuration. Admin-controlled content background image system. Mobile admin pass assignment system fully functional.
    - **Communication**: Real-time chat, push notifications, friend system, comments/likes.
    - **Mobile Strategy**: Three-tier approach: 1) Desktop web version for hunt planning and admin, 2) Mobile web version for demos and basic functionality (desktop-optimized), 3) Native iOS/Android app via Natively conversion for production hunting with advanced features like shot detection, QR codes, and GPS tracking. iPhone Safari compatibility only required for demo purposes, not production hunting features.
    - **Advanced Dog Tracking**: Universal dog visibility, proximity safety alerts, AI-powered game contact detection, real-time trail visualization, support for various GPS brands.
- **Hunt Leader Admin Interface**: Complete administrative control with participant management, pass assignment system, hunt status control, voice observation monitoring, and real-time participant tracking.

### System Design Choices
- **Database Schema**: Comprehensive tables for users, hunts, properties, social features, GPS tracking, and system settings.
- **Data Flow**: Structured flows for hunt creation, guest invitation, and property management with robust state persistence.
- **Data Integrity**: Complete duplicate name validation for hunting stands and service markers, with automatic numbering for GPX imports and user-friendly error messages.
- **State Management**: Sophisticated temporary state system with automatic cleanup, cross-session persistence, and seamless database integration for hunt pass assignments.
- **Deployment**: Replit deployment with autoscale, Vite for frontend, ESBuild for backend, PostgreSQL with Drizzle migrations, local filesystem for image uploads.
- **Cross-Platform Strategy**: Desktop web for planning, mobile web for demos (desktop-compatible), native iOS/Android via Natively for production hunting. QR code universal links and advanced mobile features to be implemented during native conversion.
- **Privacy and Battery Optimization**: Critical consideration for native app features like shot detection and GPS tracking.

## External Dependencies

- **PostgreSQL Database**: Primary data storage.
- **Email Providers**: Resend, SendGrid, Mailgun.
- **Map Services**: Google Maps API, OpenStreetMap/Mapbox GL JS.
- **OpenAI API**: For AI-assisted species classification.
- **OpenWeather API**: For weather data.
- **GPS Dog Trackers**: Support for various manufacturers (e.g., Tractive, MiniFinder Rex, Tracker Artemis, Garmin Alpha, EasyHunt eTrack Pro).
- **GPX Import**: For importing hunting boundaries.