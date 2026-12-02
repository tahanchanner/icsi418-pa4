import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "./models/User.js";
import Project from "./models/Project.js";
import ProjectMembership from "./models/ProjectMembership.js";
import UserStory from "./models/UserStory.js";

async function getUser(f_name, l_name, username) {
  let user = await User.findOne({ username });
  if (!user) {
    user = await User.create({
      f_name,
      l_name,
      username,
      password: await bcrypt.hash("password123", 10),
    });
  }
  return user;
}

const addMember = (project, user) =>
  ProjectMembership.updateOne(
    { project: project._id, user: user._id },
    { project: project._id, user: user._id },
    { upsert: true }
  );

async function getProject(name, description, status, lead) {
  let project = await Project.findOne({ name });
  if (!project) {
    project = await Project.create({
      name,
      description,
      status,
      projectLead: lead._id,
    });
  }
  await addMember(project, lead); // lead is always a member
  return project;
}

await mongoose.connect(process.env.MONGO_URI);

const alice = await getUser("Alice", "Anderson", "alice");
const bob = await getUser("Bob", "Brown", "bob");
const carol = await getUser("Carol", "Clark", "carol");

const campus = await getProject(
  "Campus Events App",
  "Browse and RSVP to campus events",
  "Active",
  alice
);
const portal = await getProject(
  "Grade Portal",
  "Student grade viewing portal",
  "Planning",
  carol
);

// Bob is in BOTH projects. Alice is only in Campus. Carol is only in Portal.
await addMember(campus, bob);
await addMember(portal, bob);

await UserStory.deleteMany({ project_id: { $in: [campus._id, portal._id] } });

await UserStory.insertMany([
  {
    project_id: campus._id,
    title: "View campus event details",
    description:
      "As a student, I want to view details of a campus event, so that I can decide whether to attend.",
    priority: "High",
    status: "To Do",
    assigned_user_id: bob._id,
  },
  {
    project_id: campus._id,
    title: "RSVP to an event",
    description:
      "As a student, I want to RSVP to an event, so that organizers know I am coming.",
    priority: "Medium",
    status: "In Progress",
    assigned_user_id: alice._id,
  },
  {
    project_id: campus._id,
    title: "Filter events by category",
    description:
      "As a student, I want to filter events by category, so that I can find relevant events quickly.",
    priority: "Low",
    status: "Done",
    assigned_user_id: null,
  },
  {
    project_id: portal._id,
    title: "View current grades",
    description:
      "As a student, I want to see my current grades, so that I can track my progress.",
    priority: "High",
    status: "In Progress",
    assigned_user_id: carol._id,
  },
  {
    project_id: portal._id,
    title: "Download grade report",
    description:
      "As a student, I want to download a grade report, so that I can share it with my advisor.",
    priority: "Medium",
    status: "Done",
    assigned_user_id: bob._id,
  },
  {
    project_id: portal._id,
    title: "Dark mode",
    description:
      "As a student, I want a dark mode, so that the portal is easier on my eyes at night.",
    priority: "Low",
    status: "To Do",
    assigned_user_id: null,
  },
]);

console.log("Seed complete. All seeded users have password: password123");
await mongoose.disconnect();