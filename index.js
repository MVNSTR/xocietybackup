const express = require("express");
const cors = require("cors");
const { createClient } = require("@supabase/supabase-js");

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));

const PORT = process.env.PORT || 3000;

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BACKUP_SECRET = process.env.BACKUP_SECRET;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !BACKUP_SECRET) {
  console.error("Missing required environment variables.");
  console.error("Required: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, BACKUP_SECRET");
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

function isAuthorized(req, res) {
  const secret = req.body?.secret || req.query?.secret;

  if (!secret || secret !== BACKUP_SECRET) {
    res.status(401).json({
      ok: false,
      error: "Unauthorized"
    });
    return false;
  }

  return true;
}

app.get("/", (req, res) => {
  res.json({
    ok: true,
    message: "XOCIETY Donation Backup API Online"
  });
});

app.get("/health", (req, res) => {
  res.json({
    ok: true,
    service: "xociety-donation-backup",
    time: new Date().toISOString()
  });
});

app.post("/backup/donation", async (req, res) => {
  if (!isAuthorized(req, res)) return;

  try {
    const sourceGame = req.body.sourceGame || "Unknown";
    const rows = Array.isArray(req.body.data) ? req.body.data : [];

    if (rows.length === 0) {
      return res.json({
        ok: true,
        imported: 0,
        message: "No data received"
      });
    }

    const payload = rows
      .map((row) => ({
        user_id: Number(row.userId),
        username: row.username || "Unknown",
        total_donated: Number(row.totalDonated) || 0,
        source_game: sourceGame,
        updated_at: new Date().toISOString()
      }))
      .filter((row) => row.user_id > 0 && row.total_donated > 0);

    if (payload.length === 0) {
      return res.json({
        ok: true,
        imported: 0,
        message: "No valid donation rows"
      });
    }

    const { error } = await supabase
      .from("donations")
      .upsert(payload, { onConflict: "user_id" });

    if (error) {
      return res.status(500).json({
        ok: false,
        error: error.message
      });
    }

    res.json({
      ok: true,
      imported: payload.length
    });
  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err.message || "Internal server error"
    });
  }
});

app.get("/donation/all", async (req, res) => {
  if (!isAuthorized(req, res)) return;

  try {
    const { data, error } = await supabase
      .from("donations")
      .select("user_id, username, total_donated, source_game, updated_at")
      .order("total_donated", { ascending: false });

    if (error) {
      return res.status(500).json({
        ok: false,
        error: error.message
      });
    }

    res.json(data || []);
  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err.message || "Internal server error"
    });
  }
});

app.listen(PORT, () => {
  console.log(`XOCIETY Donation Backup API running on port ${PORT}`);
});
