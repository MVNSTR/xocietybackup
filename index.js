const express = require("express");
const cors = require("cors");
const { createClient } = require("@supabase/supabase-js");

const app = express();

app.use(cors());
app.use(express.json({ limit: "20mb" }));

const PORT = process.env.PORT || 3000;

const supabase = createClient(
	process.env.SUPABASE_URL,
	process.env.SUPABASE_SERVICE_ROLE_KEY
);

const BACKUP_SECRET = process.env.BACKUP_SECRET;

function isAuthorized(req, res) {
	const secret = req.body?.secret || req.query?.secret;

	if (secret !== BACKUP_SECRET) {
		res.status(401).json({
			ok: false,
			error: "Unauthorized"
		});
		return false;
	}

	return true;
}

async function getAllRows(tableName, orderColumn, ascending = false) {
	let allData = [];
	let from = 0;
	const size = 1000;

	while (true) {
		const to = from + size - 1;

		const { data, error } = await supabase
			.from(tableName)
			.select("*")
			.order(orderColumn, { ascending })
			.range(from, to);

		if (error) {
			throw error;
		}

		if (!data || data.length === 0) break;

		allData = allData.concat(data);

		if (data.length < size) break;

		from += size;
	}

	return allData;
}

app.get("/", (req, res) => {
	res.json({
		ok: true,
		message: "XOCIETY Backup API Online"
	});
});

app.get("/health", (req, res) => {
	res.json({
		ok: true,
		time: new Date().toISOString()
	});
});

/*
|--------------------------------------------------------------------------
| DONATIONS
|--------------------------------------------------------------------------
*/

app.post("/backup/donation", async (req, res) => {
	if (!isAuthorized(req, res)) return;

	try {
		const sourceGame = req.body.sourceGame || "Unknown";
		const rows = Array.isArray(req.body.data) ? req.body.data : [];

		const payload = rows
			.map(row => ({
				user_id: Number(row.userId),
				username: row.username || "Unknown",
				total_donated: Number(row.totalDonated) || 0,
				source_game: sourceGame,
				updated_at: new Date().toISOString()
			}))
			.filter(row => row.user_id > 0);

		if (payload.length === 0) {
			return res.json({ ok: true, imported: 0 });
		}

		const { error } = await supabase
			.from("donations")
			.upsert(payload, { onConflict: "user_id" });

		if (error) return res.status(500).json({ ok: false, error: error.message });

		res.json({ ok: true, imported: payload.length });
	} catch (err) {
		res.status(500).json({ ok: false, error: err.message });
	}
});

app.get("/donation/all", async (req, res) => {
	if (!isAuthorized(req, res)) return;

	try {
		const data = await getAllRows("donations", "total_donated", false);
		res.json(data);
	} catch (err) {
		res.status(500).json({ ok: false, error: err.message });
	}
});

/*
|--------------------------------------------------------------------------
| ROLE GRANTS
|--------------------------------------------------------------------------
*/

app.post("/backup/roles", async (req, res) => {
	if (!isAuthorized(req, res)) return;

	try {
		const sourceGame = req.body.sourceGame || "Unknown";
		const rows = Array.isArray(req.body.data) ? req.body.data : [];

		const payload = rows
			.map(row => ({
				user_id: Number(row.userId),
				role: row.role || "GUEST",
				timestamp: Number(row.timestamp) || 0,
				source_game: sourceGame,
				updated_at: new Date().toISOString()
			}))
			.filter(row => row.user_id > 0);

		if (payload.length === 0) {
			return res.json({ ok: true, imported: 0 });
		}

		const { error } = await supabase
			.from("role_grants")
			.upsert(payload, { onConflict: "user_id" });

		if (error) return res.status(500).json({ ok: false, error: error.message });

		res.json({ ok: true, imported: payload.length });
	} catch (err) {
		res.status(500).json({ ok: false, error: err.message });
	}
});

app.get("/roles/all", async (req, res) => {
	if (!isAuthorized(req, res)) return;

	try {
		const data = await getAllRows("role_grants", "updated_at", false);
		res.json(data);
	} catch (err) {
		res.status(500).json({ ok: false, error: err.message });
	}
});

/*
|--------------------------------------------------------------------------
| EMOTE FAVORITES
|--------------------------------------------------------------------------
*/

app.post("/backup/emote-favorites", async (req, res) => {
	if (!isAuthorized(req, res)) return;

	try {
		const sourceGame = req.body.sourceGame || "Unknown";
		const rows = Array.isArray(req.body.data) ? req.body.data : [];

		const payload = rows
			.map(row => ({
				user_id: Number(row.userId),
				favorites: Array.isArray(row.favorites) ? row.favorites : [],
				source_game: sourceGame,
				updated_at: new Date().toISOString()
			}))
			.filter(row => row.user_id > 0);

		if (payload.length === 0) {
			return res.json({ ok: true, imported: 0 });
		}

		const { error } = await supabase
			.from("emote_favorites")
			.upsert(payload, { onConflict: "user_id" });

		if (error) return res.status(500).json({ ok: false, error: error.message });

		res.json({ ok: true, imported: payload.length });
	} catch (err) {
		res.status(500).json({ ok: false, error: err.message });
	}
});

app.get("/emote-favorites/all", async (req, res) => {
	if (!isAuthorized(req, res)) return;

	try {
		const data = await getAllRows("emote_favorites", "updated_at", false);
		res.json(data);
	} catch (err) {
		res.status(500).json({ ok: false, error: err.message });
	}
});

/*
|--------------------------------------------------------------------------
| CUSTOM TITLES
|--------------------------------------------------------------------------
*/

app.post("/backup/custom-titles", async (req, res) => {
	if (!isAuthorized(req, res)) return;

	try {
		const sourceGame = req.body.sourceGame || "Unknown";
		const rows = Array.isArray(req.body.data) ? req.body.data : [];

		const payload = rows
			.map(row => ({
				user_id: Number(row.userId),
				title_data: row.titleData || {},
				source_game: sourceGame,
				updated_at: new Date().toISOString()
			}))
			.filter(row => row.user_id > 0);

		if (payload.length === 0) {
			return res.json({ ok: true, imported: 0 });
		}

		const { error } = await supabase
			.from("custom_titles")
			.upsert(payload, { onConflict: "user_id" });

		if (error) return res.status(500).json({ ok: false, error: error.message });

		res.json({ ok: true, imported: payload.length });
	} catch (err) {
		res.status(500).json({ ok: false, error: err.message });
	}
});

app.get("/custom-titles/all", async (req, res) => {
	if (!isAuthorized(req, res)) return;

	try {
		const data = await getAllRows("custom_titles", "updated_at", false);
		res.json(data);
	} catch (err) {
		res.status(500).json({ ok: false, error: err.message });
	}
});

/*
|--------------------------------------------------------------------------
| START SERVER
|--------------------------------------------------------------------------
*/

app.listen(PORT, () => {
	console.log(`XOCIETY Backup API running on port ${PORT}`);
});
