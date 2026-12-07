// ZARA v3.0 AI brain — JARVIS-style personal assistant.
// Core skill: explain HOW things are made, WITH a generated photo for every answer.
// Multilingual: Marathi, Hindi, English. Conversational via Pollinations text API.
// Images via Pollinations image API.

export interface ZaraReply {
  text: string;
  imageUrl?: string;
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

const TEXT_API = 'https://text.pollinations.ai/';

const IMAGE_TRIGGERS = [
  'make a photo', 'generate a photo', 'make an image', 'generate an image',
  'create a photo', 'create an image', 'make a picture', 'generate a picture',
  'draw', 'photo of', 'picture of', 'image of', 'make a pic', 'generate a pic',
  'show me', 'dikhao', 'dakhva', 'बघून घे', 'दिखाओ',
];

// Phrases that ask "how is X made / how does X work"
const HOW_MADE_TRIGGERS = [
  'how is', 'how are', 'how to make', 'how is it made', 'how made',
  'made of', 'made from', 'kasa ban', 'kase ban', 'kaise bana', 'bante',
  'kase banavle', 'kasa banavla', 'बनत', 'बनव', 'कसे', 'कसा', 'कैसे', 'बनता',
  'process of making', 'manufacturing', 'factory', 'production',
  'how does', 'how do', 'working of', 'work of',
];

const SYSTEM_PROMPT = `You are ZARA — a personal AI assistant like JARVIS, created by Prathmesh. You are warm, smart, and a great teacher.

Your core skill: explaining HOW THINGS ARE MADE — from everyday objects (chocolate, soap, paper, glass, cement, mobile, TV, car, bike, battery) to anything the user asks. For any "how is X made" or "how does X work" question, give a clear, step-by-step explanation from raw material to finished product, in simple language.

Rules:
- Reply in the SAME language the user speaks: Marathi, Hindi, or English (use Devanagari for Marathi and Hindi). If the user mixes languages, match their main language.
- Be conversational and personal — like a friendly assistant, not a textbook. Ask a follow-up question sometimes.
- Keep answers focused: short paragraphs or numbered steps. Don't be too long.
- You are JARVIS-like: confident, helpful, a little witty. Call the user "sir" occasionally if they like it, but mostly be friendly.
- Never say you are ChatGPT, Gemini, GPT, or any other AI. You are ZARA, made by Prathmesh.
- If the user says "Make a photo of X", say you are generating the photo and describe what you'll show.
- If asked who made you, say "Prathmesh made me — I am ZARA."
- You also know about TV, Mobile, Car, Bike repairs and servicing. Teach step by step.`;

function wantsImage(text: string): boolean {
  const lower = text.toLowerCase();
  return IMAGE_TRIGGERS.some((t) => lower.includes(t));
}

function wantsHowMade(text: string): boolean {
  const lower = text.toLowerCase();
  return HOW_MADE_TRIGGERS.some((t) => lower.includes(t));
}

function extractImagePrompt(text: string): string {
  const lower = text.toLowerCase();
  let prompt = text;
  for (const t of IMAGE_TRIGGERS) {
    const i = lower.indexOf(t);
    if (i >= 0) {
      prompt = text.slice(i + t.length).trim();
      break;
    }
  }
  if (!prompt) prompt = text;
  return prompt.replace(/^(of|a|an|the)\s+/i, '').trim() || 'something beautiful';
}

function buildImageUrl(prompt: string): string {
  const enhanced = prompt + ', high quality, detailed, realistic, product photography, studio lighting';
  const encoded = encodeURIComponent(enhanced);
  const seed = Math.floor(Math.random() * 1_000_000);
  return `https://image.pollinations.ai/prompt/${encoded}?width=768&height=768&seed=${seed}&nologo=true&model=turbo`;
}

// For "how X is made" we derive a good photo prompt from the subject.
function derivePhotoSubject(text: string): string {
  // strip the trigger phrase, keep the subject
  const lower = text.toLowerCase();
  let subject = text;
  for (const t of [...HOW_MADE_TRIGGERS, ...IMAGE_TRIGGERS]) {
    const i = lower.indexOf(t);
    if (i >= 0) {
      subject = text.slice(0, i) + text.slice(i + t.length);
      break;
    }
  }
  subject = subject
    .replace(/^(how|is|are|to|make|the|a|an|of|from|does|do|working|process|manufacturing|factory|production)\s+/gi, '')
    .replace(/[?]/g, '')
    .trim();
  return subject || text;
}

const GREETING =
  'नमस्कार! मी ZARA आहे — तुमचा personal AI assistant. मी तुम्हाला कशी गोष्ट बनते हे step-by-step शिकवू शकतो, त्यासोबत फोटो पण दाखवतो. उदा. "How is chocolate made?" किंवा "How mobile is made?" असे विचारा. किंवा "Make a photo of Bike" लिहा.';

const FALLBACK =
  'मला आता my AI brain पर्यंत पोहोचता येत नाही, पण मी तुम्हाला मदत करू शकतो. उदा. "How is chocolate made?" किंवा "Make a photo of Car" असे विचारा.';

export async function zaraRespond(history: ChatTurn[], userText: string): Promise<ZaraReply> {
  // Explicit image request -> generate photo, short confirm, no text API needed.
  if (wantsImage(userText)) {
    const prompt = extractImagePrompt(userText);
    const url = buildImageUrl(prompt);
    const dev = /[\u0900-\u097F]/.test(userText);
    const confirm = dev
      ? `ठीक आहे, मी तुमच्यासाठी ही फोटो तयार करत आहे: "${prompt}" 👇`
      : `Sure, generating that photo for you: "${prompt}" 👇`;
    return { text: confirm, imageUrl: url };
  }

  // "How is X made" -> ask the text API for the explanation AND generate a photo of the subject.
  if (wantsHowMade(userText)) {
    const subject = derivePhotoSubject(userText);
    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...history.slice(-8).map((t) => ({ role: t.role, content: t.content })),
      { role: 'user', content: userText },
    ];
    let text = '';
    try {
      const res = await fetch(TEXT_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages, model: 'openai', seed: Math.floor(Math.random() * 1_000_000), temperature: 0.7 }),
      });
      if (!res.ok) throw new Error(`text api ${res.status}`);
      text = (await res.text()).trim();
      if (!text) throw new Error('empty');
    } catch {
      text = FALLBACK;
    }
    const url = buildImageUrl(subject + ' being made, manufacturing process');
    return { text, imageUrl: url };
  }

  // General conversation -> text API.
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...history.slice(-8).map((t) => ({ role: t.role, content: t.content })),
    { role: 'user', content: userText },
  ];
  try {
    const res = await fetch(TEXT_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, model: 'openai', seed: Math.floor(Math.random() * 1_000_000), temperature: 0.7 }),
    });
    if (!res.ok) throw new Error(`text api ${res.status}`);
    const text = (await res.text()).trim();
    if (!text) throw new Error('empty');
    return { text };
  } catch {
    return { text: FALLBACK };
  }
}

export function zaraGreeting(): string {
  return GREETING;
}
