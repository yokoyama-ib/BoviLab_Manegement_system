/**
 * BoviPlatform Prototype Worker
 * - /api/* : Backend API backed by Cloudflare D1
 * - Others : Static assets served via env.ASSETS
 */

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function safeEqual(a, b) {
  const enc = new TextEncoder();
  const bufA = enc.encode(a);
  const bufB = enc.encode(b);
  if (bufA.length !== bufB.length) return false;
  let diff = 0;
  for (let i = 0; i < bufA.length; i++) {
    diff |= bufA[i] ^ bufB[i];
  }
  return diff === 0;
}

function checkBasicAuth(request, env) {
  const expectedUser = env.BASIC_AUTH_USER;
  const expectedPass = env.BASIC_AUTH_PASS;
  if (!expectedUser || !expectedPass) {
    return null; // Skip auth when secrets are not configured (e.g. local dev)
  }

  const auth = request.headers.get("Authorization") || "";
  if (!auth.startsWith("Basic ")) {
    return new Response("Authentication required", {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="BoviLab Platform Prototype"' },
    });
  }

  let decoded = "";
  try {
    decoded = atob(auth.slice(6).trim());
  } catch {
    return new Response("Invalid authentication header", {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="BoviLab Platform Prototype"' },
    });
  }

  const colonIdx = decoded.indexOf(":");
  if (colonIdx === -1) {
    return new Response("Unauthorized", {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="BoviLab Platform Prototype"' },
    });
  }

  const user = decoded.slice(0, colonIdx);
  const pass = decoded.slice(colonIdx + 1);
  if (!safeEqual(user, expectedUser) || !safeEqual(pass, expectedPass)) {
    return new Response("Unauthorized", {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="BoviLab Platform Prototype"' },
    });
  }
  return null;
}

export default {
  async fetch(request, env) {
    const authError = checkBasicAuth(request, env);
    if (authError) return authError;

    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === "/api/health" && request.method === "GET") {
      try {
        const row = await env.DB.prepare("SELECT 1 AS ok").first();
        return jsonResponse({
          ok: true,
          db: row?.ok === 1 ? "connected" : "unknown",
          timestamp: new Date().toISOString(),
        });
      } catch (err) {
        return jsonResponse({ ok: false, error: err.message }, 500);
      }
    }

    if (pathname === "/api/devices") {
      if (request.method === "GET") {
        const { results } = await env.DB.prepare(
          "SELECT id, sn, lot, channel, org_name, status, system, created_at FROM devices ORDER BY id DESC"
        ).all();
        return jsonResponse({ devices: results });
      }
      if (request.method === "POST") {
        let body;
        try {
          body = await request.json();
        } catch {
          return jsonResponse({ error: "Invalid JSON body" }, 400);
        }
        const items = Array.isArray(body?.devices) ? body.devices : [body];
        if (items.length === 0 || !items.every((x) => x && x.sn)) {
          return jsonResponse({ error: "sn is required" }, 400);
        }
        try {
          const stmt = env.DB.prepare(
            "INSERT OR IGNORE INTO devices (sn, lot, channel, org_name, status, system) VALUES (?, ?, ?, ?, ?, ?)"
          );
          const batch = items.map((item) =>
            stmt.bind(
              String(item.sn).trim(),
              String(item.lot || "1st"),
              String(item.channel || "Direct"),
              String(item.org_name || "Unregistered"),
              String(item.status || "Active"),
              String(item.system || "BoviData")
            )
          );
          const res = await env.DB.batch(batch);
          return jsonResponse({ ok: true, count: res.length }, 201);
        } catch (err) {
          return jsonResponse({ error: err.message }, 500);
        }
      }
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    if (pathname === "/api/requests") {
      if (request.method === "GET") {
        const { results } = await env.DB.prepare(
          "SELECT id, email, request_type, status, created_at FROM account_requests ORDER BY id DESC"
        ).all();
        return jsonResponse({ requests: results });
      }
      if (request.method === "POST") {
        let body;
        try {
          body = await request.json();
        } catch {
          return jsonResponse({ error: "Invalid JSON body" }, 400);
        }
        if (!body?.email || !body?.request_type) {
          return jsonResponse({ error: "email and request_type are required" }, 400);
        }
        const info = await env.DB.prepare(
          "INSERT INTO account_requests (email, request_type) VALUES (?, ?)"
        )
          .bind(String(body.email).trim(), String(body.request_type).trim())
          .run();
        return jsonResponse({ ok: true, id: info.meta?.last_row_id ?? null }, 201);
      }
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    if (pathname === "/api/portal-records" && request.method === "GET") {
      const farmId = url.searchParams.get("farm_id");
      const slide = url.searchParams.get("slide");
      const status = url.searchParams.get("status");
      const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || 500), 1), 5000);
      const offset = Math.max(Number(url.searchParams.get("offset") || 0), 0);

      const where = [];
      const params = [];
      if (farmId) {
        where.push("farm_id = ?");
        params.push(farmId);
      }
      if (slide) {
        where.push("slide = ?");
        params.push(slide);
      }
      if (status) {
        where.push("status = ?");
        params.push(status);
      }
      const whereClause = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

      const countRow = await env.DB.prepare(
        `SELECT COUNT(*) AS total FROM portal_records ${whereClause}`
      )
        .bind(...params)
        .first();

      const { results } = await env.DB.prepare(
        `SELECT raw_id, datetime, farm_id, cow_id, slide, dim, woa, parity, sample_id, values_json, status FROM portal_records ${whereClause} ORDER BY datetime DESC, raw_id DESC LIMIT ? OFFSET ?`
      )
        .bind(...params, limit, offset)
        .all();

      const records = results.map((r) => ({
        raw_id: r.raw_id,
        datetime: r.datetime,
        farm_id: r.farm_id,
        cow_id: r.cow_id,
        slide: r.slide,
        dim: r.dim,
        woa: r.woa,
        parity: r.parity,
        sample_id: r.sample_id,
        values: JSON.parse(r.values_json || "{}"),
        status: r.status,
      }));

      return jsonResponse({ total: countRow?.total ?? records.length, records });
    }

    const portalMatch = pathname.match(/^\/api\/portal-records\/(\d+)$/);
    if (portalMatch && request.method === "PATCH") {
      const rawId = Number(portalMatch[1]);
      let body;
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ error: "Invalid JSON body" }, 400);
      }
      const fields = [];
      const params = [];
      for (const key of ["dim", "woa", "parity", "status"]) {
        if (Object.prototype.hasOwnProperty.call(body, key)) {
          fields.push(`${key} = ?`);
          params.push(body[key]);
        }
      }
      if (fields.length === 0) {
        return jsonResponse({ error: "No updatable fields provided" }, 400);
      }
      params.push(rawId);
      const info = await env.DB.prepare(
        `UPDATE portal_records SET ${fields.join(", ")} WHERE raw_id = ?`
      )
        .bind(...params)
        .run();
      return jsonResponse({ ok: true, changes: info.meta?.changes ?? 0 });
    }

    return env.ASSETS.fetch(request);
  },
};
