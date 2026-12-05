const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const PORT = process.env.PORT || 3000;
const messages = [];

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  res.end(JSON.stringify(payload));
}

function escapeCsv(value) {
  const str = String(value ?? "");
  return `"${str.replace(/"/g, '""')}"`;
}

const server = http.createServer((req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = parsedUrl.pathname;

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
    res.end();
    return;
  }

  // Serve index.html on root path
  if (req.method === "GET" && pathname === "/") {
    const htmlPath = path.join(__dirname, "index.html");
    fs.readFile(htmlPath, (err, content) => {
      if (err) {
        sendJson(res, 500, { status: "error", message: "index.html not found" });
        return;
      }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(content);
    });
    return;
  }

  // Get all messages
  if (req.method === "GET" && pathname === "/api/messages") {
    sendJson(res, 200, { status: "ok", messages });
    return;
  }

  // Create a new message
  if (req.method === "POST" && pathname === "/api/message") {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk.toString();
    });
    req.on("end", () => {
      try {
        const data = body ? JSON.parse(body) : {};
        const text = (data.message || data.text || "").trim();
        if (!text) {
          sendJson(res, 400, { status: "error", message: "Message is required" });
          return;
        }
        const newItem = {
          id: messages.length + 1,
          message: text,
          createdAt: new Date().toISOString()
        };
        messages.push(newItem);
        sendJson(res, 201, { status: "ok", item: newItem, messages });
      } catch (err) {
        sendJson(res, 400, { status: "error", message: "Invalid JSON body" });
      }
    });
    return;
  }

  // Export messages as JSON or CSV
  if (req.method === "GET" && pathname === "/api/export") {
    const format = (parsedUrl.searchParams.get("format") || "json").toLowerCase();

    if (format === "csv") {
      const header = "id,message,createdAt";
      const rows = messages.map(
        (m) => `${escapeCsv(m.id)},${escapeCsv(m.message)},${escapeCsv(m.createdAt)}`
      );
      const csvContent = [header, ...rows].join("\n");
      res.writeHead(200, {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="messages-export.csv"'
      });
      res.end(csvContent);
      return;
    }

    res.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="messages-export.json"'
    });
    res.end(JSON.stringify(messages, null, 2));
    return;
  }

  sendJson(res, 404, { status: "not_found" });
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});