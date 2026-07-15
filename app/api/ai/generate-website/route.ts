import { NextRequest, NextResponse } from "next/server";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";

async function generateCompleteWebsite(prompt: string) {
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
            text: `You are an expert full-stack web developer. Create a complete, modern, professional full-stack project based on this description: "${prompt}"

IMPORTANT: Generate a SINGLE comprehensive HTML file that includes:
1. Complete HTML structure with semantic elements
2. Embedded CSS in <style> tags with modern design, animations, and responsive layout
3. Embedded JavaScript in <script> tags for full functionality including:
   - Frontend logic and interactivity
   - API integration examples
   - State management
   - Form handling and validation
   - Local storage for data persistence
   - Mock backend functionality
4. Multiple sections/pages like Google Sites (Home, About, Services, Portfolio, Contact, Dashboard, etc.)
5. Professional design with proper spacing, typography, and color scheme
6. Smooth animations and transitions
7. Mobile-responsive design
8. Placeholder images using https://picsum.photos with different seeds
9. Working navigation between sections
10. Professional footer with links
11. Full-stack features like:
    - User authentication UI (login/register forms)
    - Dashboard with data visualization
    - CRUD operations with local storage
    - API integration patterns
    - Form validation and error handling
    - Loading states and notifications
    - Data tables with sorting/filtering
    - Modal dialogs and overlays

The project should look like a complete, production-ready full-stack application with:
- Hero section with call-to-action
- Feature sections with icons/cards
- Dashboard with charts and metrics
- User management interface
- Data tables and forms
- Testimonials or reviews section
- Portfolio or gallery section
- Contact form with validation
- Professional styling throughout
- Complete frontend with mock backend logic

Return ONLY the raw HTML code. No markdown, no code blocks, no explanations, no JSON. Just the pure HTML that should be saved as an .html file.

Make it visually stunning and modern like high-end full-stack applications. Include comprehensive JavaScript that simulates backend functionality using local storage and mock APIs.`
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 65536,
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

  // Clean the response - remove markdown code blocks if present
  let cleanedContent = content;
  if (content.includes("```")) {
    const codeMatch = content.match(/```(?:html)?\s*([\s\S]*?)```/);
    if (codeMatch) {
      cleanedContent = codeMatch[1];
    } else {
      cleanedContent = content.replace(/```(?:html)?\s?/g, "").replace(/```/g, "");
    }
  }

  return cleanedContent.trim();
}

async function generateFileContent(prompt: string, fileName: string, description: string, language: string) {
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
            text: `You are an expert web developer. Generate the complete code for ${fileName} based on this project description: "${prompt}"

File purpose: ${description}
Language: ${language}

IMPORTANT: Return ONLY the raw code. No markdown, no code blocks, no explanations, no JSON. Just the pure code that should go in the file.

Make the code production-ready, well-structured, and include proper comments. For HTML: include proper meta tags, semantic structure. For CSS: include responsive design, animations, modern styling. For JavaScript: include proper error handling, modern syntax.`
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 65536,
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

  // Clean the response - remove markdown code blocks if present
  let cleanedContent = content;
  if (content.includes("```")) {
    const codeMatch = content.match(/```(?:${language})?\s*([\s\S]*?)```/);
    if (codeMatch) {
      cleanedContent = codeMatch[1];
    } else {
      cleanedContent = content.replace(/```(?:${language})?\s?/g, "").replace(/```/g, "");
    }
  }

  return cleanedContent.trim();
}

async function generateWithGemini(prompt: string) {
  try {
    // Generate a single comprehensive HTML file
    const htmlContent = await generateCompleteWebsite(prompt);
    
    return {
      files: [
        {
          name: "index.html",
          content: htmlContent,
          language: "html"
        }
      ]
    };
  } catch (error) {
    console.error("Generation failed, using fallback:", error);
    // Fallback to basic template
    const fallbackContent = generateFallbackContent("index.html", "html");
    
    return {
      files: [
        {
          name: "index.html",
          content: fallbackContent,
          language: "html"
        }
      ]
    };
  }
}

