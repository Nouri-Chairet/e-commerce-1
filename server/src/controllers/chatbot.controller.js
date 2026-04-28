const crypto = require("crypto");
const Product = require("../models/Product");
const logger = require("../utils/logger");

const MAX_HISTORY_MESSAGES = 8;
const MAX_PRODUCTS = 4;
const AI_TIMEOUT_MS = 8000;

const FALLBACK_KNOWLEDGE = [
  {
    keywords: ["barnous", "burnous", "burnoose"],
    answer: {
      en: "The barnous, often written burnous, is a long traditional North African wool cloak with a hood. In Tunisia it is associated with dignity, ceremony, winter warmth, and classic masculine elegance, especially in rural and heritage settings. It is usually worn over a jebba or other traditional clothing, but it can also be layered over simple modern clothes for a refined cultural look.",
      fr: "Le barnous, aussi écrit burnous, est un long manteau traditionnel maghrébin en laine avec capuche. En Tunisie, il évoque l'élégance, la dignité, les cérémonies et la protection contre le froid. Il se porte souvent au-dessus d'une jebba ou d'une tenue traditionnelle, mais peut aussi être superposé à des vêtements modernes pour une allure patrimoniale raffinée.",
      ar: "البرنوس هو رداء تقليدي مغاربي طويل من الصوف وله قلنسوة. في تونس يرمز إلى الوقار والأناقة والدفء، ويظهر كثيرا في المناسبات والأجواء التراثية. يلبس غالبا فوق الجبة أو فوق ملابس تقليدية، ويمكن أيضا تنسيقه مع ملابس عصرية بشكل محترم وأنيق.",
    },
    wear: {
      en: "To wear it well, place it over the shoulders so the fabric falls cleanly and the hood sits naturally on the back unless needed. Choose neutral inner layers, keep the silhouette relaxed, and pair it with leather shoes or traditional footwear. For ceremonies, it works best over formal traditional clothing. For modern styling, let the barnous remain the statement piece.",
      fr: "Pour bien le porter, posez-le sur les épaules afin que le tissu tombe naturellement et laissez la capuche au dos sauf si vous en avez besoin. Privilégiez des couches intérieures sobres, une silhouette fluide, et des chaussures en cuir ou traditionnelles. Pour les cérémonies, il s'accorde très bien avec une tenue traditionnelle formelle. Dans un style moderne, laissez le barnous être la pièce forte.",
      ar: "حتى تلبسه بطريقة جميلة، ضعه على الكتفين ليبقى القماش منسدلا بشكل طبيعي واترك القلنسوة في الخلف إلا عند الحاجة. من الأفضل اختيار ملابس داخلية هادئة وألوان بسيطة مع حذاء جلدي أو تقليدي. في المناسبات يلبس فوق الجبة أو اللباس التقليدي الرسمي، وفي الإطلالة العصرية يفضل أن يبقى هو القطعة الأساسية.",
    },
  },
  {
    keywords: ["chachiya", "chechia", "chéchia"],
    answer: {
      en: "The chachiya is a traditional Tunisian felt cap, usually red, and one of the most recognizable symbols of Tunisian heritage. It has artisanal roots linked to specialized makers, especially in the medina of Tunis. It can signal elegance, identity, and attachment to classical dress traditions.",
      fr: "La chachiya est une coiffe tunisienne traditionnelle en feutre, souvent rouge, et l'un des symboles les plus connus du patrimoine tunisien. Elle est liée à un savoir-faire artisanal historique, notamment dans la médina de Tunis. Elle évoque l'élégance et l'attachement à l'habit traditionnel.",
      ar: "الشاشية هي قبعة تونسية تقليدية من اللباد، وغالبا تكون حمراء، وتعتبر من أبرز رموز التراث التونسي. ترتبط بحرفة عريقة خاصة في مدينة تونس العتيقة، وتعبر عن الأناقة والانتماء للزي التقليدي.",
    },
    wear: {
      en: "It is usually worn centered on the head with a neat fit, often with traditional garments such as a jebba or formal heritage outfit. In modern use, it can be worn as a cultural statement piece during events and celebrations.",
      fr: "Elle se porte généralement bien centrée sur la tête, avec un tombé net, souvent avec une jebba ou une tenue traditionnelle soignée. Aujourd'hui, elle peut aussi être portée comme pièce patrimoniale lors d'événements et de célébrations.",
      ar: "تلبس عادة بشكل مستقيم ومتوازن فوق الرأس، وغالبا مع الجبة أو مع لباس تقليدي أنيق. واليوم يمكن ارتداؤها أيضا كقطعة تراثية مميزة في المناسبات والاحتفالات.",
    },
  },
];

function buildSessionId() {
  return crypto.randomUUID();
}

