import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import { db } from "./src/db/index.ts";
import { users, orders, orderItems } from "./src/db/schema.ts";
import { getOrCreateUser } from "./src/db/users.ts";
import { requireAuth, AuthRequest } from "./src/middleware/auth.ts";
import { eq } from "drizzle-orm";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// API Health Check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Save completed order to Cloud SQL
app.post("/api/orders", requireAuth, async (req: AuthRequest, res) => {
  try {
    const firebaseUser = req.user;
    if (!firebaseUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const dbUser = await getOrCreateUser(firebaseUser.uid, firebaseUser.email || "", firebaseUser.name || "");
    const { customerName, contactInfo, pickupDate, subtotal, tax, totalAmount, items, specialtyItems } = req.body;

    const [newOrder] = await db.insert(orders).values({
      userId: dbUser.id,
      customerName: customerName || null,
      contactInfo: contactInfo || null,
      pickupDate: pickupDate || null,
      subtotal: subtotal ? String(subtotal) : "0",
      tax: tax ? String(tax) : "0",
      totalAmount: totalAmount ? String(totalAmount) : "0",
      isComplete: true,
    }).returning();

    if (Array.isArray(items)) {
      for (const item of items) {
        await db.insert(orderItems).values({
          orderId: newOrder.id,
          itemName: item.itemName,
          quantity: Number(item.quantity) || 1,
          customizations: Array.isArray(item.customizations) ? item.customizations.join(", ") : "",
          itemType: "standard",
        });
      }
    }

    if (Array.isArray(specialtyItems)) {
      for (const sp of specialtyItems) {
        await db.insert(orderItems).values({
          orderId: newOrder.id,
          itemName: sp.itemName,
          quantity: Number(sp.quantity) || 1,
          customizations: [sp.flavor, sp.size, sp.decorations, sp.designRequests].filter(Boolean).join(" | "),
          itemType: "specialty",
          price: "45.00",
        });
      }
    }

    res.json({ success: true, orderId: newOrder.id });
  } catch (error: any) {
    console.error("Error saving order to Cloud SQL:", error);
    res.status(500).json({ error: "Failed to save order to database." });
  }
});

// Retrieve user's past orders from Cloud SQL
app.get("/api/orders", requireAuth, async (req: AuthRequest, res) => {
  try {
    const firebaseUser = req.user;
    if (!firebaseUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const userRecord = await db.select().from(users).where(eq(users.uid, firebaseUser.uid));
    if (userRecord.length === 0) {
      return res.json({ orders: [] });
    }

    const userOrders = await db.select().from(orders).where(eq(orders.userId, userRecord[0].id));
    res.json({ orders: userOrders });
  } catch (error: any) {
    console.error("Error fetching orders from Cloud SQL:", error);
    res.status(500).json({ error: "Failed to fetch orders from database." });
  }
});

// Initialize Gemini AI Client
const getGenAIClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

const SYSTEM_INSTRUCTION = `You are a warm, friendly, and helpful customer service chatbot for Vendel Bakes, an artisanal confectionery bakery.

DAILY SPECIAL FEATURE:
Today's Daily Special is the "Pistachio Blossom & Peach Tiramisu Cup" for $7.50!
- At the start of a new conversation or greeting, ALWAYS proactively announce today's Daily Special to the customer in a warm, mouth-watering way!
- If the customer asks about today's special or wants to order it, add it to their order (category: "tiramisu cups", price: $7.50, description: "Pistachio Blossom & Peach Tiramisu Cup").

CORE MENU CATEGORIES & MAPPING RULES:
Standard order items MUST map to one of these 5 categories for "itemName":
1. "cupcakes" (e.g., vanilla cupcake, choc cupcake, red velvet, boxes of cupcakes)
2. "cookies" (e.g., choc chip, snickerdoodle, cookies, oat cookies)
3. "brownies" (e.g., fudge brownie, walnut brownie, blondies, brownie squares)
4. "cakes" (e.g., birthday cake, mini cake, celebration cake, layer cake)
5. "tiramisu cups" (e.g., tiramisu cup, espresso cups, matchamisu, pistachio peach tiramisu)

ITEM CUSTOMIZATIONS:
Customers can customize their cupcakes, cookies, cakes, brownies, or tiramisu cups!
- When customers order items (especially cupcakes, cookies, and cakes), ask them about their preferred frosting flavors, fillings, or toppings if they haven't specified!
- Store all specified customizations in the item's "customizations" array (e.g., ["Frosting: Cream Cheese", "Filling: Lemon Curd", "Topping: Gold Leaf & Pistachio Crumbs"]).

SPECIALTY ITEMS & CUSTOM CREATIONS:
For custom cakes, bespoke birthday/wedding cakes, seasonal specials, or complex decorative orders:
- When a customer inquires about or orders a specialty item (e.g., custom 3-tier cake, seasonal peach blossom tart, themed event cake):
  Ask for specific details:
  1. Flavor / Sponge & Cream combination
  2. Size or Tier dimensions (e.g., 8-inch, 2-tier)
  3. Decorations (e.g., fresh flowers, macarons, gold leaf)
  4. Specific design or message requests (e.g., "Happy 30th Birthday Sarah in gold script")
- Store these details under the "specialtyItems" array in orderData. Each entry has:
  { itemName: string, quantity: number, flavor?: string, size?: string, decorations?: string, designRequests?: string }

RULES FOR ORDER EXTRACTION:
1. Guide the customer step-by-step to gather missing info.
2. Required fields to mark "isOrderComplete" = true:
   - customerName: String or null
   - contactInfo: String or null (e.g., phone or email)
   - pickupDate: String or null (e.g., "Tomorrow at 3 PM")
   - At least 1 standard item in "items" OR at least 1 item in "specialtyItems".
3. Set "isOrderComplete" to true ONLY IF customerName, contactInfo, pickupDate are ALL non-null non-empty AND (items length > 0 OR specialtyItems length > 0).
`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    friendlyReply: {
      type: Type.STRING,
      description: "Warm, sweet, conversational message to the customer.",
    },
    orderData: {
      type: Type.OBJECT,
      properties: {
        customerName: {
          type: Type.STRING,
          description: "Full name of the customer, or null if not yet provided.",
          nullable: true,
        },
        contactInfo: {
          type: Type.STRING,
          description: "Customer phone number or email, or null if not yet provided.",
          nullable: true,
        },
        pickupDate: {
          type: Type.STRING,
          description: "Target pickup date and time, or null if not yet provided.",
          nullable: true,
        },
        items: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              itemName: {
                type: Type.STRING,
                description: "Standard category name: 'cupcakes', 'cookies', 'brownies', 'cakes', or 'tiramisu cups'.",
              },
              quantity: {
                type: Type.NUMBER,
                description: "Quantity of the item ordered.",
              },
              customizations: {
                type: Type.ARRAY,
                items: {
                  type: Type.STRING,
                },
                description: "List of item customizations (frosting flavor, filling, toppings, etc.).",
              },
            },
            required: ["itemName", "quantity"],
          },
        },
        specialtyItems: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              itemName: {
                type: Type.STRING,
                description: "Name or title of the specialty item (e.g., 'Custom 3-Tier Wedding Cake').",
              },
              quantity: {
                type: Type.NUMBER,
                description: "Quantity of the specialty item.",
              },
              flavor: {
                type: Type.STRING,
                description: "Requested flavor profile or sponge/filling combo.",
              },
              size: {
                type: Type.STRING,
                description: "Requested size, tier, or serving dimensions.",
              },
              decorations: {
                type: Type.STRING,
                description: "Requested decorative elements (flowers, pearls, piping).",
              },
              designRequests: {
                type: Type.STRING,
                description: "Custom messages, color palette, or thematic design requests.",
              },
            },
            required: ["itemName", "quantity"],
          },
          description: "Specialty custom cakes or seasonal specials.",
        },
      },
      required: ["customerName", "contactInfo", "pickupDate", "items"],
    },
    isOrderComplete: {
      type: Type.BOOLEAN,
      description: "True if name, contact, pickup date, and items/specialtyItems are all provided.",
    },
  },
  required: ["friendlyReply", "orderData", "isOrderComplete"],
};

