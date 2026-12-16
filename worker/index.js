const allowedOrigins = new Set([
  "https://srivatsavprayaga.github.io",
  "http://localhost:5173",
]);

function cors(origin) {
  const approved = allowedOrigins.has(origin) ? origin : "null";
  return {
    "Access-Control-Allow-Origin": approved,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...cors(origin), "Content-Type": "application/json; charset=utf-8" },
  });
}

async function bytesToBase64(value) {
  if (typeof value === "string") return value.replace(/^data:image\/[^;]+;base64,/, "");
  let bytes;
  if (value instanceof ReadableStream) bytes = new Uint8Array(await new Response(value).arrayBuffer());
  else if (value?.image) return bytesToBase64(value.image);
  else if (value instanceof Uint8Array) bytes = value;
  else if (ArrayBuffer.isView(value)) bytes = new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  else if (value instanceof ArrayBuffer) bytes = new Uint8Array(value);
  else throw new Error("The image model returned an unsupported result.");
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  return btoa(binary);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
    if (new URL(request.url).pathname !== "/design" || request.method !== "POST") return json({ error: "Not found." }, 404, origin);
    if (!allowedOrigins.has(origin)) return json({ error: "This site is not allowed to use the design service." }, 403, origin);

    try {
      const input = await request.json();
      const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(input.image || "");
      if (!match) return json({ error: "Upload a JPG, PNG, or WebP image." }, 400, origin);
      if (match[2].length > 8 * 1024 * 1024) return json({ error: "Please use an image smaller than 6 MB." }, 413, origin);

      const style = String(input.style || "Warm modern").slice(0, 80);
      const notes = String(input.notes || "").slice(0, 500);
      const prompt = "Restyle this real interior room photo in a " + style + " interior design style. " +
        "Preserve the room's camera angle, walls, windows, doors, and overall architecture. " +
        (notes ? "Design direction: " + notes + ". " : "") +
        "Create a photorealistic interior design concept with cohesive materials, lighting, and furnishings.";

      const binary = atob(match[2]);
      const imageBytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) imageBytes[i] = binary.charCodeAt(i);
      const form = new FormData();
      form.set("prompt", prompt);
      form.set("input_image_0", new Blob([imageBytes], { type: match[1] }), "room." + match[1].split("/")[1]);
      form.set("width", "1024");
      form.set("height", "768");
      form.set("guidance", "4");

      const serialized = new Response(form);
      const result = await env.AI.run("@cf/black-forest-labs/flux-2-klein-4b", {
        multipart: { body: serialized.body, contentType: serialized.headers.get("content-type") },
      });
      const image = await bytesToBase64(result);
      return json({ image }, 200, origin);
    } catch (error) {
      return json({ error: error?.message || "Image generation failed. Please try again." }, 500, origin);
    }
  },
};
