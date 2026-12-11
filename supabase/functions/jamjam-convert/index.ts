import { serve } from "https://deno.land/std@0.224.0/http/server.ts"

const JAM_API = "https://jam-jam.org/api/v1"
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  })
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders })
  if (req.method !== "POST") return json({ error: "Use POST." }, 405)

  const apiKey = Deno.env.get("JAM_JAM_API_KEY")
  if (!apiKey) return json({ error: "Jam Jam API key is not configured in Supabase." }, 500)

  try {
    const body = await req.json()
    const action = body.action
    const headers = { Authorization: `Bearer ${apiKey}` }

    if (action === "submit") {
      // The browser sends the audio file as base64 so the Edge Function can
      // forward it without exposing the Jam Jam API key.
      const fileName = String(body.fileName || "audio-upload")
      const mimeType = String(body.mimeType || "application/octet-stream")
      const encoded = String(body.fileBase64 || "")
      if (!encoded) return json({ error: "No audio file was received." }, 400)
      const binary = atob(encoded)
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
      if (bytes.length > 25 * 1024 * 1024) return json({ error: "Please upload an audio file smaller than 25 MB." }, 413)

      const form = new FormData()
      form.append("file", new Blob([bytes], { type: mimeType }), fileName)
      form.append("output", "songbook")
      const response = await fetch(`${JAM_API}/jobs`, { method: "POST", headers, body: form })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) return json({ error: data.detail || data.title || data.message || "Jam Jam could not accept this audio.", provider: data }, response.status)
      return json({ job: data })
    }

    const jobId = String(body.jobId || "")
    // Treat the provider's job ID as opaque. Do not assume a fixed prefix;
    // Jam Jam may change the ID format while keeping the documented job routes.
    if (!jobId || jobId.length > 200 || !/^[A-Za-z0-9_-]+$/.test(jobId)) {
      return json({ error: "Missing or invalid conversion job ID.", receivedJobId: jobId || null }, 400)
    }

    if (action === "status") {
      const response = await fetch(`${JAM_API}/jobs/${encodeURIComponent(jobId)}`, { headers })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) return json({ error: data.detail || data.title || "Could not check conversion status.", provider: data }, response.status)
      return json({ job: data })
    }

    if (action === "result") {
      const response = await fetch(`${JAM_API}/jobs/${encodeURIComponent(jobId)}/result/songbook`, { headers })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) return json({ error: data.detail || data.title || "Could not retrieve the chord result.", provider: data }, response.status)
      return json({ songbook: data })
    }

    return json({ error: "Unknown action." }, 400)
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Unexpected server error." }, 500)
  }
})
