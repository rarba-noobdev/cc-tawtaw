// src/routes/api/vision/+server.ts
import { AZURE_KEY } from "$env/static/private";
import type { RequestHandler } from "@sveltejs/kit";

const endpoint = "https://imageanalyzer-abrar.cognitiveservices.azure.com";
const key = AZURE_KEY as string | undefined;

export const POST: RequestHandler = async ({ request }) => {
  try {
    if (!key) {
      console.error("Missing AZURE_KEY env var");
      return new Response(JSON.stringify({ error: "Server misconfigured" }), { status: 500 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as Blob | null;
    const mode = (formData.get("mode") as string) || "analyze";

    if (!file) {
      return new Response(JSON.stringify({ error: "No file uploaded" }), { status: 400 });
    }

    // Convert file/blob to ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();

    // -------------------
    // OCR MODE (Read API)
    // -------------------
    if (mode === "ocr") {
      const url = `${endpoint}/vision/v3.2/read/analyze`;
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Ocp-Apim-Subscription-Key": key,
          "Content-Type": "application/octet-stream"
        },
        body: arrayBuffer
      });

      if (res.status !== 202) {
        const error = await res.text();
        console.error("Azure Read API error", res.status, error);
        return new Response(error, { status: res.status });
      }

      const operationLocation = res.headers.get("operation-location");
      if (!operationLocation) {
        return new Response(JSON.stringify({ error: "Missing operation-location" }), { status: 500 });
      }

      let result: any;
      for (let i = 0; i < 10; i++) {
        await new Promise(r => setTimeout(r, 1000)); // wait 1s between polls
        const poll = await fetch(operationLocation, {
          headers: { "Ocp-Apim-Subscription-Key": key }
        });
        result = await poll.json();
        if (result.status === "succeeded") break;
      }

      if (result.status !== "succeeded") {
        return new Response(
          JSON.stringify({ error: "OCR timeout", status: result.status }),
          { status: 504 }
        );
      }

      // Normalize result
      const normalizeOCR = (data: any) => {
        const readResults = data.analyzeResult?.readResults || [];
        const regions = readResults.map((page: any) => {
          const lines = (page.lines || []).map((line: any) => {
            const words = (line.words || []).map((w: any) => ({ text: w.text }));
            return { words, boundingBox: line.boundingBox || [] };
          });
          return { lines };
        });
        return { regions };
      };

      return new Response(JSON.stringify(normalizeOCR(result)), { status: 200 });
    }

    // -------------------
    // DEFAULT: ANALYZE MODE
    // -------------------
    const visualFeatures = encodeURIComponent(
      "Categories,Description,Color,Tags,Objects,ImageType"
    );
    const url = `${endpoint}/vision/v3.2/analyze?visualFeatures=${visualFeatures}&language=en`;

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": key,
        "Content-Type": "application/octet-stream"
      },
      body: arrayBuffer
    });

    const data = await res.json();
    return new Response(JSON.stringify(data), { status: res.status });
  } catch (err: any) {
    console.error("Vision API error:", err);
    return new Response(JSON.stringify({ error: err?.message || "Server error" }), { status: 500 });
  }
};
