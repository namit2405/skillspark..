# SkillSpark E-Learning Platform

## Overview

SkillSpark is a comprehensive e-learning platform designed to provide an intuitive educational experience. The platform features a modern, responsive web interface with multiple learning modules including courses, lessons, assignments, and a blog section. The application emphasizes accessibility with built-in text-to-speech functionality and user-friendly navigation through a collapsible sidebar menu system.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Multi-Page Application (MPA) Structure**
- Traditional HTML-based navigation with separate pages for each major feature
- Shared header and sidebar components across all pages for consistent user experience
- Client-side JavaScript for interactive features and UI enhancements

**Component-Based Layout**
- Fixed header with branding, notifications, and user menu
- Collapsible sidebar navigation for main app sections
- Responsive design supporting both desktop and mobile viewports
- Consistent styling through centralized CSS architecture

**Key Pages and Features**
- Home dashboard (index.html)
- Course catalog and management (courses.html)
- Individual lesson viewing (lessons.html)
- Assignment tracking (assignments.html)
- Personal learning progress (my-learning.html)
- Educational blog (blog.html)
- User authentication (login.html, register.html)
- Application settings (settings.html)
- UI component showcase (elements.html)

### JavaScript Architecture

**Modular Event-Driven Design**
- Single main script file (script.js) handling all interactive functionality
- Event listeners for sidebar navigation, header interactions, and responsive behavior
- Text-to-speech integration using Web Speech API
- Active page detection and menu state management

**Key Interactive Features**
- Responsive sidebar with overlay for mobile devices
- Text-to-speech accessibility feature
- Notification system with badge indicators
- User menu dropdown with authentication options
- Mobile-first responsive navigation

### Styling and Design System

**CSS Architecture**
- Single stylesheet (styles.css) with component-based organization
- CSS custom properties for consistent theming
- Responsive breakpoints for mobile, tablet, and desktop
- Gradient-based color scheme with purple/blue primary colors

**Design Principles**
- Mobile-first responsive design
- Accessibility-focused with proper contrast and interactive elements
- Modern card-based layouts with subtle shadows and rounded corners
- Consistent spacing and typography hierarchy

## External Dependencies

### Frontend Libraries
- **Font Awesome 6.0.0** - Icon library for UI elements and navigation
- **CDN Delivery** - All external dependencies loaded via CDN for optimal performance

### Browser APIs
- **Web Speech API** - Native browser text-to-speech functionality
- **Local Storage** - Client-side data persistence for user preferences
- **Responsive Media Queries** - CSS-based responsive design implementation

### Development Dependencies
- **Standard Web Technologies** - HTML5, CSS3, and vanilla JavaScript
- **No Build Process** - Direct file serving without compilation or bundling
- **Static Asset Hosting** - Designed for simple web server deployment