import express from "express";
import cors from "cors";
import shopeeRouter from "./routes/shopee.route";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/shopee", shopeeRouter);

export default app;