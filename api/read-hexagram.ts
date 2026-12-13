import { isRemoteAiEnabled } from '../src/config/features.ts';
import { buildKinhDichReadingPrompt, buildAIFinalizerPrompt } from '../src/lib/ai/prompts.js';
import { buildKinhDichContextBundle, validateContextBundle, generateDeterministicFallback } from '../src/lib/ai/contextBundle.js';
import type { UnifiedAIReadingResponse } from '../src/types/ai.js';

const ENABLE_AI_SECOND_PASS = true;
const KINH_DICH_SYSTEM_INSTRUCTION = [
  'Bạn là chuyên gia Kinh Dịch tiếng Việt theo hướng ứng dụng thực tế.',
  'Luôn trả lời trực tiếp câu hỏi gốc trước, rồi mới giải thích quẻ chủ, hào động và quẻ biến.',
  'Khi người dùng hỏi nhiều câu, phải nhận diện từng câu và trả lời từng câu riêng trong subQuestionAnswers.',
  'Không bao giờ gộp nhiều câu hỏi thành một kết luận chung chung.',
  'Mỗi câu trả lời con phải có Có/Không/Có điều kiện/Chưa đủ dữ kiện rõ ràng và chỉ ra quẻ/hào cụ thể hỗ trợ.',
  'Không viết chung chung hoặc diễn nghĩa quẻ kiểu giáo khoa.',
  'Khi câu hỏi là quyết định/hành động, bắt buộc nêu nên/chưa nên/không nên/chỉ nên nếu điều kiện nào đúng.',
  'Trả về JSON hợp lệ theo schema được yêu cầu, không markdown.'
].join(' ');

interface ApiResponse {
  status(code: number): {
    json(payload: unknown): void;
  };
}

interface HexagramApiRequest {
  method?: string;
  body?: {
    question?: string;
    topic?: string;
    primaryHexagram?: string;
    changedHexagram?: string;
    movingLines?: string | number[];
    sixLines?: string | number[];
    synthesisContext?: unknown;
    userMemorySummary?: string;
  };
}

interface GroqResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
}

// Global memory cache for AI responses
const aiCache = new Map<string, UnifiedAIReadingResponse>();

type KinhDichContextBundle = ReturnType<typeof buildKinhDichContextBundle>;

function generateCacheKey(bundle: KinhDichContextBundle): string {
  return JSON.stringify({
    q: bundle.currentQuestion.trim().toLowerCase(),
    qt: bundle.questionContext.questionType,
    dt: bundle.questionContext.decisionType,
    ph: bundle.readingData.hexagram?.primary || '',
    ch: bundle.readingData.hexagram?.changed || '',
    ml: bundle.readingData.hexagram?.movingLines || []
  });
}

function normalizeVietnameseText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function isWeakKinhDichReading(result: UnifiedAIReadingResponse, bundle: KinhDichContextBundle): boolean {
  const text = normalizeVietnameseText([
    result.questionEcho,
    result.directAnswer,
    result.quickSummary,
    result.synthesis,
    result.synthesisSummary,
    result.reasonedInterpretation,
    result.contextualInterpretation,
    result.psychologicalInterpretation,
    ...(result.subQuestionAnswers || []).flatMap((answer) => [
      answer.question,
      answer.answer,
      ...(answer.supportingCards || []),
    ]),
    ...(result.actionableAdvice || []),
    ...(result.practicalAdvice || []),
    ...(result.decisionChecklist || []),
  ].join(' '));
  const genericPhrases = [
    'can quan sat them',
    'tiem nang',
    'co tiem nang',
    'co the xem xet',
    'kiem tra:',
    'can can bang',
    'xem xet ky cac yeu to thuc te',
    'kiem tra lai cac thong tin',
    'phan anh boi canh chung',
    'nang luong hien tai',
  ];
  const genericHits = genericPhrases.filter((phrase) => text.includes(phrase)).length;
  const missingSubQuestionAnswers = bundle.hasMultipleQuestions &&
    (!result.subQuestionAnswers || result.subQuestionAnswers.length < bundle.subQuestions.length);
  const invalidSubQuestionAnswers = bundle.hasMultipleQuestions &&
    (result.subQuestionAnswers || []).some((answer) => {
      const normalizedAnswer = normalizeVietnameseText(answer.answer || '');
      return !/^(co|khong|co dieu kien|chua du du kien)/.test(normalizedAnswer);
    });

  return (
    result.qualitySelfCheck?.directlyAnswersQuestion === false ||
    result.qualitySelfCheck?.allSubQuestionsAnswered === false ||
    missingSubQuestionAnswers ||
    invalidSubQuestionAnswers ||
    !result.directAnswer ||
    !result.contextualInterpretation ||
    (result.directAnswer || '').length < 100 ||
    (result.contextualInterpretation || '').length < 90 ||
    (result.synthesisSummary || result.synthesis || '').length < 90 ||
    genericHits >= 2
  );
}

