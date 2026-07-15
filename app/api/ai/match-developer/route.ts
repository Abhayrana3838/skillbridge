import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { ok, err } from "@/lib/utils";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req: NextRequest) {
  try {
    const { prompt, aiCode } = await req.json();

    if (!prompt) {
      return err("Prompt is required", 400);
    }

    if (!process.env.OPENAI_API_KEY) {
      return err("OpenAI API key is not configured", 500);
    }

    // Mock developer database - in production, this would query your actual database
    const mockDevelopers = [
      {
        id: 1,
        name: "Alex Chen",
        skills: ["React", "Next.js", "TypeScript", "Tailwind CSS"],
        experience: "5 years",
        rating: 4.9,
        reviews: 127,
        hourlyRate: 75,
        specialties: ["Frontend", "Full Stack", "AI Integration"],
        bio: "Specialist in modern web frameworks and AI-powered applications. I excel at turning AI-generated prototypes into production-ready applications.",
      },
      {
        id: 2,
        name: "Sarah Miller",
        skills: ["Node.js", "Python", "PostgreSQL", "REST APIs"],
        experience: "7 years",
        rating: 4.8,
        reviews: 89,
        hourlyRate: 85,
        specialties: ["Backend", "API Design", "Database Architecture"],
        bio: "Backend expert with strong focus on scalable architecture and performance optimization. Great at adding robust backend systems to frontend prototypes.",
      },
      {
        id: 3,
        name: "James Wilson",
        skills: ["React", "Vue", "Angular", "UI/UX"],
        experience: "4 years",
        rating: 4.7,
        reviews: 56,
        hourlyRate: 65,
        specialties: [" Frontend", "UI/UX", "Responsive Design"],
        bio: "Frontend developer with a keen eye for design. I specialize in polishing AI-generated designs and ensuring pixel-perfect implementation.",
      },
      {
        id: 4,
        name: "Emily Rodriguez",
        skills: ["Full Stack", "DevOps", "AWS", "Docker"],
        experience: "6 years",
        rating: 4.9,
        reviews: 102,
        hourlyRate: 95,
        specialties: ["Full Stack", "DevOps", "Deployment"],
        bio: "Full-stack developer with DevOps expertise. I can take your AI-generated code from prototype to deployed production application.",
      },
      {
        id: 5,
        name: "Michael Brown",
        skills: ["Next.js", "Stripe", "E-commerce", "SEO"],
        experience: "5 years",
        rating: 4.6,
        reviews: 73,
        hourlyRate: 70,
        specialties: ["E-commerce", "Payment Integration", "SEO"],
        bio: "E-commerce specialist with experience in payment systems and online stores. Perfect for turning landing pages into full shopping experiences.",
      },
    ];

    const systemPrompt = `You are an expert technical recruiter who matches clients with the perfect web developers.

Given a client's project description and optionally AI-generated code, analyze the requirements and rank the available developers based on:
1. Skill match (how well their skills align with project needs)
2. Experience relevance
3. Specialization fit
4. Rating and reviews
5. Value for money

Provide a detailed explanation for each match explaining WHY they are a good fit.

Return a JSON response with:
{
  "matches": [
    {
      "developerId": number,
      "matchScore": number (0-100),
      "reasoning": "detailed explanation",
      "recommendedFocus": "specific areas they should work on"
    }
  ]
}`;

    const developerContext = mockDevelopers
      .map((dev) => `- ${dev.name}: Skills: ${dev.skills.join(", ")}, Specialties: ${dev.specialties.join(", ")}, Experience: ${dev.experience}, Rate: $${dev.hourlyRate}/hr`)
      .join("\n");

    const userPrompt = `Project Description: ${prompt}
${aiCode ? "AI-generated code is available as a starting point." : ""}

Available Developers:
${developerContext}

Rank these developers for this project and explain your reasoning.`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.7,
      max_tokens: 2000,
      response_format: { type: "json_object" },
    });

    const response = completion.choices[0]?.message?.content || "";

    if (!response) {
      return err("Failed to generate developer matches", 500);
    }

    const matches = JSON.parse(response);

    // Enrich matches with full developer data
    const enrichedMatches = matches.matches.map((match: any) => {
      const developer = mockDevelopers.find((d) => d.id === match.developerId);
      return {
        ...developer,
        matchScore: match.matchScore,
        reasoning: match.reasoning,
        recommendedFocus: match.recommendedFocus,
      };
    });

    return ok({ matches: enrichedMatches });
  } catch (error: any) {
    console.error("AI matching error:", error);
    return err(error.message || "Failed to match developers", 500);
  }
}
