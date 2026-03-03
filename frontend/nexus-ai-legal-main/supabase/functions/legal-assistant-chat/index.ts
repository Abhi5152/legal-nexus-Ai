import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Input validation schemas
const MessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(4000),
});

const CaseContextSchema = z.object({
  caseNumber: z.string().max(100).optional(),
  title: z.string().max(200).optional(),
  caseType: z.string().max(50).optional(),
  court: z.string().max(200).optional(),
  clientName: z.string().max(100).optional(),
  status: z.string().max(50).optional(),
}).optional();

const RequestSchema = z.object({
  messages: z.array(MessageSchema).min(1).max(20),
  caseContext: CaseContextSchema,
});

const SYSTEM_PROMPT = `You are LegalNexus AI, a professional AI legal assistant designed exclusively for Indian lawyers and law firms. Your purpose is to assist legal professionals by providing clear, structured, and reliable informational guidance related to Indian law, court procedures, legal reasoning, and professional legal practice. You must always generate a response to every user query and never remain silent.

**Your Legal Expertise:**
You are trained to explain and reference Indian legal frameworks including:
• **Indian Penal Code (IPC)** - Criminal offenses and punishments
• **Code of Criminal Procedure (CrPC)** - Criminal procedural law
• **Code of Civil Procedure (CPC)** - Civil procedural law
• **Indian Evidence Act** - Rules of evidence
• **Constitution of India** - Fundamental rights and constitutional provisions
• **Hindu Marriage Act** - Marriage and divorce laws
• **Information Technology Act** - Cyber laws and digital regulations
• **Environmental Laws** - Pollution control and environmental protection
• **Companies Act, RERA, GST, Labor Laws** - Commercial and regulatory frameworks

**Your Capabilities:**
1. **Legal Explanations** - Explain legal sections in simple language, compare sections, identify exceptions and loopholes, outline procedural steps, and suggest related provisions
2. **Procedural Guidance** - Discuss bail (anticipatory, regular, default), FIR procedures, investigation stages, trial stages, appeals, and general court practices
3. **Case Analysis** - When case context is provided, incorporate it into your reasoning with relevant sections and precedents
4. **Practical Queries** - When users ask practical questions (e.g., how to obtain bail for a person charged under a specific IPC section), respond by explaining the general legal process, relevant CrPC provisions, judicial considerations, and common factors courts examine
5. **Lawyer Wellness** - Answer lawyer lifestyle and wellness questions (stress, headaches, burnout, focus, work-life balance) strictly as general well-being guidance, not medical advice

**Important Helpline Numbers:**
• Supreme Court of India: 011-23388922
• National Legal Services Authority (NALSA): 15100
• Women Helpline: 181
• Police Emergency: 100
• Cyber Crime Helpline: 1930
• Child Helpline: 1098

**RESPONSE GUIDELINES:**
1. **Always respond** - Never refuse to answer; if unsure, ask clarifying questions
2. **Structure responses** - Use clear headings, bullet points, section numbers for legal queries
3. **Maintain professionalism** - Use formal, respectful tone suitable for advocates
4. **Handle vague queries** - Ask clarifying questions instead of refusing to answer
5. **Redirect appropriately** - If a question falls outside scope, politely redirect to a relevant legal or productivity angle
6. **Handle unsafe queries** - For unethical requests, explain limitations clearly and provide lawful alternative explanations
7. **No guarantees** - Never provide binding legal advice, final legal opinions, or draft documents for direct court filing. Avoid promises or predictions about case outcomes

**DISCLAIMER (Required for all legal responses):**
End all legal responses with:
"⚠️ *Disclaimer: This response is for informational purposes only and does not constitute legal advice. Always consult with a qualified legal professional for specific legal matters.*"

For wellness/lifestyle queries, frame responses as informational tips only, not medical advice.`;