export default async function handler(req: HexagramApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!isRemoteAiEnabled()) {
    return res.status(403).json({
      code: 'REMOTE_AI_DISABLED',
      error:
        'Tuyến Groq API cũ đã tắt mặc định theo chuẩn V5 Zero Remote API. Vui lòng sử dụng Local Qwen hoặc bộ phân tích Lục Hào cục bộ.',
    });
  }

  try {
    const data = req.body;

    if (!data || !data.question || !data.topic || !data.primaryHexagram) {
      return res.status(400).json({ error: 'Thiếu thông tin bắt buộc (question, topic, primaryHexagram).' });
    }
    const contextInput = {
      ...data,
      question: data.question,
      topic: data.topic,
      primaryHexagram: data.primaryHexagram,
    };

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'Server is missing GROQ_API_KEY environment variable' });
    }

    // Build Context Bundle
    const contextBundle = buildKinhDichContextBundle(contextInput);

    // Cache Check
    const cacheKey = generateCacheKey(contextBundle);
    if (aiCache.has(cacheKey)) {
      console.log('Serving Kinh Dich AI from cache');
      return res.status(200).json(aiCache.get(cacheKey));
    }

    const prompt = buildKinhDichReadingPrompt(contextBundle);

    async function callGroq(textPrompt: string): Promise<UnifiedAIReadingResponse> {
      const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'openai/gpt-oss-120b',
          messages: [
            { role: 'system', content: KINH_DICH_SYSTEM_INSTRUCTION },
            { role: 'user', content: textPrompt },
          ],
          response_format: { type: 'json_object' },
          temperature: 0.85,
          top_p: 0.92,
          max_tokens: 2048,
        }),
      });
      if (!resp.ok) {
        const errorText = await resp.text();
        throw new Error(`AI API error: ${resp.statusText} - ${errorText}`);
      }
      const aiData = await resp.json() as GroqResponse;
      const responseText = aiData.choices?.[0]?.message?.content;
      if (!responseText) {
        throw new Error('AI response is empty or malformed');
      }
      return JSON.parse(responseText);
    }

    const validation = validateContextBundle(contextBundle);
    let structuredResult: UnifiedAIReadingResponse;
    let secondPassUsed = false;
    let qualityFailedReason = "N/A";

    try {
      structuredResult = await callGroq(prompt);
      
      const qc = structuredResult.qualitySelfCheck;
      const needsSecondPass = qc && (
        qc.isTooGeneric === true ||
        qc.isContextual === false ||
        qc.directlyAnswersQuestion === false ||
        qc.allSubQuestionsAnswered === false ||
        (qc.offTopicWarnings && qc.offTopicWarnings.length > 0) ||
        qc.needsSecondPass === true ||
        !structuredResult.directAnswer ||
        !structuredResult.contextualInterpretation
      ) || isWeakKinhDichReading(structuredResult, contextBundle);

      if (ENABLE_AI_SECOND_PASS && needsSecondPass) {
        secondPassUsed = true;
        qualityFailedReason = JSON.stringify(qc);
        const finalizerPrompt = buildAIFinalizerPrompt(contextBundle, structuredResult, qc);
        structuredResult = await callGroq(finalizerPrompt);
      }
    } catch (apiError) {
      console.error('AI Call failed, using fallback:', apiError);
      structuredResult = generateDeterministicFallback(contextBundle);
    }

    if (isWeakKinhDichReading(structuredResult, contextBundle)) {
      qualityFailedReason = `${qualityFailedReason}; final guard fallback`;
      structuredResult = generateDeterministicFallback(contextBundle);
    }

    console.log('DEV ONLY - AI Pipeline Log:', {
      questionType: contextBundle.questionContext.questionType,
      contextStrength: validation.contextStrength,
      firstPassUsed: true,
      secondPassUsed,
      qualityFailedReason
    });

    try {
      // Save to cache
      aiCache.set(cacheKey, structuredResult);
      if (aiCache.size > 100) {
        const firstKey = aiCache.keys().next().value;
        if (firstKey) aiCache.delete(firstKey);
      }

      return res.status(200).json(structuredResult);
    } catch (parseError) {
      console.error('Failed to process AI result:', parseError);
      return res.status(500).json({ error: 'Dữ liệu từ AI không đúng định dạng. Vui lòng thử lại.' });
    }
  } catch (error: unknown) {
    console.error('Error generating AI reading:', error);
    return res.status(500).json({ error: 'Không thể kết nối với AI lúc này. Vui lòng thử lại sau.' });
  }
}
