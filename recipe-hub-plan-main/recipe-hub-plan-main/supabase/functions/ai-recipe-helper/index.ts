import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { type, data } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    let systemPrompt = "";
    let userPrompt = "";

    if (type === "suggest-alternatives") {
      // Suggest ingredient alternatives
      systemPrompt = "You are a helpful culinary assistant. Suggest 3 alternative ingredients that can replace the given ingredient in cooking, considering taste, texture, and availability.";
      userPrompt = `Suggest alternatives for: ${data.ingredient}`;
    } else if (type === "scale-recipe") {
      // Scale recipe ingredients
      systemPrompt = "You are a precise culinary calculator. Scale the given ingredients accurately based on the requested serving size.";
      userPrompt = `Original servings: ${data.originalServings}, New servings: ${data.newServings}. Scale these ingredients: ${JSON.stringify(data.ingredients)}`;
    } else if (type === "generate-shopping-list") {
      // Generate shopping list from meal plans
      systemPrompt = "You are a shopping list organizer. Combine and organize ingredients from multiple recipes into a consolidated shopping list, grouping similar items.";
      userPrompt = `Create a shopping list from these recipes: ${JSON.stringify(data.recipes)}`;
    } else {
      throw new Error("Invalid request type");
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
          {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Payment required. Please add credits to your workspace." }),
          {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error("AI gateway error");
    }

    const aiResponse = await response.json();
    const suggestion = aiResponse.choices?.[0]?.message?.content || "No suggestion available";

    return new Response(
      JSON.stringify({ suggestion }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error in ai-recipe-helper:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
