import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import authRoutes from "./routes/auth";
import courseRoutes from "./routes/courses";
import examRoutes from "./routes/exams";
import taskRoutes from "./routes/task";
import expenseRoutes from "./routes/expenses";


const app = express();
const port = process.env.PORT || 3000;
const mongoUri = process.env.MONGODB_URI;
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/exams", examRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/expenses", expenseRoutes);


if (!mongoUri) {
  throw new Error("MONGODB_URI is missing in .env");
}

mongoose
  .connect(mongoUri)
  .then(() => {
    console.log("Connected to MongoDB");
    app.listen(port, () => console.log(`Server running on port ${port}`));
  })
  .catch((error) => console.error("MongoDB connection failed:", error.message));
