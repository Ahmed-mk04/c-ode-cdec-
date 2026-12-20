import { createApp } from "./app.js";
import { config } from "./config/env.js";

const app = createApp();

const server = app.listen(config.port, () => {
  console.log(
    `C-ODE backend running in ${config.nodeEnv} mode on port ${config.port}`
  );
});

export default server;
