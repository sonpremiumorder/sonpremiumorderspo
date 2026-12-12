export default async function handler(req, res) {
  const gasUrl = process.env.GAS_WEBAPP_URL;
  if (!gasUrl) {
    return res.status(500).json({
      success: false,
      message: "Thiếu biến môi trường GAS_WEBAPP_URL trên Vercel"
    });
  }

  try {
    const isPost = req.method === "POST";
    const sourceData = isPost
      ? (typeof req.body === "string" ? Object.fromEntries(new URLSearchParams(req.body)) : (req.body || {}))
      : (req.query || {});

    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(sourceData)) {
      if (key !== "callback" && value !== undefined && value !== null) {
        params.append(key, String(value));
      }
    }

    const targetUrl = isPost ? gasUrl : `${gasUrl}?${params.toString()}`;
    const response = await fetch(targetUrl, isPost ? {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
      },
      body: params.toString(),
      redirect: "follow"
    } : {
      method: "GET",
      redirect: "follow"
    });

    const rawText = await response.text();
    const trimmed = rawText.trim();
    const jsonpMatch = trimmed.match(/^[a-zA-Z0-9_$.]+\(([\s\S]*)\);?$/);
    const jsonPayload = jsonpMatch ? jsonpMatch[1] : trimmed;

    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");

    try {
      const parsed = JSON.parse(jsonPayload);
      return res.status(200).json(parsed);
    } catch (parseErr) {
      return res.status(502).json({
        success: false,
        message: "Phản hồi từ Google Apps Script không phải JSON hợp lệ",
        detail: trimmed.slice(0, 300)
      });
    }
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message || "Lỗi kết nối tới Google Apps Script"
    });
  }
}
