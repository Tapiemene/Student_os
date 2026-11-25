import "dotenv/config";
import mongoose from "mongoose";
import app from "./app"

const port = process.env.PORT || 3000;
const mongoUri = process.env.MONGODB_URI;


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
