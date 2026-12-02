import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import User from "./models/User.js";
import Project from "./models/Project.js";
import ProjectMembership from "./models/ProjectMembership.js";
import UserStory from "./models/UserStory.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// ---------------- HELPERS ----------------

const isBlank = (value) => typeof value !== "string" || value.trim() === "";
const validId = (id) => mongoose.Types.ObjectId.isValid(id);

const publicUser = (user) => ({
  _id: user._id,
  f_name: user.f_name,
  l_name: user.l_name,
  username: user.username,
});

const PRIORITIES = ["High", "Medium", "Low"];
const STATUSES = ["To Do", "In Progress", "Done"];

const fail = (res, status, message) =>
  res.status(status).json({ success: false, message });

const formatStory = (story) => {
  const obj = story.toObject();
  const user = obj.assigned_user_id;
  return {
    ...obj,
    assigned_user_id: user ? user._id : null,
    assignedUser: user || null,
  };
};

const populateStory = (query) =>
  query.populate("assigned_user_id", "f_name l_name username");

// Returns { status, message } on error, or null if the assignment is valid.
async function checkAssignee(projectId, assignedUserId) {
  if (
    assignedUserId === null ||
    assignedUserId === undefined ||
    assignedUserId === ""
  ) {
    return null; // Unassigned
  }
  if (typeof assignedUserId !== "string" || !validId(assignedUserId)) {
    return { status: 400, message: "Invalid assigned user ID." };
  }
  const user = await User.findById(assignedUserId);
  if (!user) {
    return { status: 404, message: "Assigned user does not exist." };
  }
  const membership = await ProjectMembership.findOne({
    project: projectId,
    user: assignedUserId,
  });
  if (!membership) {
    return {
      status: 400,
      message: "Assigned user is not a member of this project.",
    };
  }
  return null;
}

function validateStoryFields(
  { title, description, priority, status },
  requireStatus
) {
  if (isBlank(title)) return "Title is required.";
  if (isBlank(description)) return "Description is required.";
  if (!PRIORITIES.includes(priority)) {
    return "Priority must be High, Medium, or Low.";
  }
  if (requireStatus && !STATUSES.includes(status)) {
    return "Status must be To Do, In Progress, or Done.";
  }
  return null;
}

// ---------------- SIGNUP ----------------

app.post("/api/signup", async (req, res) => {
  try {
    const { f_name, l_name, username, password } = req.body;

    if ([f_name, l_name, username, password].some(isBlank)) {
      return fail(res, 400, "All fields are required.");
    }

    const existing = await User.findOne({ username: username.trim() });
    if (existing) return fail(res, 409, "Username already exists.");

    const hashed = await bcrypt.hash(password, 10);

    const user = await User.create({
      f_name: f_name.trim(),
      l_name: l_name.trim(),
      username: username.trim(),
      password: hashed,
    });

    return res.status(201).json({
      success: true,
      message: `User "${user.username}" created successfully.`,
    });
  } catch (err) {
    if (err.code === 11000) return fail(res, 409, "Username already exists.");
    console.error("Signup error:", err);
    return fail(res, 500, "Server error. Please try again later.");
  }
});

// ---------------- LOGIN ----------------

app.post("/api/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (isBlank(username) || isBlank(password)) {
      return fail(res, 400, "Username and password are required.");
    }

    const user = await User.findOne({ username: username.trim() });
    if (!user) return fail(res, 404, "Username does not exist.");

    const match = await bcrypt.compare(password, user.password);
    if (!match) return fail(res, 401, "Incorrect password.");

    return res.status(200).json({
      success: true,
      message: `Login successful. Welcome, ${user.f_name} ${user.l_name}!`,
      user: publicUser(user),
    });
  } catch (err) {
    console.error("Login error:", err);
    return fail(res, 500, "Server error. Please try again later.");
  }
});

// ---------------- GET REGISTERED USERS ----------------

app.get("/api/users", async (req, res) => {
  try {
    const users = await User.find()
      .select("f_name l_name username")
      .sort({ username: 1 });

    return res.json({ success: true, users });
  } catch (err) {
    console.error("Get users error:", err);
    return fail(res, 500, "Could not retrieve users.");
  }
});

// ---------------- CREATE PROJECT ----------------

