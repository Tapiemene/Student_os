import express, { ErrorRequestHandler } from "express";
import helmet from "helmet";
import authRoutes from "./routes/auth";
import courseRoutes from "./routes/courses";
import examRoutes from "./routes/exams";
import taskRoutes from "./routes/task";
import expenseRoutes from "./routes/expenses";

const app = express();

// Security headers on every answer. It also removes "X-Powered-By: Express", which tells attackers what to try.
app.use(helmet());
// A request body over 100 kB is refused (413), so nobody can fill the server's memory.
app.use(express.json({ limit: "100kb" }));

app.use("/api/auth", authRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/exams", examRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/expenses", expenseRoutes);

// An address that doesn't exist.
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Errors that no route answered: broken JSON, a body too big, a crash.
// Without this, Express answers with an HTML page that shows details of the code.
// "next" must stay in the list: Express knows an error handler by its 4 parameters.
const handleError: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  if (error?.type === "entity.parse.failed") {
    res.status(400).json({ error: "The request is not valid JSON" });
    return;
  }
  if (error?.type === "entity.too.large") {
    res.status(413).json({ error: "The request is too big" });
    return;
  }
  console.error(error);
  res.status(500).json({ error: "Something went wrong" });
};
app.use(handleError);

export default app;
