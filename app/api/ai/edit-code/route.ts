import { NextRequest, NextResponse } from "next/server";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";

async function editWithGemini(instruction: string, currentCode: string, fileName: string) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: `You are an expert web developer. Edit the following ${fileName} file based on this instruction: "${instruction}"

Current code:
${currentCode}

Return ONLY the complete, updated code for ${fileName}. Do not include any explanations, markdown formatting, or additional text. Just return the raw code that should replace the current content.`
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 8192,
        },
      }),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Gemini API error: ${error}`);
  }

  const data = await response.json();
  const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
  
  if (!content) {
    throw new Error("No content generated from Gemini");
  }

  // Clean up the response - remove markdown code blocks if present
  let cleanedCode = content;
  if (content.includes("```")) {
    const codeMatch = content.match(/```[\s\S]*?```/);
    if (codeMatch) {
      cleanedCode = codeMatch[0].replace(/```[a-z]*\n?/, "").replace(/```$/, "");
    }
  }

  return cleanedCode.trim();
}

export async function POST(request: NextRequest) {
  try {
    const { instruction, currentCode, fileName } = await request.json();

    if (!instruction || typeof instruction !== "string") {
      return NextResponse.json(
        { error: "Instruction is required" },
        { status: 400 }
      );
    }

    if (!currentCode || typeof currentCode !== "string") {
      return NextResponse.json(
        { error: "Current code is required" },
        { status: 400 }
      );
    }

    if (!fileName || typeof fileName !== "string") {
      return NextResponse.json(
        { error: "File name is required" },
        { status: 400 }
      );
    }

    const editedCode = await editWithGemini(instruction, currentCode, fileName);

    return NextResponse.json({ editedCode });
  } catch (error: any) {
    console.error("Error editing code:", error);
    return NextResponse.json(
      { error: error.message || "Failed to edit code" },
      { status: 500 }
    );
  }
}
