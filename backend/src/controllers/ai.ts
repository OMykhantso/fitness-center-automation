import { Response } from 'express';
import { anthropic } from '../server';
import { AuthenticatedRequest } from '../types';

const generateFallbackResponse = (userMessage: string): string => {
  const message = userMessage.toLowerCase();

  if (message.includes('розклад') || message.includes('клас')) {
    return 'Рекомендую перевірити розклад у розділі «Класи» та обрати заняття за рівнем: Початківець, Середній або Просунутий. Якщо підкажете вашу ціль, я запропоную 2-3 найкращі класи.';
  }

  if (message.includes('схуд') || message.includes('вага')) {
    return 'Для зниження ваги зазвичай добре працює комбінація: 3 силові тренування + 2 кардіо сесії на тиждень, а також дефіцит калорій. Починайте поступово і відстежуйте прогрес щотижня.';
  }

  if (message.includes('початк')) {
    return 'Для старту рекомендую 2-3 тренування на тиждень: базові силові вправи, легке кардіо та 1 відновлювальне заняття (наприклад, йога/стретчинг). Головне — стабільність і правильна техніка.';
  }

  return 'Я можу допомогти з тренуваннями, підбором класів, відновленням і загальними порадами по фітнесу. Напишіть вашу ціль (схуднення, набір мʼязів, витривалість) і ваш рівень підготовки.';
};

export const aiChat = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { message, context } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    if (!process.env.ANTHROPIC_API_KEY) {
      return res.json({ response: generateFallbackResponse(message) });
    }

    const systemPrompt = `Ви є експертом з фітнесу для фітнес-центру "FitCenter". 
    Допомагаєте членам з тренуваннями, мотивацією, поради.
    Відповідайте українською мовою.
    ${context ? `Контекст: ${context}` : ''}`;

    const response = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 1024,
      system: systemPrompt,
      messages: [{ role: 'user', content: message }],
    });

    const textContent = response.content.find((block) => block.type === 'text');
    const text = textContent && 'text' in textContent ? textContent.text : '';

    res.json({ response: text });
  } catch (error) {
    console.error('AI Chat error:', error);
    res.status(500).json({ error: 'Failed to process chat' });
  }
};
