import mongoose from "mongoose";

const userStorySchema = new mongoose.Schema(
  {
    project_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      immutable: true, // a story can never move to another project
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    priority: {
      type: String,
      enum: ["High", "Medium", "Low"],
      required: true,
    },
    status: {
      type: String,
      enum: ["To Do", "In Progress", "Done"],
      required: true,
      default: "To Do",
    },
    assigned_user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { collection: "UserStories", versionKey: false }
);

export default mongoose.models.UserStory ||
  mongoose.model("UserStory", userStorySchema);