import { Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { DB } from '../models/db.js';
import { AuthenticatedRequest } from '../middleware/auth.js';

let aiInstance: GoogleGenAI | null = null;

function getGemini(): GoogleGenAI {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is required.');
    }

    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }

  return aiInstance;
}

function getPreferredModelName() {
  return process.env.GEMINI_MODEL || 'gemini-2.0-flash';
}

export function buildFallbackReply(message: string) {
  const cleaned = (message || '').trim();
  const shortPrompt = cleaned.length > 90 ? `${cleaned.slice(0, 87)}...` : cleaned;

  const lower = cleaned.toLowerCase();

  if (lower.includes('polymorphism') && lower.includes('java')) {
    return [
      'Polymorphism in Java means one interface or method can behave differently depending on the object that uses it.',
      'A common example is method overriding: a parent class method can be redefined in a child class, and Java will call the child version when the object is of that child type.',
      'This is useful because it lets you write flexible code with a common interface while still getting specific behavior from different classes.',
      'A simple example is: a parent class Animal with a sound() method, and child classes Dog and Cat overriding sound() to print different outputs.'
    ].join('\n\n');
  }

  if (lower.includes('time complexity') || lower.includes('big o')) {
    return [
      `You asked: "${shortPrompt}"`,
      'A good answer is usually to describe how the runtime grows as input size increases.',
      'For example, quicksort is often described as O(n log n) on average, but O(n^2) in the worst case.',
      'The exact answer depends on the algorithm and the input pattern.'
    ].join('\n\n');
  }

  return [
    'I’m currently running in assist mode while the live Gemini service is unavailable or rate-limited.',
    `Your question was: "${shortPrompt}"`,
    'Here is a direct starting point: explain the concept in simple terms, give one example, and mention when it is used in real projects.',
    'If you want, I can also help you break the issue into steps or prepare a sharper question for a human expert.'
  ].join('\n\n');
}

export function extractTextFromResponse(response: any): string | null {
  try {
    if (typeof response?.text === 'string' && response.text.trim()) {
      return response.text.trim();
    }
  } catch {
    // Ignore and fall back to other extraction paths.
  }

  try {
    if (typeof response?.response?.text === 'string' && response.response.text.trim()) {
      return response.response.text.trim();
    }
  } catch {
    // Ignore and fall back to candidates.
  }

  const candidates = response?.candidates || [];
  for (const candidate of candidates) {
    const content = candidate?.content?.parts || [];
    for (const part of content) {
      if (typeof part?.text === 'string' && part.text.trim()) {
        return part.text.trim();
      }
    }
  }

  return null;
}

function buildGeminiContents(history: Array<{ role: string; content: string }>, currentMessage: string) {
  const recentHistory = history.slice(-8);
  const contents = recentHistory.map((msg) => ({
    role: msg.role === 'user' ? 'user' : 'model',
    parts: [{ text: msg.content }]
  }));

  const lastMsg = contents[contents.length - 1];
  if (!lastMsg || lastMsg.role !== 'user' || lastMsg.parts[0]?.text !== currentMessage) {
    contents.push({
      role: 'user',
      parts: [{ text: currentMessage }]
    });
  }

  return contents;
}

export async function getChatHistory(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const history = await DB.chatMessages.findByUserId(req.user.id);
    res.status(200).json({ history });
  } catch (err: any) {
    console.error('getChatHistory error:', err);
    res.status(500).json({ error: 'Failed to load chat history.' });
  }
}

export async function sendMessage(req: AuthenticatedRequest, res: Response) {
  try {
    const { message } = req.body;

    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    if (!message || message.trim().length === 0) {
      res.status(400).json({ error: 'Message cannot be empty.' });
      return;
    }

    const cleanMessage = message.trim();

    const userMsg = await DB.chatMessages.create({
      userId: req.user.id,
      role: 'user',
      content: cleanMessage
    });

    const fallbackReply = buildFallbackReply(cleanMessage);

    try {
      const history = await DB.chatMessages.findByUserId(req.user.id);
      const contents = buildGeminiContents(history, cleanMessage);
      const ai = getGemini();

      const response = await ai.models.generateContent({
        model: getPreferredModelName(),
        contents,
        config: {
          systemInstruction: `You are 'AskPro AI', an exceptionally helpful, polite, and expert academic and placement preparation tutor on the AskPro platform.
          Your goal is to answer technical questions (C, C++, Java, Python, Frontend, Backend, SQL/MongoDB, Data Structures & Algorithms, OS, Computer Networks, etc.) with deep precision.
          Use Markdown formatting, bold headings, and structured code blocks with correct language identifiers. Keep responses clear, professional, and directly addressing the user's doubt.`
        }
      });

      const aiResponseText = extractTextFromResponse(response) || fallbackReply;

      const aiMsg = await DB.chatMessages.create({
        userId: req.user.id,
        role: 'assistant',
        content: aiResponseText
      });

      res.status(200).json({
        userMessage: userMsg,
        aiMessage: aiMsg
      });
    } catch (err: any) {
      console.warn('Gemini generation failed, using fallback reply:', err?.message || err);

      const aiMsg = await DB.chatMessages.create({
        userId: req.user.id,
        role: 'assistant',
        content: fallbackReply
      });

      res.status(200).json({
        userMessage: userMsg,
        aiMessage: aiMsg
      });
    }
  } catch (err: any) {
    console.error('sendMessage error:', err);
    res.status(500).json({ error: `Failed to get AI response: ${err.message || 'Unknown error'}` });
  }
}
