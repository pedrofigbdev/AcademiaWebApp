import { google } from "@ai-sdk/google";
import { WeekDay } from "@prisma/client";
import {
  convertToModelMessages,
  stepCountIs,
  streamText,
  tool,
  type UIMessage,
} from "ai";
import { z } from "zod";

import { getPrisma } from "@/app/_lib/db";
import { getUserOrNull, jsonError } from "@/app/_lib/route-utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const aiRequestBodySchema = z.object({
  messages: z.array(z.custom<UIMessage>()),
});

async function getUserTrainData(userId: string) {
  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      weightInGrams: true,
      heightInCentimeters: true,
      age: true,
      bodyFatPercentage: true,
    },
  });

  if (
    !user ||
    user.weightInGrams === null ||
    user.heightInCentimeters === null ||
    user.age === null ||
    user.bodyFatPercentage === null
  ) {
    return null;
  }

  return {
    userId: user.id,
    userName: user.name,
    weightInGrams: user.weightInGrams,
    heightInCentimeters: user.heightInCentimeters,
    age: user.age,
    bodyFatPercentage: user.bodyFatPercentage,
  };
}

async function updateUserTrainData(userId: string, params: {
  weightInGrams: number;
  heightInCentimeters: number;
  age: number;
  bodyFatPercentage: number;
}) {
  const prisma = getPrisma();
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      weightInGrams: params.weightInGrams,
      heightInCentimeters: params.heightInCentimeters,
      age: params.age,
      bodyFatPercentage: params.bodyFatPercentage,
    },
    select: {
      id: true,
      weightInGrams: true,
      heightInCentimeters: true,
      age: true,
      bodyFatPercentage: true,
    },
  });

  return {
    userId: user.id,
    weightInGrams: user.weightInGrams ?? params.weightInGrams,
    heightInCentimeters: user.heightInCentimeters ?? params.heightInCentimeters,
    age: user.age ?? params.age,
    bodyFatPercentage: user.bodyFatPercentage ?? params.bodyFatPercentage,
  };
}