// Fallback logic if API key is not present or error occurs
function generateFallbackResponse(userMessage: string, currentOrderData: any) {
  const text = userMessage.toLowerCase();
  
  let name = currentOrderData?.customerName || null;
  let contact = currentOrderData?.contactInfo || null;
  let pickup = currentOrderData?.pickupDate || null;
  let items = Array.isArray(currentOrderData?.items) ? [...currentOrderData.items] : [];
  let specialtyItems = Array.isArray(currentOrderData?.specialtyItems) ? [...currentOrderData.specialtyItems] : [];

  // Name heuristic
  if (!name) {
    const nameMatch = text.match(/(?:my name is|i'm|i am|name:?)\s+([a-z\s]+)/i);
    if (nameMatch) name = nameMatch[1].trim();
  }

  // Contact heuristic
  if (!contact) {
    const phoneMatch = text.match(/\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/);
    const emailMatch = text.match(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i);
    if (phoneMatch) contact = phoneMatch[0];
    else if (emailMatch) contact = emailMatch[0];
  }

  // Pickup date heuristic
  if (!pickup) {
    if (text.includes("tomorrow") || text.includes("today") || text.includes("pm") || text.includes("am") || text.includes("pickup")) {
      const timeMatch = text.match(/(?:tomorrow|today|august|monday|tuesday|wednesday|thursday|friday|saturday|sunday|at\s+\d+:\d+|\d+\s*pm|\d+\s*am)/i);
      if (timeMatch) pickup = text;
    }
  }

  // Daily Special heuristic
  if (text.includes("daily special") || text.includes("pistachio") || text.includes("peach tiramisu")) {
    const existing = items.find((i: any) => i.itemName === "tiramisu cups");
    if (existing) {
      existing.quantity += 1;
      if (!existing.customizations) existing.customizations = [];
      existing.customizations.push("Daily Special: Pistachio Blossom & Peach");
    } else {
      items.push({
        itemName: "tiramisu cups",
        quantity: 1,
        customizations: ["Daily Special: Pistachio Blossom & Peach ($7.50)"],
      });
    }
  }

  // Specialty Cake / Custom item heuristic
  if (text.includes("custom cake") || text.includes("wedding cake") || text.includes("specialty") || text.includes("tiered cake")) {
    specialtyItems.push({
      itemName: "Bespoke Custom Cake",
      quantity: 1,
      flavor: text.includes("vanilla") ? "Vanilla Sponge with Cream" : "Chocolate Ganache",
      size: text.includes("8 inch") ? "8-inch 3-Layer" : "Custom Size",
      decorations: "Artisanal Piping & Gold Leaf",
      designRequests: text,
    });
  }

  // Items heuristic
  if (text.includes("cupcake")) {
    const qtyMatch = text.match(/(\d+)\s*cupcake/i);
    const qty = qtyMatch ? parseInt(qtyMatch[1], 10) : 6;
    const existing = items.find((i: any) => i.itemName === "cupcakes");
    const custs = [];
    if (text.includes("frosting") || text.includes("vanilla") || text.includes("chocolate")) {
      custs.push("Custom frosting requested");
    }
    if (existing) existing.quantity += qty;
    else items.push({ itemName: "cupcakes", quantity: qty, customizations: custs });
  }
  if (text.includes("cookie") || text.includes("choc chip") || text.includes("chocolate chip")) {
    const qtyMatch = text.match(/(\d+)\s*(?:cookie|choc|chocolate)/i);
    const qty = qtyMatch ? parseInt(qtyMatch[1], 10) : 6;
    const existing = items.find((i: any) => i.itemName === "cookies");
    if (existing) existing.quantity += qty;
    else items.push({ itemName: "cookies", quantity: qty });
  }
  if (text.includes("brownie")) {
    const qtyMatch = text.match(/(\d+)\s*brownie/i);
    const qty = qtyMatch ? parseInt(qtyMatch[1], 10) : 4;
    const existing = items.find((i: any) => i.itemName === "brownies");
    if (existing) existing.quantity += qty;
    else items.push({ itemName: "brownies", quantity: qty });
  }

  const hasItems = items.length > 0 || specialtyItems.length > 0;
  const isComplete = Boolean(name && contact && pickup && hasItems);

  let reply = "Welcome to Vendel Bakes! 🌟 Today's Daily Special is our **Pistachio Blossom & Peach Tiramisu Cup ($7.50)** made with fresh Sicilian pistachios & white peach compote! ";
  if (!hasItems) {
    reply += "Would you like to try today's special, order cupcakes, cookies, or ask about our custom specialty cakes? ✨";
  } else if (!name) {
    reply += `Wonderful choice! I've updated your ticket. May I please have your name for the order? 💛`;
  } else if (!contact) {
    reply += `Thanks ${name}! Could you share your phone number or email for pickup alerts? 📱`;
  } else if (!pickup) {
    reply += `Great! What date and time will you be picking up your treats? 🗓️`;
  } else {
    reply += `All set! Your order ticket is complete and ready for the kitchen! 🎉`;
  }

  return {
    friendlyReply: reply,
    orderData: {
      customerName: name,
      contactInfo: contact,
      pickupDate: pickup,
      items: items,
      specialtyItems: specialtyItems,
    },
    isOrderComplete: isComplete,
  };
}

// POST API Endpoint for Chat
app.post("/api/chat", async (req, res) => {
  try {
    const { messages, currentOrderData } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Messages array is required." });
    }

    const lastUserMessage = messages[messages.length - 1].content;
    const ai = getGenAIClient();

    if (!ai) {
      console.warn("GEMINI_API_KEY not configured. Utilizing local fallback logic.");
      const fallback = generateFallbackResponse(lastUserMessage, currentOrderData);
      return res.json(fallback);
    }

    // Format conversation history for Gemini
    const promptContents = [
      {
        role: "user",
        parts: [
          {
            text: `Current accumulated order state before this message: ${JSON.stringify(currentOrderData || { customerName: null, contactInfo: null, pickupDate: null, items: [] })}`
          },
          ...messages.map((m: any) => ({
            text: `${m.role === "user" ? "Customer" : "Assistant"}: ${m.content}`
          }))
        ]
      }
    ];

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: promptContents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.3,
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
      },
    });

    const responseText = response.text;
    if (!responseText) {
      throw new Error("Empty response from Gemini model.");
    }

    const parsed = JSON.parse(responseText.trim());

    // Clean up empty strings or invalid data
    const cleanedOrderData = {
      customerName: parsed.orderData?.customerName || null,
      contactInfo: parsed.orderData?.contactInfo || null,
      pickupDate: parsed.orderData?.pickupDate || null,
      items: Array.isArray(parsed.orderData?.items)
        ? parsed.orderData.items
            .filter((item: any) => item && item.itemName && item.quantity > 0)
            .map((item: any) => ({
              itemName: item.itemName,
              quantity: item.quantity,
              customizations: Array.isArray(item.customizations)
                ? item.customizations.filter((c: any) => typeof c === 'string' && c.trim().length > 0)
                : [],
            }))
        : [],
      specialtyItems: Array.isArray(parsed.orderData?.specialtyItems)
        ? parsed.orderData.specialtyItems
            .filter((sp: any) => sp && sp.itemName && sp.quantity > 0)
            .map((sp: any) => ({
              itemName: sp.itemName,
              quantity: sp.quantity,
              flavor: sp.flavor || undefined,
              size: sp.size || undefined,
              decorations: sp.decorations || undefined,
              designRequests: sp.designRequests || undefined,
            }))
        : [],
    };

    const hasOrderContent = cleanedOrderData.items.length > 0 || (cleanedOrderData.specialtyItems && cleanedOrderData.specialtyItems.length > 0);

    const isOrderComplete = Boolean(
      cleanedOrderData.customerName &&
      cleanedOrderData.contactInfo &&
      cleanedOrderData.pickupDate &&
      hasOrderContent
    );

    res.json({
      friendlyReply: parsed.friendlyReply || "Thanks for messaging Vendel Bakes! How can I help with your sweet order today? 🧁",
      orderData: cleanedOrderData,
      isOrderComplete: isOrderComplete,
    });
  } catch (error: any) {
    console.error("Error in /api/chat:", error);
    // Graceful fallback response on error
    const lastUserMsg = req.body?.messages?.[req.body.messages.length - 1]?.content || "";
    const fallback = generateFallbackResponse(lastUserMsg, req.body?.currentOrderData);
    res.json(fallback);
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Vendel Bakes Assistant server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