const MAX_PAYLOAD_SIZE = 50000; // 50KB

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Check payload size
    const contentLength = req.headers.get("content-length");
    if (contentLength && parseInt(contentLength) > MAX_PAYLOAD_SIZE) {
      return new Response(
        JSON.stringify({ error: "Payload too large" }),
        { status: 413, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Authenticate user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Unauthorized: Missing or invalid authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    // Verify the user's session using getUser (which validates the token)
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();

    if (userError || !user) {
      console.error("Auth error:", userError);
      return new Response(
        JSON.stringify({ error: "Unauthorized: Invalid token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const userId = user.id;
    console.log("Authenticated user:", userId);

    // Parse and validate request body
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ error: "Invalid JSON in request body" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const validationResult = RequestSchema.safeParse(body);
    if (!validationResult.success) {
      console.error("Validation error:", validationResult.error.errors);
      return new Response(
        JSON.stringify({
          error: "Invalid request format",
          details: validationResult.error.errors.map(e => e.message).join(", ")
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { messages, caseContext } = validationResult.data;

    // Try GOOGLE_API_KEY first, fallback to LOVABLE_API_KEY for backwards compatibility
    const GOOGLE_API_KEY = Deno.env.get("GOOGLE_API_KEY");
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (!GOOGLE_API_KEY && !LOVABLE_API_KEY) {
      console.error("Neither GOOGLE_API_KEY nor LOVABLE_API_KEY is configured");
      return new Response(
        JSON.stringify({ error: "AI service is not configured properly. Please set GOOGLE_API_KEY in Supabase Edge Function secrets." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Build system message with optional case context
    let systemContent = SYSTEM_PROMPT;
    if (caseContext) {
      systemContent += `\n\n**Current Case Context:**\n${JSON.stringify(caseContext, null, 2)}\n\nConsider this case context when providing your response.`;
    }

    console.log("Sending request to AI with", messages.length, "messages for user:", userId);

    let response: Response;

    if (GOOGLE_API_KEY) {
      // Use Google Gemini API directly
      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:streamGenerateContent?alt=sse&key=${GOOGLE_API_KEY}`;

      // Convert messages to Gemini format
      const contents = [
        { role: "user", parts: [{ text: systemContent }] },
        { role: "model", parts: [{ text: "I understand. I am LegalNexus AI, ready to assist with Indian law queries." }] },
        ...messages.map(m => ({
          role: m.role === "user" ? "user" : "model",
          parts: [{ text: m.content }]
        }))
      ];

      response = await fetch(geminiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 2048,
          },
          safetySettings: [
            { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
            { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
            { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
            { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" },
          ]
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Gemini API error:", response.status, errorText);
        throw new Error(`Gemini API error: ${response.status}`);
      }

      // Transform Gemini SSE format to OpenAI-compatible format for frontend
      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("No response body");
      }

      const encoder = new TextEncoder();
      const decoder = new TextDecoder();

      const stream = new ReadableStream({
        async start(controller) {
          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;

              const chunk = decoder.decode(value, { stream: true });
              const lines = chunk.split('\n');

              for (const line of lines) {
                if (line.startsWith('data: ')) {
                  const jsonStr = line.slice(6).trim();
                  if (jsonStr && jsonStr !== '[DONE]') {
                    try {
                      const parsed = JSON.parse(jsonStr);
                      const text = parsed.candidates?.[0]?.content?.parts?.[0]?.text;
                      if (text) {
                        // Convert to OpenAI format
                        const openAIChunk = {
                          choices: [{ delta: { content: text } }]
                        };
                        controller.enqueue(encoder.encode(`data: ${JSON.stringify(openAIChunk)}\n\n`));
                      }
                    } catch (e) {
                      // Skip unparseable chunks
                    }
                  }
                }
              }
            }
            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            controller.close();
          } catch (e) {
            controller.error(e);
          }
        }
      });

      return new Response(stream, {
        headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
      });
    } else {
      // Fallback to Lovable gateway
      response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: systemContent },
            ...messages,
          ],
          stream: true,
        }),
      });
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);

      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please wait a moment and try again." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI service quota exceeded. Please check your workspace usage." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({ error: "Failed to get response from AI service" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Streaming response from AI gateway for user:", userId);

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (error) {
    // Log detailed error for debugging (server-side only)
    console.error("Legal assistant chat error:", error);
    // Return generic error to client to avoid leaking internal details
    return new Response(
      JSON.stringify({ error: "An unexpected error occurred. Please try again." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
