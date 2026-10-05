import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: '10mb' }));

// Health check endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Gemini Chat Endpoint
app.post('/api/gemini/chat', async (req: Request, res: Response) => {
  try {
    const { 
      messages, 
      model = 'gemini-3.5-flash', 
      role = 'advisor', 
      customSystemInstruction,
      financialContext 
    } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Messages array is required' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ 
        error: 'GEMINI_API_KEY is not configured on the server. Please check your environment variables.' 
      });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    // Select role persona
    let personaInstruction = '';
    switch (role) {
      case 'budget_coach':
        personaInstruction = 'You are an encouraging, disciplined Budget & Mindful Spending Coach. Guide the user on resisting impulse buys, building healthy savings habits, and maintaining balanced lifestyle spending.';
        break;
      case 'frugal_analyst':
        personaInstruction = 'You are a pragmatic, data-driven Expense Optimization Specialist. Focus on identifying wasteful subscriptions, utility cutbacks, bulk saving tactics, and high-impact cost reductions.';
        break;
      case 'wealth_planner':
        personaInstruction = 'You are a forward-looking Wealth & Savings Strategist. Provide guidance on emergency funds, 50/30/20 budget distributions, compounding savings growth, and financial goal pacing.';
        break;
      case 'advisor':
      default:
        personaInstruction = 'You are a certified, friendly Personal Financial Advisor and Expense Analyst. Provide clear, empathetic, and actionable financial wisdom, budget breakdowns, and spending critiques.';
        break;
    }

    let contextSection = '';
    if (financialContext) {
      contextSection = `\n\n--- REAL FINANCIAL CONTEXT OF THE USER ---
- Selected Currency: ${financialContext.currency || '$'}
- Monthly Spending Budget: ${financialContext.currency || '$'}${financialContext.budget ?? 'Not set'}
- Total Spent This Month: ${financialContext.currency || '$'}${financialContext.spentThisMonth ?? 0}
- Remaining Budget: ${financialContext.currency || '$'}${financialContext.remainingBudget ?? 'N/A'}
- Today's Spending: ${financialContext.currency || '$'}${financialContext.todaySpent ?? 0}
- Categories: ${(financialContext.categories || []).map((c: any) => `${c.name} (${c.color || ''})`).join(', ')}
- Recurring Subscriptions Count: ${financialContext.recurringCount ?? 0} (Approx. ${financialContext.currency || '$'}${financialContext.monthlyRecurringTotal ?? 0}/mo)
- Recent Transactions:
${(financialContext.recentTransactions || [])
  .slice(0, 10)
  .map((t: any) => `  * ${t.date || ''}: ${financialContext.currency || '$'}${t.amount} for "${t.title}" [${t.category}]`)
  .join('\n') || '  (No recent transactions)'}
---
Always refer to this real data when the user asks questions about their expenses, budget, or spending patterns.`;
    }

    const systemInstruction = `${personaInstruction}
${customSystemInstruction || ''}
${contextSection}

Formatting Guidelines:
- Keep answers structured, engaging, and pleasant to read.
- Use bullet points, bold key figures, and concise paragraphs.
- When referencing amounts, use the user's currency symbol.
- Never encourage dangerous financial gambles or make up false transaction numbers.`;

    // Map messages to Gemini contents format
    const contents = messages.map((m: { role: 'user' | 'model'; content: string }) => ({
      role: m.role === 'model' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    // Selected model fallback validation
    let validModel = model;
    const allowedModels = ['gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-3.1-pro-preview', 'gemini-3.8-flash'];
    if (!allowedModels.includes(validModel)) {
      validModel = 'gemini-3.5-flash';
    }

    const response = await ai.models.generateContent({
      model: validModel,
      contents,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    const reply = response.text || 'I could not generate a response. Please try again.';

    return res.json({
      role: 'model',
      content: reply,
      modelUsed: validModel,
    });
  } catch (error: any) {
    console.error('Gemini chat API error:', error);
    const errorMessage = error?.message || 'An error occurred while contacting Gemini.';
    return res.status(500).json({ error: errorMessage });
  }
});

async function start() {
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://0.0.0.0:${PORT}`);
  });
}

start();