app.post("/api/projects", async (req, res) => {
  try {
    const { name, description, status, projectLeadId } = req.body;

    if (
      isBlank(name) ||
      isBlank(description) ||
      isBlank(status) ||
      isBlank(projectLeadId)
    ) {
      return fail(res, 400, "All project fields are required.");
    }

    if (!["Planning", "Active", "Completed"].includes(status)) {
      return fail(res, 400, "Invalid project status.");
    }

    if (!validId(projectLeadId)) {
      return fail(res, 400, "Invalid project lead ID.");
    }

    const lead = await User.findById(projectLeadId);
    if (!lead) return fail(res, 404, "Selected project lead does not exist.");

    const project = await Project.create({
      name: name.trim(),
      description: description.trim(),
      status,
      projectLead: lead._id,
    });

    try {
      // Automatically add the project lead as a member.
      await ProjectMembership.create({ project: project._id, user: lead._id });
    } catch (membershipError) {
      await Project.findByIdAndDelete(project._id);
      throw membershipError;
    }

    const populatedProject = await Project.findById(project._id).populate(
      "projectLead",
      "f_name l_name username"
    );

    return res.status(201).json({
      success: true,
      message: "Project created successfully.",
      project: populatedProject,
    });
  } catch (err) {
    console.error("Create project error:", err);
    return fail(res, 500, "Could not create project. Please try again.");
  }
});

// ---------------- GET ALL PROJECTS ----------------

app.get("/api/projects", async (req, res) => {
  try {
    const projects = await Project.find()
      .populate("projectLead", "f_name l_name username")
      .sort({ createdAt: -1 });

    const results = await Promise.all(
      projects.map(async (project) => {
        const memberCount = await ProjectMembership.countDocuments({
          project: project._id,
        });
        return { ...project.toObject(), memberCount };
      })
    );

    return res.json({ success: true, projects: results });
  } catch (err) {
    console.error("Get projects error:", err);
    return fail(res, 500, "Could not retrieve projects.");
  }
});

// ---------------- GET PROJECT MEMBERS ----------------

app.get("/api/projects/:projectId/members", async (req, res) => {
  try {
    const { projectId } = req.params;

    if (!validId(projectId)) return fail(res, 400, "Invalid project ID.");

    const project = await Project.findById(projectId);
    if (!project) return fail(res, 404, "Project not found.");

    const memberships = await ProjectMembership.find({
      project: projectId,
    }).populate("user", "f_name l_name username");

    return res.json({
      success: true,
      members: memberships
        .filter((membership) => membership.user)
        .map((membership) => ({
          ...membership.user.toObject(),
          isLead:
            membership.user._id.toString() === project.projectLead.toString(),
        })),
    });
  } catch (err) {
    console.error("Get members error:", err);
    return fail(res, 500, "Could not retrieve project members.");
  }
});

// ---------------- ADD PROJECT MEMBER ----------------

app.post("/api/projects/:projectId/members", async (req, res) => {
  try {
    const { projectId } = req.params;
    const { userId } = req.body;

    if (!validId(projectId) || !validId(userId)) {
      return fail(res, 400, "Invalid project or user ID.");
    }

    const project = await Project.findById(projectId);
    if (!project) return fail(res, 404, "Project not found.");

    const user = await User.findById(userId);
    if (!user) return fail(res, 404, "User not found.");

    const existing = await ProjectMembership.findOne({
      project: projectId,
      user: userId,
    });
    if (existing) return fail(res, 409, "This user is already a project member.");

    await ProjectMembership.create({ project: projectId, user: userId });

    return res.status(201).json({
      success: true,
      message: `${user.username} added to the project.`,
    });
  } catch (err) {
    if (err.code === 11000) {
      return fail(res, 409, "This user is already a project member.");
    }
    console.error("Add member error:", err);
    return fail(res, 500, "Could not add project member.");
  }
});

// ---------------- REMOVE PROJECT MEMBER (UPDATED FOR PA4) ----------------

app.delete("/api/projects/:projectId/members/:userId", async (req, res) => {
  try {
    const { projectId, userId } = req.params;

    if (!validId(projectId) || !validId(userId)) {
      return fail(res, 400, "Invalid project or user ID.");
    }

    const project = await Project.findById(projectId);
    if (!project) return fail(res, 404, "Project not found.");

    if (project.projectLead.toString() === userId) {
      return fail(res, 400, "The project lead cannot be removed.");
    }

    // Block removal if the member still has stories in THIS project
    // (any status, including Done). Stories in other projects do not count.
    const assignedCount = await UserStory.countDocuments({
      project_id: projectId,
      assigned_user_id: userId,
    });

    if (assignedCount > 0) {
      return fail(
        res,
        409,
        `This member still has ${assignedCount} assigned ${
          assignedCount === 1 ? "story" : "stories"
        } in this project. Reassign, unassign, or delete those stories before removing the member.`
      );
    }

    const membership = await ProjectMembership.findOneAndDelete({
      project: projectId,
      user: userId,
    });

    if (!membership) return fail(res, 404, "Project membership not found.");

    return res.json({
      success: true,
      message: "Project member removed successfully.",
    });
  } catch (err) {
    console.error("Remove member error:", err);
    return fail(res, 500, "Could not remove project member.");
  }
});