function sanitizeText(value) {
  return String(value || "").trim();
}

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeHistory(history = []) {
  if (!Array.isArray(history)) return [];

  return history
    .filter((item) => item && (item.role === "user" || item.role === "assistant"))
    .map((item) => ({
      role: item.role,
      content: sanitizeText(item.content).slice(0, 1500),
    }))
    .filter((item) => item.content)
    .slice(-MAX_HISTORY_MESSAGES);
}

function extractKeywords(text) {
  const stopWords = new Set([
    "what", "which", "with", "about", "this", "that", "from", "into", "your", "have",
    "would", "could", "please", "tell", "more", "than", "pour", "avec", "dans", "une",
    "des", "les", "est", "sur", "que", "qui", "quoi", "comment", "pourquoi", "quelle",
    "quelles", "veux", "veux-tu", "traditionnel", "traditionnelle", "product", "products",
    "produit", "produits", "tunisian", "tunisia", "tunisien", "tunisienne", "the", "and",
    "for", "how", "wear", "history", "culture", "prix", "price", "show", "find", "give",
    "moi", "bonjour", "salem", "salam", "hello", "hi",
  ]);

  const normalized = sanitizeText(text)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ");

  const tokens = normalized
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 2 && !stopWords.has(token));

  return [...new Set(tokens)].slice(0, 10);
}

async function findRelatedProducts(userMessage) {
  const keywords = extractKeywords(userMessage);

  if (!keywords.length) {
    return [];
  }

  const regexes = keywords.map((keyword) => new RegExp(escapeRegex(keyword), "i"));
  const conditions = regexes.flatMap((regex) => ([
    { title: regex },
    { category: regex },
    { tags: regex },
    { description: regex },
  ]));

  return Product.find({
    isActive: true,
    $or: conditions,
  })
    .sort({ stock: -1, createdAt: -1 })
    .limit(6)
    .select("title slug price oldPrice category tags stock images");
}

function serializeProduct(product) {
  return {
    _id: String(product._id),
    title: product.title,
    slug: product.slug,
    price: product.price,
    oldPrice: product.oldPrice,
    category: product.category,
    stock: product.stock,
    image: product.images?.[0]?.url || "",
    tags: Array.isArray(product.tags) ? product.tags : [],
  };
}

function buildProductsContext(products) {
  if (!products.length) {
    return "No matching catalog products were found for this request.";
  }

  return products
    .map((product, index) => {
      const tags = product.tags?.length ? product.tags.join(", ") : "none";
      return [
        `${index + 1}. ${product.title}`,
        `slug: ${product.slug}`,
        `category: ${product.category || "general"}`,
        `price: ${Number(product.price).toFixed(2)} DT`,
        `stock: ${product.stock}`,
        `tags: ${tags}`,
      ].join(" | ");
    })
    .join("\n");
}

function buildSystemPrompt(productsContext) {
  return `
You are "Sidi", a premium cultural and shopping assistant for a Tunisian e-commerce platform.

Your job:
- Answer questions about Tunisian traditional products, craftsmanship, materials, regional history, symbolism, and styling tips.
- Speak naturally in the same language as the user: Arabic, French, or English.
- Be warm, culturally grounded, concise, and commercially helpful.
- When relevant, connect the explanation to products sold on the website.

Strict rules:
- Do not invent products, prices, stock, or URLs.
- Only recommend products that exist in the catalog context below.
- If catalog context is empty, still answer the cultural question but say product suggestions are limited right now.
- Keep answers under 220 words unless the user asks for a deep explanation.
- If you mention a product recommendation, weave it into the prose naturally.

Catalog context:
${productsContext}
  `.trim();
}

function detectLanguage(text) {
  if (/[\u0600-\u06FF]/.test(text)) return "ar";

  const lower = sanitizeText(text).toLowerCase();
  const frenchMarkers = [" le ", " la ", " les ", " une ", " des ", " est ", "comment", "pourquoi", "avec", "bonjour"];
  if (frenchMarkers.some((marker) => ` ${lower} `.includes(marker))) return "fr";

  return "en";
}

function buildProductMention(products, language) {
  if (!products.length) {
    if (language === "fr") return "Je n'ai pas de recommandation catalogue précise pour cette question pour le moment.";
    if (language === "ar") return "لا أملك حاليا ترشيحا دقيقا من المتجر لهذه الفكرة.";
    return "I do not have an exact catalog recommendation for this question right now.";
  }

  const names = products.map((product) => product.title).join(", ");
  if (language === "fr") return `Si vous voulez acheter quelque chose de proche sur le site, regardez: ${names}.`;
  if (language === "ar") return `إذا أردت اقتراحات من المتجر، يمكنك مشاهدة: ${names}.`;
  return `If you want related items from the shop, take a look at: ${names}.`;
}

