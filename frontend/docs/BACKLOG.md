# FRONTEND BACKLOG — ZAWAYA

# ===== INSTRUCTIONS FOR CURSOR =====

# You are allowed to update ONLY the "Status" field

# DO NOT modify "Task"

# DO NOT modify "Source"

# DO NOT reorder tasks

# DO NOT rename phases

# When updating:

# change ONLY Status: TODO <-> DONE

# DO NOT add tasks unless explicitly told

# ===== STATUS RULES =====

# DONE = completed

# TODO = not completed

# ===== SOURCE RULES (DO NOT CHANGE) =====

# NOTION = already exists in Notion

# ADDED = must be added to Notion

---

## Phase 1 — Foundation

1 - Task: Select and confirm React as frontend framework
Status: DONE
Source: NOTION

2 - Task: Select and confirm core frontend dependencies (Axios, Router, Context)
Status: DONE
Source: NOTION

3 - Task: Initialize React project using Vite and run development server
Status: DONE
Source: NOTION

4 - Task: Build base UI layout with Navbar and page container structure
Status: DONE
Source: NOTION

5 - Task: Remove all i18n logic and enforce English-only UI
Status: DONE
Source: ADDED

6 - Task: Define and register all application routes with placeholder pages
Status: DONE
Source: ADDED

7 - Task: Configure Tailwind CSS and apply global styling system
Status: DONE
Source: ADDED

8 - Task: Create reusable UI components (Button, Input, Card) with consistent styling
Status: DONE
Source: ADDED

---

## Phase 2 — API Communication Layer

9 - Task: Create centralized Axios instance with base URL configuration
Status: DONE
Source: ADDED

10 - Task: Implement API service modules for auth, profile, requests, offers, and AI endpoints
Status: DONE
Source: ADDED

11 - Task: Configure environment variables (.env) for API base URL (dev/prod)
Status: DONE
Source: ADDED

---

## Phase 3 — Authentication + User Session

12 - Task: Build Login UI with input fields, form layout, and error display placeholders
Status: DONE
Source: ADDED

13 - Task: Build Signup UI with role selection (Customer / Designer) and form structure
Status: DONE
Source: ADDED

14 - Task: Implement Auth Context to manage user state and authentication data
Status: DONE
Source: ADDED

15 - Task: Implement session persistence using localStorage for token and user data
Status: DONE
Source: ADDED

16 - Task: Implement logout functionality (clear session, update state, redirect user)
Status: DONE
Source: ADDED

17 - Task: Implement protected routes to restrict access for unauthenticated users
Status: DONE
Source: ADDED

18 - Task: Implement role-based routing and conditional Navbar rendering based on user role
Status: DONE
Source: ADDED

19 - Task: Build Profile page UI and allow user data display and editing
Status: DONE
Source: NOTION

20 - Task: Implement global notification system for success and error messages
Status: DONE
Source: ADDED

21 - Task: Implement consistent form validation logic across all authentication forms
Status: DONE
Source: ADDED

---

## Phase 4 — Make My Design (Marketplace UI)

22 - Task: Build request creation form UI with image upload, description, and budget inputs
Status: DONE
Source: NOTION

23 - Task: Build Customer dashboard to display user requests and their statuses
Status: DONE
Source: NOTION

24 - Task: Build Designer dashboard to display available requests for bidding
Status: DONE
Source: NOTION

25 - Task: Implement offer submission UI (modal or form) with price, time, and message inputs
Status: DONE
Source: NOTION

26 - Task: Implement offer acceptance flow and update UI state after selection
Status: DONE
Source: NOTION

27 - Task: Test full Make My Design flow from request creation to offer acceptance
Status: DONE
Source: NOTION

28 - Task: Build reusable file upload utility with validation (type, size) and preview support
Status: DONE
Source: ADDED

---

## Phase 5 — AI Tile Matching UI

29 - Task: Build tile image upload component with drag-and-drop or file picker and validation
Status: DONE
Source: ADDED

30 - Task: Build image preview screen before submission
Status: DONE
Source: NOTION

31 - Task: Implement loading state UI during tile analysis process
Status: DONE
Source: NOTION

32 - Task: Build results grid to display matched tiles with ranking order
Status: DONE
Source: NOTION

33 - Task: Build tile detail view to display product information (price, supplier, availability)
Status: DONE
Source: NOTION

34 - Task: Implement error handling for upload, analysis failure, and no-match scenarios
Status: DONE
Source: NOTION

35 - Task: Add frontend unit tests for tile matching components
Status: DONE
Source: NOTION

---

## Phase 6 — Smart Furniture Suggestions UI

36 - Task: Build preferences step UI (room type, style, budget inputs)
Status: DONE
Source: NOTION

37 - Task: Build generation view to display AI-generated room image
Status: DONE
Source: NOTION

38 - Task: Build furniture list UI and interaction for viewing item details
Status: DONE
Source: NOTION

39 - Task: Implement error handling for generation failures and invalid inputs
Status: DONE
Source: NOTION

---

## Phase 7 — Finalization

40 - Task: Perform code cleanup and refactor for readability and structure
Status: TODO
Source: NOTION

41 - Task: Conduct peer review and fix identified issues
Status: TODO
Source: NOTION

42 - Task: Prepare final demo (UI polish, flow testing, presentation readiness)
Status: TODO
Source: NOTION

43 - Task: Document sprint retrospective and lessons learned
Status: TODO
Source: NOTION
