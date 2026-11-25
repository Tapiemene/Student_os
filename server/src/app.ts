import express from "express";
import authRoutes from "./routes/auth";
import courseRoutes from "./routes/courses";
import examRoutes from "./routes/exams";
import taskRoutes from "./routes/task";
import expenseRoutes from "./routes/expenses";

const app = express();
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/exams", examRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/expenses", expenseRoutes);

export default app;