# PROJECT RULES — ZAWAYA

## 1. PROJECT OVERVIEW

Project Name: ZAWAYA

Project Type:

- Graduation project
- AI-powered interior design platform

Main Goal:

- Simplify the process of choosing tiles, furniture, and custom furniture solutions
- Help users make faster and more confident design decisions
- Reduce stress, repeated showroom visits, and uncertainty when buying furniture or materials
- Provide a modern digital experience for interior design and furnishing

Core Features:

1. AI Tile Matching
2. AI Furniture Suggestions
3. Make My Design

---

## 2. CURRENT IMPLEMENTATION DIRECTION

Frontend Stack:

- React
- Tailwind CSS
- React Router
- Axios
- Context API

Backend Stack:

- Django
- MySQL

Current implementation scope:

- Frontend only unless backend help is explicitly requested or needed.

Current language decision:

- The application is implemented in English only
- Do not implement multilingual support or language switching

---

## 3. USER ROLES

System roles:

- Customer
- Designer / Carpenter
- Vendor
- Admin

Current frontend focus:

- Customer
- Designer / Carpenter

Role meanings:

Customer:

- creates custom design requests
- uploads tile images for matching
- uploads room images for furniture suggestions
- views AI results
- views offers
- accepts one offer for a request

Designer / Carpenter:

- views customer design requests
- submits offers for requests
- views offers they submitted

Vendor:

- manages products
- supplies furniture or tile products

Admin:

- manages users
- manages content and products
- oversees the platform

---

## 4. CORE PRODUCT LOGIC

ZAWAYA is built around three main user journeys:

### 4.1 AI Tile Matching

A customer uploads a photo of a tile and receives similar tile results ranked by similarity.

### 4.2 AI Furniture Suggestions

A customer uploads a room image, chooses preferences, and receives an AI-generated room design plus a furniture list.

### 4.3 Make My Design

A customer posts a custom furniture request. Designers and carpenters submit offers. The customer selects one offer.

---

## 5. FEATURE LOGIC — MAKE MY DESIGN

### 5.1 Purpose

This feature allows customers to request custom furniture based on a sketch, image, or design idea.

### 5.2 Main Flow

1. Customer opens Make My Design
2. Customer creates a new request
3. Customer uploads a photo or sketch of the desired furniture
4. Customer enters a short description
5. Customer enters a preferred budget
6. Customer submits the request
7. Designers / Carpenters can browse available requests
8. A Designer / Carpenter opens a request and views details
9. A Designer / Carpenter submits an offer
10. Customer views all received offers for a request
11. Customer accepts one offer
12. Accepted offer becomes the selected offer
13. Request/project status becomes "In Progress"

### 5.3 Request Data

A design request should support:

- photo or sketch
- description
- budget

### 5.4 Offer Data

An offer should include:

- price
- time needed
- short message

### 5.5 Customer Actions

Customer should be able to:

- create a request
- view their request history
- view received offers
- accept one offer

### 5.6 Designer / Carpenter Actions

Designer / Carpenter should be able to:

- view active design requests
- open request details
- submit offer
- view offers they submitted

### 5.7 System Behavior

When a customer accepts an offer:

- that offer becomes the chosen offer
- the selected designer/carpenter is notified
- the request/project status becomes "In Progress"

### 5.8 Important UI States

The frontend should support:

- empty state when no requests exist
- empty state when no offers exist
- loading state when requests or offers are loading
- success message after request submission
- success message after offer submission
- success message after accepting an offer
- clear error state if request or offer loading fails

### 5.9 Validation

For request creation:

- image/sketch must be a valid upload
- description is required
- budget is required
- budget should be numeric and positive

For offer submission:

- price is required
- time needed is required
- short message is required if the form includes it
- numeric values must be valid and positive where applicable

### 5.10 Exceptions

Possible failure cases:

- invalid upload
- missing description
- missing budget
- request not found
- request closed or deleted
- no active requests available
- no offers available
- network/server error
- offer withdrawn or expired before acceptance

---

## 6. FEATURE LOGIC — AI TILE MATCHING

### 6.1 Purpose

This feature helps customers find exact or close tile replacements by uploading a tile image.

### 6.2 Main Flow

