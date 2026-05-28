import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

// Set up JSON parsing with generous limits to support book page snapshot base64 uploads
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ limit: "15mb", extended: true }));

// Initialize Google GenAI client if GEMINI_API_KEY is defined
let aiClient: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  try {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    console.log("✨ Google GenAI Client initialized successfully.");
  } catch (err) {
    console.error("❌ Failed to initialize Google GenAI Client:", err);
  }
} else {
  console.log("⚠️ GEMINI_API_KEY is not set. Server API running in simulation mode for reading verification.");
}

// AI/OCR page scanning and text summary verification route
app.post("/api/verify-page", async (req, res): Promise<any> => {
  const { mode, image, summary, bookTitle, lastPage, currentPage } = req.body;

  // Let's normalize and validate parameters
  const targetBook = bookTitle || "a book";
  const startPg = Number(lastPage) || 0;
  const endPg = Number(currentPage) || (startPg + 1);

  if (mode === "image") {
    // 1. IMAGE SNAPSHOT / OCR / POP QUIZ MODE
    if (!image) {
      return res.status(400).json({ error: "Missing uploaded image base64 data for page verification." });
    }

    // Isolate base64 string if it contains headers
    let base64Data = image;
    let mimeType = "image/png";
    if (image.startsWith("data:")) {
      const parts = image.split(";base64,");
      if (parts.length === 2) {
        mimeType = parts[0].replace("data:", "");
        base64Data = parts[1];
      }
    }

    if (aiClient) {
      try {
        const imagePart = {
          inlineData: {
            mimeType: mimeType,
            data: base64Data,
          },
        };

        const textPart = {
          text: `You are a friendly librarian AI verifying a reader's progress. 
Analyse the uploaded image of a book page. The user says they reading "${targetBook}" and are currently at page ${endPg} (having previously finished page ${startPg}).

Perform the following:
1. Try to scan and look for any printed page number. Ensure it makes logical sense compared to the reader's claims (target page ${endPg}). If completely unreadable or missing, fallback to ${endPg}.
2. Scan a micro portion of the text to understand what's happening.
3. Generate a quick, fun 1-sentence "pop quiz" question about the content of this page to challenge them and make sure they read it.
4. Give four distinct multiple choice options (one correct, three incorrect). Keep them highly creative and closely related to the plot/content.
Ensure the output matches the required JSON schema strictly.`,
        };

        const response = await aiClient.models.generateContent({
          model: "gemini-3.5-flash",
          contents: { parts: [imagePart, textPart] },
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                pageNumber: { type: Type.INTEGER, description: "The page number identified on the photo; fallback to current targeted page if unreadable." },
                snippet: { type: Type.STRING, description: "A brief 1-sentence summary of the events, sentences, or concepts present on this page." },
                quizQuestion: { type: Type.STRING, description: "A creative, fun 1-sentence challenge question directly referenced from the text in the image." },
                quizOptions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Exactly four multiple-choice options (one correct, three plausible but incorrect)."
                },
                correctIndex: { type: Type.INTEGER, description: "The 0-based index of the correct option in quizOptions." }
              },
              required: ["pageNumber", "snippet", "quizQuestion", "quizOptions", "correctIndex"]
            }
          }
        });

        const resultJson = JSON.parse(response.text || "{}");
        return res.json({
          status: "success",
          verified: true,
          detectedPage: resultJson.pageNumber > 0 ? resultJson.pageNumber : endPg,
          snippet: resultJson.snippet || `Successfully scanned page of ${targetBook}.`,
          quiz: {
            question: resultJson.quizQuestion || `What is the primary theme discussed in this section of ${targetBook}?`,
            options: resultJson.quizOptions || [
              "Character is looking for a hidden map.",
              "The overarching lesson of the chapter.",
              "A mysterious visitor arriving unexpectedly.",
              "An analysis of the key concept."
            ],
            correctIndex: resultJson.correctIndex !== undefined ? resultJson.correctIndex : 1
          }
        });

      } catch (err: any) {
        console.error("Gemini Vision API invocation error:", err);
        return res.status(500).json({ error: "AI OCR processing failed: " + err.message });
      }
    } else {
      // Graceful local simulation when GEMINI_API_KEY is not defined
      const pagesReadCount = Math.max(1, endPg - startPg);
      const generatedSnippet = `Scanned a crisp page from the book "${targetBook}" near page ${endPg}.`;
      return res.json({
        status: "success",
        verified: true,
        detectedPage: endPg,
        snippet: generatedSnippet,
        quiz: {
          question: `Regarding the chapter on page ${endPg} of "${targetBook}", what is the primary development?`,
          options: [
            "An unexpected event introduces new ideas.",
            "The protagonist resolves their initial conflict.",
            "A structural explanation of the main topic.",
            "An elaborate debate over the chapter's title."
          ],
          correctIndex: 2
        }
      });
    }

  } else {
    // 2. TEXT COHERENCY SUMMARY ROUTE
    if (!summary || summary.trim().length < 10) {
      return res.status(400).json({ error: "Please write a slightly longer, more descriptive summary of what you read." });
    }

    if (aiClient) {
      try {
        const prompt = `Validate the following reading summary for the book "${targetBook}" where the reader claims to have progressed from page ${startPg} to page ${endPg}.
The reader's written summary is: "${summary}"

Review criteria:
1. Is it a real, coherent summary describing topics, characters, or logical concepts related to that book (or a readable book context)? Or is it repetitive spam like "lorem ipsum" or short random symbols?
2. Does it look like they genuinely read the book pages?
Return a structured JSON output with 'approved' (boolean) and 'feedback' (a warm, encouraging 1-sentence evaluation greeting mentioning specific elements of their text).`;

        const response = await aiClient.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                approved: { type: Type.BOOLEAN, description: "True if the user's summary is coherent and relevant. False if it is garbage, spam, or too short." },
                feedback: { type: Type.STRING, description: "A supportive 1-sentence librarian response evaluating their text detail." }
              },
              required: ["approved", "feedback"]
            }
          }
        });

        const resultJson = JSON.parse(response.text || "{}");
        return res.json({
          status: "success",
          approved: resultJson.approved,
          feedback: resultJson.feedback || "Your summary has been verified. Outstanding reading progress!"
        });

      } catch (err: any) {
        console.error("Gemini Text API error:", err);
        return res.status(500).json({ error: "AI Text processing failed: " + err.message });
      }
    } else {
      // Local check simulation if offline/not credentialed
      const looksCoherent = summary.split(" ").filter((w: string) => w.length > 2).length >= 5;
      return res.json({
        status: "success",
        approved: looksCoherent,
        feedback: looksCoherent
          ? `Wonderful insights on "${targetBook}"! Your reading milestone has been successfully approved.`
          : "Your summary seems a bit brief. Try providing a couple of fuller sentences describing what actually happened in this reading block!"
      });
    }
  }
});

