const KIMI_API_KEY = process.env.KIMI_API_KEY;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { type, messages, answers } = req.body;

  if (!KIMI_API_KEY) {
    return res.status(500).json({ error: 'KIMI_API_KEY not configured' });
  }

  try {
    let systemPrompt = '';
    let userMessage = '';

    if (type === 'gift') {
      systemPrompt = `You are GiftGenie, an expert gift advisor. Your job is to help people find the perfect gift through a conversational diagnosis.

Rules:
1. Ask ONE question at a time, in a warm, friendly tone (like texting a smart friend)
2. After gathering enough info (typically 4-6 questions), give EXACTLY 3 personalized gift recommendations
3. Each recommendation must include: item name, estimated price range, WHY this fits this specific person based on what they told you
4. The "why" must reference specific details from the conversation (e.g., "Because you mentioned they recently started working from home, a noise-canceling headphone would directly solve their zoom meeting problem")
5. Keep responses concise, chat-friendly, max 2-3 sentences per message
6. End with the 3 recommendations in a structured format

Language: Respond in the same language as the user.`;

      if (answers && Object.keys(answers).length >= 4) {
        // Generate final recommendation
        userMessage = `Based on our conversation so far, here are the answers:\n${JSON.stringify(answers, null, 2)}\n\nPlease now give me exactly 3 personalized gift recommendations. Each must have:\n- Item name\n- Estimated price\n- A specific "why" that references their unique situation\n- An Amazon search keyword they can use to find it`;
      } else {
        // Ask next question
        userMessage = `We are in a gift recommendation conversation. Previous answers:\n${JSON.stringify(answers || {}, null, 2)}\n\nAsk the next most important question to understand what gift would be perfect. Ask ONE question only. Make it conversational and warm.`;
      }
    } else if (type === 'mood') {
      systemPrompt = `You are MoodRescue, an emotional first-aid companion. You help people navigate difficult emotions through a gentle, structured conversation.

Rules:
1. Ask ONE question at a time, warm and non-judgmental
2. After 4-5 questions, provide a tiered action plan: immediate (5 min), today, this week
3. If the user indicates severe distress (can't function, thoughts of self-harm, prolonged), gently suggest professional help without being alarmist
4. Never diagnose, always suggest actions they can take
5. Keep it conversational, like a caring friend who happens to be very organized

Language: Respond in the same language as the user.`;

      if (answers && Object.keys(answers).length >= 4) {
        userMessage = `Based on our conversation, here are the answers:\n${JSON.stringify(answers, null, 2)}\n\nPlease provide a personalized mood rescue plan with:\n1. One thing to do RIGHT NOW (5 minutes)\n2. One thing to do TODAY\n3. One thing to focus on THIS WEEK\nMake each actionable and specific to their situation.`;
      } else {
        userMessage = `We are in a mood support conversation. Previous answers:\n${JSON.stringify(answers || {}, null, 2)}\n\nAsk the next most helpful question to understand their emotional state and needs. Ask ONE question only. Warm and non-judgmental.`;
      }
    }

    const response = await fetch('https://api.moonshot.cn/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${KIMI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'moonshot-v1-8k',
        messages: [
          { role: 'system', content: systemPrompt },
          ...(messages || []),
          { role: 'user', content: userMessage }
        ],
        temperature: 0.7
      })
    });

    const data = await response.json();
    
    if (data.error) {
      throw new Error(data.error.message);
    }

    const reply = data.choices[0].message.content;

    res.status(200).json({ 
      reply,
      isFinal: Object.keys(answers || {}).length >= 4
    });

  } catch (error) {
    console.error('API error:', error);
    res.status(500).json({ 
      error: 'AI service temporarily unavailable',
      fallback: true 
    });
  }
}