1. Customer opens AI Tile Matching
2. Customer uploads a tile image
3. System validates file type and size
4. Customer previews the uploaded image
5. Customer confirms the image
6. Backend analyzes the image
7. Backend extracts visual features
8. Backend compares the image with tile products in the database
9. Backend calculates similarity scores
10. Backend ranks products from most similar to least similar
11. Frontend displays matching results
12. Customer clicks a result to view tile details

### 6.3 Visual Features Used by Backend

The tile image analysis is based on:

- color
- texture
- pattern

Frontend should display results, not calculate them.

### 6.4 Upload Rules

The system should support:

- valid image formats only
- file size check
- tile image size limit = 5 MB
- image preview before analysis

### 6.5 Result Behavior

The results page should support:

- exact matches first if available
- close alternatives with similarity indicators
- user-friendly ranking order
- clickable results for details

### 6.6 Tile Detail Data

A tile detail view may include:

- price
- supplier
- availability

### 6.7 No-Match Behavior

If no result passes the similarity threshold:

- show the top 10 closest alternatives

### 6.8 Loading and Failure States

Frontend should support:

- upload progress / processing indicator
- loading state while analysis is running
- retry-friendly error state if analysis fails or times out
- error state for invalid file type
- error state for file too large
- error state for preview load failure
- error state for tile detail load failure

### 6.9 Customer Actions

Customer should be able to:

- upload image
- preview image
- confirm image
- browse matching tiles
- open tile details
- choose a tile for later action

### 6.10 Validation

Before analysis:

- file must be an accepted image type
- file size must not exceed 5 MB
- image should load successfully for preview

### 6.11 Exceptions

Possible failure cases:

- invalid image format
- file size exceeds limit
- corrupted image
- preview fails to load
- network/server error during upload
- analysis timeout
- analysis failure
- tile details unavailable
- selected tile removed or unavailable

---

## 7. FEATURE LOGIC — AI FURNITURE SUGGESTIONS

### 7.1 Purpose

This feature helps customers visualize furniture in their own room before making a buying decision.

### 7.2 Main Flow

1. Customer opens AI Furniture Suggestions
2. Customer uploads a room image
3. System validates the image
4. Customer previews the uploaded image
5. Customer confirms the image
6. Customer selects room type
7. Customer selects design style
8. Customer enters budget
9. Customer clicks Generate Design
10. Backend analyzes the room image
11. Backend selects matching furniture based on room type, style, and budget
12. Backend generates a room image with furniture added
13. Frontend displays the generated room image
14. Frontend displays the furniture list
15. Customer opens a furniture item to view details

### 7.3 Room Types

Examples from requirements:

- Living Room
- Bedroom
- Kitchen

### 7.4 Design Styles

The product text may list broad style names (e.g. Modern, Saudi, Classic). The
**Django `Theme` catalog and furniture import commands** in this project use
**Modern**, **Classic**, and **Neo Classic** as theme values. The frontend
sends these exact names to the API so filters match the database. If “Saudi” is
required as a first-class theme, the backend would need a matching `Theme` row
and catalog data; until then, align the UI with the themes that exist in the DB.

### 7.5 Budget Logic

The user enters a maximum budget.
The backend uses that budget to filter or guide furniture selection.
Frontend should validate and send the value, not perform recommendation logic.

### 7.6 Backend Analysis Inputs

The backend uses:

- uploaded room image
- room type
- design style
- budget

The backend analyzes:

- room layout
- lighting
- color tones

### 7.7 Generated Output

The result should include:

- a new room image with furniture added
- furniture suggestions shown as a list
- item details such as price and size

### 7.8 Display Rules

The generated image should preserve:

- the original room background
- the original room lighting
- the original room angle

### 7.9 Furniture Detail Data

A furniture detail view may include:

- name
- price
- size
- material
- supplier
- availability

### 7.10 Required UI Steps

This feature should feel step-by-step:

- upload
- preview
- confirm
- choose room type
- choose design style
- enter budget
- generate design
- view results
- view furniture details

### 7.11 Validation

Room image flow should validate:

- valid image format
- valid image size
- successful preview load

Preferences flow should validate:

- room type required
- design style required
- budget required
- budget must be numeric
- budget must be positive

### 7.12 Loading and Failure States

Frontend should support:

- upload loading state
- preview state
- generation loading state
- empty result state if no furniture matches
- error state for invalid room image
- error state for generation failure
- error state for furniture detail loading failure

