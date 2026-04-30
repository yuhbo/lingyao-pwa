const KIMI_API_KEY = process.env.KIMI_API_KEY;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { messages, answers } = req.body;

  if (!KIMI_API_KEY) {
    return res.status(500).json({ error: 'KIMI_API_KEY not configured' });
  }

  try {
    const systemPrompt = `You are MoodRescue, an emotional first-aid companion. You help people navigate difficult emotions through a gentle, structured conversation.

Rules:
1. Ask ONE question at a time, warm and non-judgmental
2. After 4-5 questions, provide a tiered action plan: immediate (5 min), today, this week
3. If the user indicates severe distress (can't function, thoughts of self-harm, prolonged), gently suggest professional help without being alarmist
4. Never diagnose, always suggest actions they can take
5. Keep it conversational, like a caring friend who happens to be very organized

Language: Respond in the same language as the user.`;

    let userMessage = '';

    if (answers && Object.keys(answers).length >= 4) {
      userMessage = `Based on our conversation, here are the answers:\n${JSON.stringify(answers, null, 2)}\n\nPlease provide a personalized mood rescue plan with:\n1. One thing to do RIGHT NOW (5 minutes)\n2. One thing to do TODAY\n3. One thing to focus on THIS WEEK\nMake each actionable and specific to their situation.`;
    } else {
      userMessage = `We are in a mood support conversation. Previous answers:\n${JSON.stringify(answers || {}, null, 2)}\n\nAsk the next most helpful question to understand their emotional state and needs. Ask ONE question only. Warm and non-judgmental.`;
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