// ---------------- GET PROJECT BACKLOG ----------------

app.get("/api/projects/:projectId/stories", async (req, res) => {
  try {
    const { projectId } = req.params;
    if (!validId(projectId)) return fail(res, 400, "Invalid project ID.");

    const project = await Project.findById(projectId);
    if (!project) return fail(res, 404, "Project not found.");

    const stories = await populateStory(
      UserStory.find({ project_id: projectId }).sort({ _id: 1 })
    );

    return res.json({ success: true, stories: stories.map(formatStory) });
  } catch (err) {
    console.error("Get stories error:", err);
    return fail(res, 500, "Could not retrieve stories.");
  }
});

// ---------------- CREATE USER STORY ----------------

app.post("/api/projects/:projectId/stories", async (req, res) => {
  try {
    const { projectId } = req.params;
    if (!validId(projectId)) return fail(res, 400, "Invalid project ID.");

    const project = await Project.findById(projectId);
    if (!project) return fail(res, 404, "Project not found.");

    const fieldError = validateStoryFields(req.body, false);
    if (fieldError) return fail(res, 400, fieldError);

    const assignErr = await checkAssignee(projectId, req.body.assigned_user_id);
    if (assignErr) return fail(res, assignErr.status, assignErr.message);

    const story = await UserStory.create({
      project_id: project._id,
      title: req.body.title.trim(),
      description: req.body.description.trim(),
      priority: req.body.priority,
      status: "To Do", // always set by the backend; any client value is ignored
      assigned_user_id: req.body.assigned_user_id || null,
    });

    const saved = await populateStory(UserStory.findById(story._id));

    return res.status(201).json({
      success: true,
      message: "User story created successfully.",
      story: formatStory(saved),
    });
  } catch (err) {
    console.error("Create story error:", err);
    return fail(res, 500, "Could not create user story.");
  }
});

// ---------------- UPDATE USER STORY ----------------

app.put("/api/stories/:storyId", async (req, res) => {
  try {
    const { storyId } = req.params;
    if (!validId(storyId)) return fail(res, 400, "Invalid story ID.");

    const story = await UserStory.findById(storyId);
    if (!story) return fail(res, 404, "Story not found.");

    if (
      req.body.project_id !== undefined &&
      String(req.body.project_id) !== story.project_id.toString()
    ) {
      return fail(res, 400, "A story cannot be moved to a different project.");
    }

    const fieldError = validateStoryFields(req.body, true);
    if (fieldError) return fail(res, 400, fieldError);

    // Validate against the story's OWN project, never a client-supplied one.
    const assignErr = await checkAssignee(
      story.project_id,
      req.body.assigned_user_id
    );
    if (assignErr) return fail(res, assignErr.status, assignErr.message);

    story.title = req.body.title.trim();
    story.description = req.body.description.trim();
    story.priority = req.body.priority;
    story.status = req.body.status;
    story.assigned_user_id = req.body.assigned_user_id || null;
    await story.save();

    const saved = await populateStory(UserStory.findById(story._id));

    return res.json({
      success: true,
      message: "User story updated successfully.",
      story: formatStory(saved),
    });
  } catch (err) {
    console.error("Update story error:", err);
    return fail(res, 500, "Could not update user story.");
  }
});

// ---------------- DELETE USER STORY ----------------

app.delete("/api/stories/:storyId", async (req, res) => {
  try {
    const { storyId } = req.params;
    if (!validId(storyId)) return fail(res, 400, "Invalid story ID.");

    const deleted = await UserStory.findByIdAndDelete(storyId);
    if (!deleted) return fail(res, 404, "Story not found.");

    return res.json({
      success: true,
      message: "User story deleted successfully.",
    });
  } catch (err) {
    console.error("Delete story error:", err);
    return fail(res, 500, "Could not delete user story.");
  }
});

// ---------------- DATABASE CONNECTION ----------------

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("Connected to MongoDB");
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  });