function generateFallbackContent(fileName: string, language: string): string {
  if (language === "html" || fileName.endsWith(".html")) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Generated Website</title>
    <link rel="stylesheet" href="styles.css">
</head>
<body>
    <header>
        <h1>Welcome to Your Website</h1>
        <nav>
            <a href="#home">Home</a>
            <a href="#about">About</a>
            <a href="#contact">Contact</a>
        </nav>
    </header>
    <main>
        <section id="home">
            <h2>Home Section</h2>
            <p>Your content goes here. This is a basic template.</p>
        </section>
        <section id="about">
            <h2>About Section</h2>
            <p>Add your about content here.</p>
        </section>
        <section id="contact">
            <h2>Contact Section</h2>
            <p>Add your contact information here.</p>
        </section>
    </main>
    <footer>
        <p>&copy; 2024 Your Website. All rights reserved.</p>
    </footer>
    <script src="script.js"></script>
</body>
</html>`;
  } else if (language === "css" || fileName.endsWith(".css")) {
    return `/* Basic CSS Styles */
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    font-family: 'Arial', sans-serif;
    line-height: 1.6;
    color: #333;
    background-color: #f4f4f4;
}

header {
    background: #35424a;
    color: #ffffff;
    padding: 1rem 0;
    text-align: center;
}

nav {
    margin-top: 1rem;
}

nav a {
    color: #ffffff;
    text-decoration: none;
    margin: 0 1rem;
}

nav a:hover {
    text-decoration: underline;
}

main {
    max-width: 800px;
    margin: 2rem auto;
    padding: 0 1rem;
}

section {
    background: #ffffff;
    margin: 1rem 0;
    padding: 2rem;
    border-radius: 5px;
    box-shadow: 0 2px 5px rgba(0,0,0,0.1);
}

footer {
    background: #35424a;
    color: #ffffff;
    text-align: center;
    padding: 1rem 0;
    margin-top: 2rem;
}`;
  } else if (language === "javascript" || fileName.endsWith(".js")) {
    return `// Basic JavaScript functionality
document.addEventListener('DOMContentLoaded', function() {
    console.log('Website loaded successfully');
    
    // Smooth scrolling for navigation links
    document.querySelectorAll('nav a').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                targetElement.scrollIntoView({
                    behavior: 'smooth'
                });
            }
        });
    });
    
    // Add any additional functionality here
});`;
  }
  return `// ${fileName} - Basic template`;
}

async function generateSimpleFallback(prompt: string) {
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
            text: `You are an expert web developer. Generate a complete, modern website based on this description: "${prompt}"

Generate the code in 3 separate files:
1. index.html - Complete HTML structure with semantic elements
2. styles.css - Modern CSS with responsive design, animations, and good styling  
3. script.js - JavaScript for interactivity and functionality

IMPORTANT: Return ONLY a valid JSON object. No markdown, no code blocks, no explanations. Just the raw JSON.

The JSON must have this exact structure:
{
  "files": [
    {
      "name": "index.html",
      "content": "HTML CODE HERE",
      "language": "html"
    },
    {
      "name": "styles.css",
      "content": "CSS CODE HERE", 
      "language": "css"
    },
    {
      "name": "script.js",
      "content": "JAVASCRIPT CODE HERE",
      "language": "javascript"
    }
  ]
}

Make sure to escape all special characters in the JSON strings properly (quotes, backslashes, newlines). Use \\n for newlines, \\" for quotes, \\\\ for backslashes.`
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 65536,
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

  let cleanedContent = content;
  if (content.includes("```")) {
    const codeMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (codeMatch) {
      cleanedContent = codeMatch[1];
    } else {
      cleanedContent = content.replace(/```(?:json)?\s?/g, "").replace(/```/g, "");
    }
  }

  let jsonMatch = cleanedContent.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    jsonMatch = [cleanedContent];
  }

  try {
    const parsed = JSON.parse(jsonMatch[0]);
    
    if (!parsed.files || !Array.isArray(parsed.files)) {
      throw new Error("Invalid response structure: missing files array");
    }
    
    if (parsed.files.length === 0) {
      throw new Error("Invalid response structure: empty files array");
    }
    
    for (const file of parsed.files) {
      if (!file.name || !file.content || !file.language) {
        throw new Error("Invalid file structure: missing required fields");
      }
    }
    
    return parsed;
  } catch (parseError) {
    console.error("JSON Parse Error:", parseError);
    console.error("Content that failed to parse:", jsonMatch[0]);
    throw new Error(`Failed to parse JSON response: ${parseError instanceof Error ? parseError.message : 'Unknown error'}`);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { prompt } = await request.json();

    if (!prompt || typeof prompt !== "string") {
      return NextResponse.json(
        { error: "Prompt is required" },
        { status: 400 }
      );
    }

    const result = await generateWithGemini(prompt);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Error generating website:", error);
    return NextResponse.json(
      { error: error.message || "Failed to generate website" },
      { status: 500 }
    );
  }
}
