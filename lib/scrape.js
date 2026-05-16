import * as cheerio from "cheerio";

const geminiApiKey = process.env.GEMINI_API_KEY;
const geminiBaseUrl =
  process.env.GEMINI_BASE_URL ||
  "https://generativelanguage.googleapis.com/v1beta";
const configuredGeminiChatModel = process.env.GEMINI_CHAT_MODEL;
const geminiVisionModel =
  !configuredGeminiChatModel || configuredGeminiChatModel === "gemini-2.0-flash"
    ? "gemini-2.5-flash-lite"
    : configuredGeminiChatModel;

function isYoutubeUrl(url) {
  const parsedUrl = new URL(url);
  return ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"].includes(
    parsedUrl.hostname,
  );
}

function toAbsoluteImageUrl(src, pageUrl) {
  if (!src || src.startsWith("data:") || src.startsWith("blob:")) {
    return null;
  }

  try {
    return new URL(src, pageUrl).toString();
  } catch {
    return null;
  }
}

function extractImageUrls($, pageUrl) {
  const urls = new Set();
  const openGraphImage = $("meta[property='og:image']").attr("content");
  const twitterImage = $("meta[name='twitter:image']").attr("content");

  for (const src of [openGraphImage, twitterImage]) {
    const absoluteUrl = toAbsoluteImageUrl(src, pageUrl);
    if (absoluteUrl) {
      urls.add(absoluteUrl);
    }
  }

  $("img").each((_, element) => {
    const src =
      $(element).attr("src") ||
      $(element).attr("data-src") ||
      $(element).attr("data-original");
    const absoluteUrl = toAbsoluteImageUrl(src, pageUrl);

    if (absoluteUrl) {
      urls.add(absoluteUrl);
    }
  });

  return Array.from(urls)
    .filter((imageUrl) => !imageUrl.toLowerCase().endsWith(".svg"))
    .slice(0, 3);
}

async function describeImageUrl(imageUrl, pageTitle) {
  if (!geminiApiKey) {
    return "";
  }

  try {
    const response = await fetch(imageUrl, {
      headers: {
        "user-agent": "Mozilla/5.0 Local AI Bookmark Notes RAG App",
      },
    });

    if (!response.ok) {
      return "";
    }

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.startsWith("image/") || contentType.includes("svg")) {
      return "";
    }

    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length > 4 * 1024 * 1024) {
      return "";
    }

    const geminiResponse = await fetch(
      `${geminiBaseUrl}/models/${geminiVisionModel}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": geminiApiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Describe this image from a saved webpage titled "${pageTitle}". Focus on visible subjects, text, diagrams, charts, art style, and details that would help answer questions later. Keep it under 120 words.`,
                },
                {
                  inline_data: {
                    mime_type: contentType.split(";")[0],
                    data: bytes.toString("base64"),
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.2,
          },
        }),
      },
    );

    if (!geminiResponse.ok) {
      return "";
    }

    const data = await geminiResponse.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
  } catch {
    return "";
  }
}

async function describePageImages({ imageUrls, title }) {
  const descriptions = [];

  for (const imageUrl of imageUrls.slice(0, 2)) {
    const description = await describeImageUrl(imageUrl, title);
    if (description) {
      descriptions.push(`Image ${descriptions.length + 1}: ${description}`);
    }
  }

  return descriptions.join("\n\n");
}

function readBalancedJson(text, startIndex) {
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = startIndex; index < text.length; index++) {
    const char = text[index];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === "\"") {
        inString = false;
      }
      continue;
    }

    if (char === "\"") {
      inString = true;
      continue;
    }

    if (char === "{") {
      depth += 1;
    }

    if (char === "}") {
      depth -= 1;
      if (depth === 0) {
        return text.slice(startIndex, index + 1);
      }
    }
  }

  return null;
}

function extractYoutubePlayerResponse(html) {
  const marker = "ytInitialPlayerResponse";
  const markerIndex = html.indexOf(marker);

  if (markerIndex === -1) {
    return null;
  }

  const jsonStart = html.indexOf("{", markerIndex);
  if (jsonStart === -1) {
    return null;
  }

  const jsonText = readBalancedJson(html, jsonStart);
  return jsonText ? JSON.parse(jsonText) : null;
}

async function fetchYoutubeTranscript(captionTracks = []) {
  const track =
    captionTracks.find((captionTrack) =>
      captionTrack.languageCode?.toLowerCase().startsWith("en"),
    ) || captionTracks[0];

  if (!track?.baseUrl) {
    return "";
  }

  const transcriptUrl = new URL(track.baseUrl);
  transcriptUrl.searchParams.set("fmt", "json3");

  const response = await fetch(transcriptUrl, {
    headers: {
      "user-agent": "Mozilla/5.0 Local AI Bookmark Notes RAG App",
    },
  });

  if (!response.ok) {
    return "";
  }

  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    const data = await response.json();
    return (data.events || [])
      .flatMap((event) => event.segs || [])
      .map((segment) => segment.utf8 || "")
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
  }

  const xml = await response.text();
  const $ = cheerio.load(xml, { xmlMode: true });
  return $("text")
    .map((_, element) => $(element).text())
    .get()
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

async function scrapeYoutubeVideo(url, html) {
  const $ = cheerio.load(html);
  const playerResponse = extractYoutubePlayerResponse(html);
  const videoDetails = playerResponse?.videoDetails || {};
  const captionTracks =
    playerResponse?.captions?.playerCaptionsTracklistRenderer?.captionTracks ||
    [];
  const transcript = await fetchYoutubeTranscript(captionTracks);
  const imageUrls = extractImageUrls($, url);

  const title =
    videoDetails.title ||
    $("meta[property='og:title']").attr("content") ||
    $("title").first().text().replace(" - YouTube", "").trim() ||
    url;
  const author = videoDetails.author ? `Channel: ${videoDetails.author}` : "";
  const description = videoDetails.shortDescription || "";
  const parts = [
    `YouTube video title: ${title}`,
    author,
    description ? `Description: ${description}` : "",
    transcript ? `Transcript: ${transcript}` : "",
  ].filter(Boolean);

  const rawText = parts.join("\n\n").trim();

  if (!rawText) {
    throw new Error("No readable YouTube metadata or transcript was found.");
  }

  const imageSummary = await describePageImages({ imageUrls, title });

  return {
    title,
    rawText: [rawText, imageSummary ? `Visual details:\n${imageSummary}` : ""]
      .filter(Boolean)
      .join("\n\n"),
    imageSummary,
    imageUrls,
  };
}

export async function scrapeWebpage(url) {
  const response = await fetch(url, {
    headers: {
      "user-agent": "Mozilla/5.0 Local AI Bookmark Notes RAG App",
    },
  });

  if (!response.ok) {
    throw new Error(`Could not fetch URL. Status: ${response.status}`);
  }

  const html = await response.text();

  if (isYoutubeUrl(url)) {
    return scrapeYoutubeVideo(url, html);
  }

  const $ = cheerio.load(html);
  const imageUrls = extractImageUrls($, url);

  $("script, style, noscript, svg, img, iframe").remove();

  const title = $("title").first().text().trim() || url;
  const rawText = $("body").text().replace(/\s+/g, " ").trim();
  const imageSummary = await describePageImages({ imageUrls, title });
  const enrichedRawText = [
    rawText,
    imageSummary ? `Visual details:\n${imageSummary}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  if (!enrichedRawText) {
    throw new Error("No readable text was found on this page.");
  }

  return { title, rawText: enrichedRawText, imageSummary, imageUrls };
}
