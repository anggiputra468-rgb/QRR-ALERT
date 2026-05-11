const express = require("express");
const app = express();

app.use(express.json());
app.use(express.text());

// =============================================
// KONFIGURASI — ISI SESUAI MILIKMU
// =============================================
const TELEGRAM_TOKEN = "8521673995:AAFb5zUlVdYZ226l0kjhUkymMu-IQ0A9KYc";  // dari @BotFather
const TELEGRAM_CHAT_ID = "1679616710";           // lihat cara dapat chat_id di bawah
const WEBHOOK_SECRET = "Farel13524";                   // password webhook, bebas isi
// =============================================

const TELEGRAM_API = `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`;

// Fungsi kirim pesan ke Telegram
async function sendTelegram(text) {
  const res = await fetch(TELEGRAM_API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: TELEGRAM_CHAT_ID,
      text: text,
      parse_mode: "HTML",
    }),
  });
  const data = await res.json();
  if (!data.ok) {
    console.error("Gagal kirim Telegram:", data);
  }
  return data;
}

// Endpoint health check
app.get("/", (req, res) => {
  res.send("✅ Webhook server aktif!");
});

// Endpoint utama — menerima alert dari TradingView
app.post("/webhook", async (req, res) => {
  try {
    // Cek secret key (keamanan dasar)
    const secret = req.headers["x-webhook-secret"] || req.query.secret;
    if (secret !== WEBHOOK_SECRET) {
      console.warn("Secret salah, akses ditolak");
      return res.status(403).json({ error: "Forbidden" });
    }

    // Parse body (TradingView kirim sebagai text atau JSON)
    let body = req.body;
    if (typeof body === "string") {
      try {
        body = JSON.parse(body);
      } catch {
        body = { message: body };
      }
    }

    console.log("Alert diterima:", body);

    // Ambil data dari alert
    const action = body.action || "";       // "buy" atau "sell"
    const type = body.type || "";           // "signal" atau "pending"
    const symbol = body.symbol || "XAUUSD";
    const price = body.price || "";
    const time = body.time || new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" });

    // Buat pesan Telegram sesuai jenis signal
    let emoji = "⚪";
    let label = "";

    if (action === "buy" && type === "signal") {
      emoji = "🟢";
      label = "BUY SIGNAL";
    } else if (action === "sell" && type === "signal") {
      emoji = "🔴";
      label = "SELL SIGNAL";
    } else if (action === "buy" && type === "pending") {
      emoji = "🟡";
      label = "PENDING BUY";
    } else if (action === "sell" && type === "pending") {
      emoji = "🟠";
      label = "PENDING SELL";
    } else {
      // Format bebas jika tidak sesuai format di atas
      label = (action + " " + type).toUpperCase().trim() || "ALERT";
    }

    const pesan =
      `${emoji} <b>${label}</b>\n` +
      `📊 Pair: <b>${symbol}</b>\n` +
      (price ? `💰 Harga: <b>${price}</b>\n` : "") +
      `🕐 Waktu: ${time}\n` +
      `\n<i>Signal dari indikator otomatis</i>`;

    await sendTelegram(pesan);

    res.json({ status: "ok", message: "Alert terkirim ke Telegram" });
  } catch (err) {
    console.error("Error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Jalankan server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server berjalan di port ${PORT}`);
});