function buildGenericFallback(language, products) {
  const productMention = buildProductMention(products, language);

  if (language === "fr") {
    return `Je peux vous aider sur les vêtements traditionnels tunisiens, leur histoire, leurs matières et la façon de les porter. Reformulez avec le nom du produit ou de l'artisanat qui vous intéresse, par exemple chachiya, barnous, jebba, fouta ou poterie. ${productMention}`;
  }

  if (language === "ar") {
    return `يمكنني مساعدتك في شرح المنتجات التقليدية التونسية، تاريخها، خاماتها، وطريقة استعمالها أو ارتدائها. اكتب اسم القطعة أو الحرفة التي تريد معرفتها مثل الشاشية أو البرنوس أو الجبة أو الفوطة أو الفخار. ${productMention}`;
  }

  return `I can help with Tunisian traditional clothing, crafts, history, materials, and styling advice. Try asking with a product name such as chachiya, barnous, jebba, fouta, or pottery. ${productMention}`;
}

function buildFallbackReply(message, products) {
  const language = detectLanguage(message);
  const normalized = sanitizeText(message).toLowerCase();
  const entry = FALLBACK_KNOWLEDGE.find((item) =>
    item.keywords.some((keyword) => normalized.includes(keyword))
  );

  if (!entry) {
    return buildGenericFallback(language, products);
  }

  const wantsHowToWear =
    /wear|style|porter|mettre|يلبس|نلبس|كيف/i.test(message);

  const baseAnswer = entry.answer[language] || entry.answer.en;
  const wearAnswer = entry.wear[language] || entry.wear.en;
  const productMention = buildProductMention(products, language);

  if (wantsHowToWear) {
    return `${baseAnswer} ${wearAnswer} ${productMention}`;
  }

  return `${baseAnswer} ${productMention}`;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = AI_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}

async function callGroq({ apiKey, model, messages }) {
  const response = await fetchWithTimeout("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.5,
      max_tokens: 500,
      messages,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Groq request failed: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  return data?.choices?.[0]?.message?.content?.trim() || "";
}

async function callOpenRouter({ apiKey, model, messages }) {
  const response = await fetchWithTimeout("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.5,
      max_tokens: 500,
      messages,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenRouter request failed: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  return data?.choices?.[0]?.message?.content?.trim() || "";
}

async function callGemini({ apiKey, model, messages }) {
  const prompt = messages
    .map((message) => `${message.role.toUpperCase()}: ${message.content}`)
    .join("\n\n");

  const response = await fetch(
    // Keep Gemini from hanging the whole request path if the provider stalls.
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(AI_TIMEOUT_MS),
      body: JSON.stringify({
        generationConfig: {
          temperature: 0.5,
          maxOutputTokens: 500,
        },
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini request failed: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
}

async function generateAssistantReply(messages) {
  const provider = (process.env.AI_PROVIDER || "groq").toLowerCase();

  if (provider === "gemini") {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("Missing GEMINI_API_KEY");
    }

    return callGemini({
      apiKey: process.env.GEMINI_API_KEY,
      model: process.env.GEMINI_MODEL || "gemini-1.5-flash",
      messages,
    });
  }

  if (provider === "openrouter") {
    if (!process.env.OPENROUTER_API_KEY) {
      throw new Error("Missing OPENROUTER_API_KEY");
    }

    return callOpenRouter({
      apiKey: process.env.OPENROUTER_API_KEY,
      model: process.env.OPENROUTER_MODEL || "meta-llama/llama-3.1-8b-instruct:free",
      messages,
    });
  }

  if (!process.env.GROQ_API_KEY) {
    throw new Error("Missing GROQ_API_KEY");
  }

  return callGroq({
    apiKey: process.env.GROQ_API_KEY,
    model: process.env.GROQ_MODEL || "llama-3.1-8b-instant",
    messages,
  });
}

exports.sendMessage = async (req, res, next) => {
  try {
    const sessionId = sanitizeText(req.body?.sessionId) || buildSessionId();
    const message = sanitizeText(req.body?.message);
    const history = normalizeHistory(req.body?.history);

    if (!message) {
      return res.status(400).json({ message: "Message is required." });
    }

    const matchedProducts = await findRelatedProducts(message);
    const products = matchedProducts.slice(0, MAX_PRODUCTS).map(serializeProduct);
    const productsContext = buildProductsContext(products);

    const messages = [
      { role: "system", content: buildSystemPrompt(productsContext) },
      ...history,
      { role: "user", content: message },
    ];
    let reply = "";

    try {
      reply = await generateAssistantReply(messages);
    } catch (error) {
      logger.error(`Chatbot AI provider failed: ${error.message}`, {
        url: "/api/chatbot/message",
        provider: process.env.AI_PROVIDER || "groq",
      });
      reply = buildFallbackReply(message, products);
    }

    return res.json({
      sessionId,
      message: reply || "I’m sorry, I couldn’t generate a helpful answer this time.",
      products,
    });
  } catch (error) {
    return next(error);
  }
};
