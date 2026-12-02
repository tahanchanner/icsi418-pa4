# Project Management Application (PA4)

A full-stack project management system built with React, Node.js, Express, and MongoDB.
Users can register, create projects, manage project membership, and manage a user-story backlog for each project.

## Features

### User Authentication
- Registration and login
- Password hashing with bcrypt

### Project Management
- Create projects with a name, description, and status (Planning, Active, Completed)
- Select a registered user as project lead (automatically added as a member)

### Project Membership
- Add and remove members
- No duplicate memberships
- The project lead cannot be removed
- A member with any assigned stories in the project (including Done) cannot be removed

### User Stories and Backlog (PA4)
- Create stories with title, description, priority (High/Medium/Low), and an assigned member or Unassigned
- Backend always sets new stories to "To Do"
- Status can later be changed to "In Progress" or "Done" (any change is allowed, including reopening)
- Per-project backlog view with story details, edit, and delete with confirmation
- Assignment limited to members of the story's project (including the lead)
- A story's project cannot change after creation

## Technologies
React, Vite, Node.js, Express, MongoDB, Mongoose, bcryptjs, dotenv, CORS

## Project Structure

```text
icsi418-pa4/
├── server/   (Express API, Mongoose models, seed script)
└── client/   (React + Vite frontend)
```

## Setup

### 1. Backend
```bash
cd server
npm install
cp .env.example .env     # Windows PowerShell: copy .env.example .env
```
Edit `server/.env` and set your `MONGO_URI`. Do not commit `.env`.

### 2. Prepare test data
```bash
npm run seed
```
Creates users `alice`, `bob`, `carol` (password `password123`), two projects, and six stories:
- **Campus Events App** (lead: alice; members: alice, bob)
- **Grade Portal** (lead: carol; members: carol, bob)

Bob belongs to both projects, Alice only to Campus Events, and Carol only to Grade Portal.

### 3. Start the backend
```bash
npm start
```
Runs on http://localhost:5000.

### 4. Frontend (second terminal)
```bash
cd client
npm install
npm run dev
```
Open the URL printed by Vite (usually http://localhost:5173).

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/signup | Register a user |
| POST | /api/login | Log in a user |
| GET | /api/users | List registered users |
| POST | /api/projects | Create a project |
| GET | /api/projects | List all projects |
| GET | /api/projects/:projectId/members | List project members |
| POST | /api/projects/:projectId/members | Add a project member |
| DELETE | /api/projects/:projectId/members/:userId | Remove a member (409 if they have assigned stories) |
| GET | /api/projects/:projectId/stories | List a project's stories |
| POST | /api/projects/:projectId/stories | Create a story (status always "To Do") |
| PUT | /api/stories/:storyId | Edit a story (project_id cannot change) |
| DELETE | /api/stories/:storyId | Delete a story |

## Database Collections

- **Users**: f_name, l_name, username, hashed password
- **Projects**: name, description, status, projectLead (ObjectId)
- **ProjectMemberships**: project (ObjectId), user (ObjectId), unique pair
- **UserStories**: project_id (ObjectId), title, description, priority, status, assigned_user_id (ObjectId or null)

## Verifying the PA4 Rules
1. Log in as `alice` and open the backlog for Grade Portal. Alice is not in the assignment dropdown.
2. In Campus Events, try removing Bob from Manage Members. It is rejected because he has an assigned story.
3. Reassign or unassign Bob's Campus story, then remove him. It succeeds, even though he still has a Grade Portal story.
4. Refresh the page. All changes persist.

## Author
Tahan Channer