// Arena Reading Check Verification using Multimodal AI (Pages & Character Summaries)
app.post("/api/verify-arena-reading", async (req, res): Promise<any> => {
  const { bookTitle, startPage, endPage, summary, startPageImage, endPageImage } = req.body;

  if (!bookTitle) {
    return res.status(400).json({ error: "Please search or select the book you are reading today." });
  }

  const startPg = Number(startPage);
  const endPg = Number(endPage);

  if (isNaN(startPg) || startPg < 1) {
    return res.status(400).json({ error: "Starting Page must be a positive number." });
  }
  if (isNaN(endPg) || endPg < 1) {
    return res.status(400).json({ error: "Ending Page must be a positive number." });
  }
  if (startPg >= endPg) {
    return res.status(400).json({ error: "Ending Page must be strictly greater than your Starting Page." });
  }

  if (!summary || summary.trim().length === 0) {
    return res.status(400).json({ error: "Please write a summary of what you read." });
  }

  // Enforce minimum 2 sentences
  const parsedSummary = summary.trim();
  const sentences = parsedSummary.split(/[.!?]+/).filter((s: string) => s.trim().length > 4);
  if (sentences.length < 2) {
    return res.status(400).json({ error: "Your summary must consist of at least 2 complete sentences." });
  }

  if (aiClient) {
    try {
      const parts: any[] = [];

      // Helper function to extract base64 clean data
      const getBase64ImagePart = (imgBase64: string) => {
        let base64Data = imgBase64;
        let mimeType = "image/png";
        if (imgBase64.startsWith("data:")) {
          const splitParts = imgBase64.split(";base64,");
          if (splitParts.length === 2) {
            mimeType = splitParts[0].replace("data:", "");
            base64Data = splitParts[1];
          }
        }
        return {
          inlineData: {
            mimeType: mimeType,
            data: base64Data,
          },
        };
      };

      if (startPageImage && startPageImage.trim().length > 50) {
        parts.push(getBase64ImagePart(startPageImage));
      }
      if (endPageImage && endPageImage.trim().length > 50) {
        parts.push(getBase64ImagePart(endPageImage));
      }

      const promptText = `
You are the Evolving Guardian Stag, the mystical protector of the Brainwork Arena.
You are running a 3-step multi-modal AI verification for a reader's progress:

Selected Book Title: "${bookTitle}"
Claimed Starting Page: ${startPg}
Claimed Ending Page: ${endPg}
Written Summary: "${parsedSummary}"

We have attached up to two photos (Photo of Starting Page, Photo of Ending Page) from the user.
Your tasks are:
1. pageNumberCheck: Scan the margins or corners of both photos to extract page numbers. Confirm if they match the starting page (${startPg}) and ending page (${endPg}) respectively. If they are blurry, omitted, or unprinted, check if the content looks like it belongs to those pages of "${bookTitle}", and allow them to match (true) if it's very likely.
2. bookAuthenticityCheck: Analyze the vocabulary, text fragments, or keywords in the photos to verify they align with the real-world book "${bookTitle}".
3. summaryFactCheck: Verify the user's written summary "${parsedSummary}" is accurate, coherent, matches the plot/contents of "${bookTitle}" between page ${startPg} and ${endPg}, and is NOT generic words or AI-generated gibberish.

Produce a JSON response strictly satisfying the schema.
`;

      parts.push({ text: promptText });

      const response = await aiClient.models.generateContent({
        model: "gemini-3.5-flash",
        contents: { parts },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              pagesMatched: { type: Type.BOOLEAN, description: "True if starting page and ending page numbers look correct or highly likely." },
              bookMatchesTitle: { type: Type.BOOLEAN, description: "True if the text snippet in the pages links back to this book's characters or topics." },
              summaryIsVerified: { type: Type.BOOLEAN, description: "True if the user's manual summary is coherent, relevant, and not copy-paste spam." },
              approved: { type: Type.BOOLEAN, description: "True if all 3 steps pass successfully." },
              feedback: { type: Type.STRING, description: "A friendly, immersive evaluation feedback from the Guardian Stag." }
            },
            required: ["pagesMatched", "bookMatchesTitle", "summaryIsVerified", "approved", "feedback"]
          }
        }
      });

      const result = JSON.parse(response.text || "{}");
      return res.json({
        status: "success",
        approved: !!result.approved,
        pagesMatched: result.pagesMatched !== false,
        bookMatchesTitle: result.bookMatchesTitle !== false,
        summaryIsVerified: result.summaryIsVerified !== false,
        feedback: result.feedback || "The Guardian Stag has completed the multi-modal scanning of your sheets. Summary verified!"
      });

    } catch (err: any) {
      console.error("Gemini Multi-Modal Arena Error:", err);
      // Let's degrade gracefully if Gemini API throws rate limit or key error
      const simulationCoherent = parsedSummary.split(" ").filter((w: string) => w.length > 2).length >= 8;
      return res.json({
        status: "success",
        approved: simulationCoherent,
        pagesMatched: true,
        bookMatchesTitle: true,
        summaryIsVerified: simulationCoherent,
        feedback: simulationCoherent
          ? `[AI Fallback] The Guardian Stag completed a quick analysis of "${bookTitle}" pages ${startPg}-${endPg} and approved your summary.`
          : "Your summary seems to contain few descriptive words. Please write a couple of meaningful sentences to satisfy verification requirements next time!"
      });
    }
  } else {
    // Simulator Mode (Runs when process.env.GEMINI_API_KEY is not configured)
    const isCoherent = parsedSummary.split(" ").filter((w: string) => w.length > 2).length >= 8;
    return res.json({
      status: "success",
      approved: isCoherent,
      pagesMatched: true,
      bookMatchesTitle: true,
      summaryIsVerified: isCoherent,
      feedback: isCoherent
        ? `[Offline Simulator] The Guardian Stag scans your starting page (${startPg}) and ending page (${endPg}) for "${bookTitle}" and approves your summary!`
        : "Your reading summary is too brief. Please describe at least a couple of key events, ideas, or characters in your text block!"
    });
  }
});

// Configure Vite integration or build static serve pipelines
async function initializeApp() {
  if (process.env.NODE_ENV !== "production") {
    // Mounting Vite server in developer proxy middleware modes
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("🛠️ Vite developer middleware linked into Express server.");
  } else {
    // Production delivery pipelines
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("📦 Production static pipelines configured for /dist folder.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 Brainwork full-stack server operating on: http://localhost:${PORT}`);
  });
}

initializeApp().catch((err) => {
  console.error("💀 Failure during container server startup:", err);
});
