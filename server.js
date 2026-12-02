const http = require("http");

const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  // Browser က POST မပို့ခင် ကြိုစစ်တဲ့ preflight request ကို ဖြေပေးခြင်း
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === "GET" && req.url === "/api/test") {
    res.writeHead(200);
    res.end(JSON.stringify({ status: "ok", message: "Server ကနေ ပြန်ဖြေလိုက်ပြီ!" }));
  } else if (req.method === "POST" && req.url === "/api/message") {
    let body = "";

    // Client ဆီက လာတဲ့ data အပိုင်းအစများကို ပေါင်းစည်းခြင်း
    req.on("data", (chunk) => {
      body += chunk.toString();
    });

    // Data အကုန်ရောက်ပြီးနောက် ဖတ်ပြီး ပြန်ဖြေခြင်း
    req.on("end", () => {
      try {
        const parsed = JSON.parse(body);
        const userMessage = parsed.message || "";

        res.writeHead(200);
        res.end(
          JSON.stringify({
            status: "ok",
            reply: `Server က "${userMessage}" ဆိုတဲ့ စာကို လက်ခံရရှိပါပြီ!`
          })
        );
      } catch (err) {
        res.writeHead(400);
        res.end(JSON.stringify({ status: "error", message: "JSON ပုံစံ မမှန်ပါ" }));
      }
    });
  } else {
    res.writeHead(404);
    res.end(JSON.stringify({ status: "not_found" }));
  }
});

server.listen(3000, () => {
  console.log("Server running at http://localhost:3000");
});