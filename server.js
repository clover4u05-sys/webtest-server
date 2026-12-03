const http = require("http");

const PORT = process.env.PORT || 3000;
const messages = []; // ပို့လာတဲ့ data တွေကို ယာယီသိမ်းထားမယ့် array

function setCorsHeaders(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function toCsv(rows) {
  const header = ["id", "message", "createdAt"];
  const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
  const lines = [
    header.join(","),
    ...rows.map((r) => [escapeCsv(r.id), escapeCsv(r.message), escapeCsv(r.createdAt)].join(",")),
  ];
  return lines.join("\n");
}

const server = http.createServer((req, res) => {
  setCorsHeaders(res);

  // Browser က POST မပို့ခင် ကြိုစစ်တဲ့ preflight request ကို ဖြေပေးခြင်း
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = parsedUrl.pathname;

  // Test endpoint
  if (req.method === "GET" && pathname === "/api/test") {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ status: "ok", message: "Server ကနေ ပြန်ဖြေဖို့လိုက်ပြီ!" }));
    return;
  }

  // သိမ်းထားတဲ့ Data တွေကို ပြန်ခေါ်ယူခြင်း
  if (req.method === "GET" && pathname === "/api/messages") {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ status: "ok", data: messages }));
    return;
  }

  // Data တွေကို CSV သို့မဟုတ် JSON ဖိုင်အဖြစ် ဆွဲထုတ်ခြင်း (/api/export?format=csv သို့မဟုတ် json)
  if (req.method === "GET" && pathname === "/api/export") {
    const format = (parsedUrl.searchParams.get("format") || "csv").toLowerCase();

    if (format === "json") {
      res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="messages-export.json"',
      });
      res.end(JSON.stringify(messages, null, 2));
      return;
    }

    // Excel မှာ မြန်မာစာ မှန်အောင် UTF-8 BOM ထည့်ပေးထားသည်
    const csvContent = "\uFEFF" + toCsv(messages);
    res.writeHead(200, {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="messages-export.csv"',
    });
    res.end(csvContent);
    return;
  }

  // Data အသစ် လက်ခံပြီး သိမ်းဆည်းခြင်း
  if (req.method === "POST" && pathname === "/api/message") {
    let body = "";

    req.on("data", (chunk) => {
      body += chunk.toString();
    });

    req.on("end", () => {
      try {
        const parsed = JSON.parse(body);
        const userMessage = (parsed.message || "").trim();

        if (!userMessage) {
          res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
          res.end(JSON.stringify({ status: "error", message: "စာသား ထည့်ပေးပါ" }));
          return;
        }

        const newItem = {
          id: messages.length + 1,
          message: userMessage,
          createdAt: new Date().toISOString(),
        };
        messages.push(newItem);

        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(
          JSON.stringify({
            status: "ok",
            reply: `Server က "${userMessage}" ဆိုတဲ့ စာကို လက်ခံရရှိပြီး သိမ်းထားပါပြီ!`,
            data: newItem,
          })
        );
      } catch (err) {
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ status: "error", message: "JSON ပုံစံ မမှန်ပါ!" }));
      }
    });
    return;
  }

  res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify({ status: "not_found" }));
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});