# AI Interview Assistant - Design Guidelines

## Design Approach
**Reference-Based Approach**: Drawing inspiration from professional productivity tools like Linear, Notion, and Asana for clean, focused interfaces that prioritize functionality and user workflow.

## Core Design Elements

### A. Color Palette
**Primary Colors:**
- Light Mode: 220 15% 25% (deep blue-gray)
- Dark Mode: 220 15% 85% (light blue-gray)

**Background Colors:**
- Light Mode: 0 0% 98% (warm white)
- Dark Mode: 220 13% 18% (dark blue-gray)

**Accent Colors:**
- Success: 142 76% 36% (professional green for completed interviews)
- Warning: 45 93% 47% (amber for time warnings)
- Error: 0 84% 60% (red for failed uploads/errors)

### B. Typography
- **Primary Font**: Inter (Google Fonts)
- **Secondary Font**: JetBrains Mono (for code/technical content)
- **Hierarchy**: 
  - Headers: font-bold, text-2xl to text-4xl
  - Body: font-normal, text-base
  - Captions: font-medium, text-sm

### C. Layout System
**Spacing Units**: Tailwind units of 2, 4, 6, and 8 (p-2, m-4, gap-6, h-8)
- Consistent 6-unit spacing between major sections
- 4-unit spacing for component internal padding
- 2-unit spacing for tight element groupings

### D. Component Library

**Navigation:**
- Clean tab-based navigation between Interviewee/Interviewer views
- Subtle active state indicators with primary color accent

**Forms & Inputs:**
- Resume upload: Large drag-and-drop zone with dotted border
- Chat interface: Rounded message bubbles with sender-based styling
- Input fields: Subtle borders with focus states using primary color

**Data Display:**
- Candidate table: Clean rows with hover states
- Score visualization: Progress bars and numeric displays
- Timer component: Circular progress indicator with color transitions

**Overlays:**
- Welcome back modal: Centered with backdrop blur
- Candidate detail modal: Full-width with structured information layout

### E. Interview Flow Design

**Chat Interface:**
- Bot messages: Light background, left-aligned
- User messages: Primary color background, right-aligned
- Question display: Highlighted container with timer prominently shown
- Progress indicator: Step-based progress bar showing interview completion

**Timer Design:**
- Circular progress ring that changes color as time decreases
- Green → Amber → Red transition
- Large, readable time display in center

**Scoring Display:**
- Visual score breakdown by question difficulty
- Total score prominently displayed
- Performance summary in clean card format

## Responsive Behavior
- Mobile-first design with clean stacking
- Chat interface optimized for mobile interaction
- Table views with horizontal scroll on smaller screens
- Modal dialogs that adapt to screen size

## Interactive States
- Subtle hover effects on clickable elements
- Loading states for file parsing and AI responses
- Success/error feedback for user actions
- Smooth transitions between interview stages

## Accessibility
- High contrast ratios maintained in both light and dark modes
- Clear focus indicators for keyboard navigation
- Screen reader friendly labels and structure
- Timer announcements for visually impaired users

This design creates a professional, trustworthy environment for both candidates and interviewers while maintaining the efficiency needed for a streamlined interview process.