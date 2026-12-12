const GAS_WEBAPP_URL =
  process.env.GAS_WEBAPP_URL ||
  process.env.APPS_SCRIPT_API_URL ||
  "https://script.google.com/macros/s/AKfycbxvwpd61tWIBlpBdiH5uAkxDcHYvhoV4vknZVPNeS7tMZ0eLrP_XsJqZb5Uqkj4dpLN/exec";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    return res.status(200).end();
  }

  if (!GAS_WEBAPP_URL || GAS_WEBAPP_URL.includes("YOUR_DEPLOYMENT_ID")) {
    return res.status(500).json({
      success: false,
      ok: false,
      message: "Chưa cấu hình GAS_WEBAPP_URL trong api/spo.js hoặc biến môi trường Vercel."
    });
  }

  try {
    let targetUrl = GAS_WEBAPP_URL;
    const fetchOptions = {
      method: req.method,
      redirect: "follow"
    };

    if (req.method === "GET") {
      const urlObj = new URL(GAS_WEBAPP_URL);
      const query = req.query || {};
      Object.keys(query).forEach((key) => {
        if (query[key] !== undefined && query[key] !== null) {
          urlObj.searchParams.set(key, String(query[key]));
        }
      });
      targetUrl = urlObj.toString();
    } else if (req.method === "POST") {
      const bodyPayload =
        typeof req.body === "string" ? req.body : JSON.stringify(req.body || {});
      fetchOptions.headers = {
        "Content-Type": "text/plain;charset=utf-8"
      };
      fetchOptions.body = bodyPayload;
    } else {
      return res.status(405).json({
        success: false,
        ok: false,
        message: "Method không được hỗ trợ."
      });
    }

    const gasResponse = await fetch(targetUrl, fetchOptions);
    const rawText = await gasResponse.text();

    try {
      const jsonData = JSON.parse(rawText);
      return res.status(200).json(jsonData);
    } catch (_parseErr) {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      return res.status(gasResponse.status || 200).send(rawText);
    }
  } catch (err) {
    return res.status(502).json({
      success: false,
      ok: false,
      message: "Lỗi kết nối tới Google Apps Script: " + (err && err.message ? err.message : String(err))
    });
  }
}
