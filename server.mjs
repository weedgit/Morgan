import { createServer } from "node:http";
import next from "next";

const dev = !process.argv.includes("--prod");
const port = Number(process.env.PORT || 3000);
const hostname = process.env.HOST || "0.0.0.0";

const app = next({ dev });
const handle = app.getRequestHandler();

await app.prepare();

const server = createServer((req, res) => {
  // Overwrite so clients cannot spoof their IP via headers.
  req.headers["x-real-ip"] = req.socket.remoteAddress || "";
  handle(req, res);
});

server.on("error", (err) => {
  if (err && "code" in err && err.code === "EADDRINUSE") {
    console.error(
      `Port ${port} is already in use. Stop the other dev server (see netstat / Task Manager) or run with PORT=3001 npm run dev.`,
    );
    process.exit(1);
  }
  throw err;
});

server.listen(port, hostname, () => {
  console.log(`> Morgan running on http://localhost:${port} (${dev ? "development" : "production"})`);
});