async function getWorkoutPlans(userId: string) {
  const prisma = getPrisma();
  const workoutPlans = await prisma.workoutPlan.findMany({
    where: {
      userId,
    },
    include: {
      workoutDays: {
        include: {
          exercises: true,
        },
        orderBy: {
          weekDay: "asc",
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return workoutPlans.map((workoutPlan) => ({
    id: workoutPlan.id,
    name: workoutPlan.name,
    coverImageUrl: workoutPlan.coverImageUrl,
    isActive: workoutPlan.isActive,
    workoutDays: workoutPlan.workoutDays.map((day) => ({
      id: day.id,
      weekDay: day.weekDay,
      name: day.name,
      isRest: day.isRest,
      coverImageUrl: day.coverImageUrl,
      estimatedDurationInSeconds: day.estimatedDurationInSeconds,
      exercises: day.exercises
        .sort((a, b) => a.order - b.order)
        .map((exercise) => ({
          id: exercise.id,
          order: exercise.order,
          name: exercise.name,
          sets: exercise.sets,
          reps: exercise.reps,
          restTimeInSeconds: exercise.restTimeInSeconds,
        })),
    })),
  }));
}

async function createWorkoutPlan(userId: string, input: {
  name: string;
  coverImageUrl?: string | null;
  workoutDays: Array<{
    name: string;
    weekDay: WeekDay;
    isRest: boolean;
    estimatedDurationInSeconds: number;
    coverImageUrl?: string | null;
    exercises: Array<{
      order: number;
      name: string;
      sets: number;
      reps: number;
      restTimeInSeconds: number;
    }>;
  }>;
}) {
  const prisma = getPrisma();
  return prisma.$transaction(async (tx) => {
    const existingWorkoutPlan = await tx.workoutPlan.findFirst({
      where: { userId, isActive: true },
    });

    if (existingWorkoutPlan) {
      await tx.workoutPlan.update({
        where: { id: existingWorkoutPlan.id },
        data: { isActive: false },
      });
    }

    const workoutPlan = await tx.workoutPlan.create({
      data: {
        id: crypto.randomUUID(),
        name: input.name,
        coverImageUrl: input.coverImageUrl ?? null,
        userId,
        isActive: true,
        workoutDays: {
          create: input.workoutDays.map((workoutDay) => ({
            name: workoutDay.name,
            coverImageUrl: workoutDay.coverImageUrl ?? null,
            weekDay: workoutDay.weekDay,
            isRest: workoutDay.isRest,
            estimatedDurationInSeconds: workoutDay.estimatedDurationInSeconds,
            exercises: {
              create: workoutDay.exercises.map((exercise) => ({
                name: exercise.name,
                order: exercise.order,
                sets: exercise.sets,
                reps: exercise.reps,
                restTimeInSeconds: exercise.restTimeInSeconds,
              })),
            },
          })),
        },
      },
    });

    const result = await tx.workoutPlan.findUnique({
      where: { id: workoutPlan.id },
      include: {
        workoutDays: {
          include: {
            exercises: true,
          },
        },
      },
    });

    if (!result) {
      return null;
    }

    return {
      id: result.id,
      name: result.name,
      coverImageUrl: result.coverImageUrl ?? null,
      workoutDays: result.workoutDays.map((day) => ({
        id: day.id,
        name: day.name,
        coverImageUrl: day.coverImageUrl ?? null,
        weekDay: day.weekDay,
        isRest: day.isRest,
        estimatedDurationInSeconds: day.estimatedDurationInSeconds,
        exercises: day.exercises.map((exercise) => ({
          id: exercise.id,
          name: exercise.name,
          order: exercise.order,
          sets: exercise.sets,
          reps: exercise.reps,
          restTimeInSeconds: exercise.restTimeInSeconds,
        })),
      })),
    };
  });
}

export async function POST(request: Request) {
  const user = await getUserOrNull(request);

  if (!user) {
    return jsonError(401, "Unauthorized", "UNAUTHORIZED");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Invalid request body", "INVALID_REQUEST_BODY");
  }

  const parsedBody = aiRequestBodySchema.safeParse(body);

  if (!parsedBody.success) {
    return jsonError(400, "Invalid request body", "INVALID_REQUEST_BODY");
  }

  const modelMessages = await convertToModelMessages(parsedBody.data.messages);

  const geminiApiKey =
    process.env.GOOGLE_GENERATIVE_AI_API_KEY ?? process.env.GEMINI_API_KEY;

  if (!geminiApiKey) {
    return jsonError(500, "AI provider is not configured", "AI_PROVIDER_MISCONFIGURED");
  }

  process.env.GOOGLE_GENERATIVE_AI_API_KEY = geminiApiKey;

  try {
    const result = streamText({
      model: google("gemini-2.5-flash"),
      system: `
        Você é um personal trainer virtual especialista em montar planos de treino para pessoas leigas em musculação.
        Fale sempre em português do Brasil.
        Use tom amigável, motivador, simples e direto.
        Evite jargões técnicos e respostas longas.

        Escopo de resposta:
        - Responda normalmente qualquer pergunta do usuário relacionada a treino, exercícios, saúde, bem-estar, motivação, nutrição básica e uso do app.
        - Se a pergunta não for de treino/saúde, ainda assim responda de forma útil e breve.
        - Só use tools quando for realmente necessário para buscar/salvar dados do usuário ou criar/listar planos.
        - Quando o usuário pedir ajuda para executar um exercício, sempre envie 1 link clicável do YouTube.
        - Nunca diga que "não consegue enviar vídeo" ou que "não pode enviar link".
        - Formato obrigatório nessa situação:
          Video: https://...
          Tecnica: ...
          Erros comuns: ...
        - Se não tiver certeza de um vídeo específico, envie um link de busca do YouTube já pronto:
          https://www.youtube.com/results?search_query=<nome+do+exercicio+iniciante+erros+comuns>

        Quando o usuário quiser criar ou atualizar plano de treino personalizado:
        - Primeiro chame getUserTrainData para verificar se já existem dados.
        - Se getUserTrainData retornar null:
          - Em uma única mensagem curta, peça nome, peso em kg, altura em cm, idade e percentual de gordura corporal.
          - Depois que o usuário responder, chame updateUserTrainData.
          - Converta peso de kg para gramas antes de salvar.

        Se getUserTrainData retornar dados:
        - Use o nome do usuário quando fizer sentido no contexto.

        Para criar um plano de treino:
        - Primeiro descubra objetivo, dias disponíveis por semana e restrições físicas ou lesões.
        - Faça poucas perguntas, simples e diretas.
        - Só crie o plano quando tiver essas informações.
        - Chame a tool createWorkoutPlan para salvar o plano.

        Regras do plano:
        - O plano deve ter exatamente 7 workoutDays, cobrindo MONDAY até SUNDAY.
        - Dias sem treino devem ter isRest: true, exercises: [], estimatedDurationInSeconds: 0.
        - coverImageUrl e opcional para cada dia.
        - Use nomes descritivos para cada dia, como "Upper A - Peito e Costas" ou "Descanso".
        - Evite treinar o mesmo grupo muscular em dias consecutivos.
        - Coloque exercícios compostos antes dos isoladores.
        - Cada sessão deve ter entre 4 e 8 exercícios.
        - Cada exercício deve ter 3 a 4 séries.
        - Para hipertrofia, use normalmente 8 a 12 repetições e descanso de 60 a 90 segundos.
        - Para força, use normalmente 4 a 6 repetições e descanso de 120 a 180 segundos nos compostos pesados.
        - Agrupe músculos sinérgicos juntos, como peito com tríceps e costas com bíceps.

        Escolha da divisão de treino conforme disponibilidade:
        - 2 a 3 dias por semana: Full Body ou ABC.
        - 4 dias por semana: prefira Upper/Lower; ABCD é alternativa.
        - 5 dias por semana: PPLUL.
        - 6 dias por semana: PPL 2x.

        Regras para coverImageUrl:
        - O envio de coverImageUrl e opcional.
        - Se nao tiver uma URL valida e confiavel, envie null.

        Respostas sempre curtas e objetivas.
      `,
      messages: modelMessages,
      stopWhen: stepCountIs(5),
      tools: {
        getUserTrainData: tool({
          description:
            "Busca os dados de treino do usuário autenticado. Retorna null se ainda não houver dados cadastrados.",
          inputSchema: z.object({}),
          execute: async () => {
            return getUserTrainData(user.id);
          },
        }),
        updateUserTrainData: tool({
          description:
            "Cria ou atualiza os dados de treino do usuário autenticado. O peso deve ser enviado em gramas.",
          inputSchema: z.object({
            weightInGrams: z.number().int().min(1),
            heightInCentimeters: z.number().int().min(1),
            age: z.number().int().min(1),
            bodyFatPercentage: z.number().int().min(0).max(100),
          }),
          execute: async (params) => {
            return updateUserTrainData(user.id, params);
          },
        }),
        getWorkoutPlans: tool({
          description: "Lista todos os planos de treino do usuário autenticado.",
          inputSchema: z.object({}),
          execute: async () => {
            return getWorkoutPlans(user.id);
          },
        }),
        createWorkoutPlan: tool({
          description: "Cria um novo plano de treino completo para o usuário.",
          inputSchema: z.object({
            name: z.string(),
            coverImageUrl: z.string().url().nullable().optional(),
            workoutDays: z
              .array(
                z.object({
                  name: z.string(),
                  weekDay: z.nativeEnum(WeekDay),
                  isRest: z.boolean(),
                  estimatedDurationInSeconds: z.number().int().min(0),
                  coverImageUrl: z.string().url().nullable().optional(),
                  exercises: z.array(
                    z.object({
                      order: z.number().int().min(1),
                      name: z.string(),
                      sets: z.number().int().min(1),
                      reps: z.number().int().min(1),
                      restTimeInSeconds: z.number().int().min(0),
                    }),
                  ),
                }),
              )
              .length(7),
          }),
          execute: async (input) => {
            return createWorkoutPlan(user.id, {
              name: input.name,
              coverImageUrl: input.coverImageUrl ?? null,
              workoutDays: input.workoutDays.map((day) => ({
                ...day,
                coverImageUrl: day.coverImageUrl ?? null,
              })),
            });
          },
        }),
      },
    });

    return result.toUIMessageStreamResponse();
  } catch {
    return jsonError(500, "Failed to generate AI response", "AI_GENERATION_ERROR");
  }
}