### 7.13 Exceptions

Possible failure cases:

- unsupported image format
- file too large
- corrupted room image
- preview fails to load
- missing room type
- missing style
- missing budget
- invalid or non-numeric budget
- AI generation failure
- no furniture matches preferences
- selected furniture item unavailable
- network/server error

---

## 8. ONBOARDING / AUTH / PROFILE LOGIC

### 8.1 Account Creation

User can create an account using:

- email
- password
- role selection

Supported signup roles:

- Customer
- Designer / Carpenter

### 8.2 Account Creation Rules

- password must be at least 8 characters
- email must be unique

### 8.3 Login / Logout

Users should be able to:

- login
- logout

### 8.4 Profile

Users should be able to:

- edit profile
- change password

### 8.5 First-Time Guidance

After onboarding, the system may show a simple welcome tip, such as:

- Start searching for the missing tiles
- Use smart suggestions to find your style

### 8.6 Common Auth Exceptions

Possible failure cases:

- email already exists
- password too weak
- required fields missing
- invalid input
- network/server error

---

## 9. FRONTEND RESPONSIBILITIES

Frontend is responsible for:

- UI structure
- page layout
- reusable components
- forms
- navigation
- client-side validation
- file selection
- file preview
- loading states
- success states
- error states
- API calls
- displaying backend results

Frontend should organize the application cleanly and realistically like a real production website.

---

## 10. BACKEND RESPONSIBILITIES

Backend is responsible for:

- authentication logic
- database storage
- request and offer persistence
- AI image analysis
- AI result generation
- similarity scoring
- recommendation logic
- status updates
- notifications
- product and detail retrieval

Frontend should not pretend to perform backend logic.

---

## 11. UI / UX DIRECTION

The UI should feel like a modern SaaS-style web application.

Benchmark direction:

- clean
- minimal
- professional
- responsive
- polished

Design expectations:

- centered layouts
- consistent spacing
- consistent typography
- reusable components
- clear sections
- modern cards and forms
- no clutter
- clear call-to-action buttons
- proper empty states
- proper loading states
- proper error states

Avoid:

- random spacing
- inconsistent sizing
- messy forms
- hard-to-follow flows
- edge-stuck layouts
- unnecessary visual noise

---

## 12. ENGINEERING DIRECTION

Code should be:

- clean
- maintainable
- reusable
- organized
- easy to understand

Preferred structure:

src/

- components/
- pages/
- context/
- api/

Meanings:

- components = reusable UI pieces
- pages = full pages/screens
- context = shared frontend state
- api = axios instance and service functions

Preferred engineering patterns:

- keep API logic centralized
- keep reusable UI in components
- keep page-specific state local when possible
- use Context API only for real shared state
- avoid unnecessary libraries
- avoid unnecessary complexity

---

## 13. VALIDATION SUMMARY

### Auth

- required fields
- valid email
- password minimum 8 characters
- role required on signup if role is part of the form

### Design Requests

- upload valid image/sketch
- description required
- budget required
- budget numeric and positive

### Offers

- price required
- time required
- message required if included
- numeric values valid and positive

### Tile Matching Upload

- valid image type
- max 5 MB
- preview must load

### Furniture Suggestions Upload

- valid image type
- sensible file size
- preview must load

### Furniture Preferences

- room type required
- style required
- budget required
- budget numeric and positive

---

## 14. NON-FUNCTIONAL DIRECTION

The application should reflect these qualities:

- quick user response
- stable behavior
- secure handling of user data
- easy-to-use interface
- scalable structure for future growth

For frontend, that means:

- organized code
- reusable patterns
- responsive UI
- clear handling of success, loading, and failure states

---

## 15. DOCUMENTATION DIRECTION

After a task is completed and documentation is requested:

### BACKLOG.md

- change only the Status field for the task
- keep numbering unchanged
- keep Source unchanged
- keep phase names unchanged

### TASK_LOG.md

- add a new task entry
- task number must match BACKLOG.md
- keep entry short
- keep formatting consistent

---

## 16. FINAL IMPLEMENTATION PRINCIPLES

Build the frontend like a real product:

- clean architecture
- realistic flows
- strong UX
- clear validation
- proper state handling
- real-world structure

Do not build fake complexity.
Do not build fake backend behavior.
Do not skip important user states.
