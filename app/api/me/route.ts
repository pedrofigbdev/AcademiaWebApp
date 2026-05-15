import { getPrisma } from "@/app/_lib/db";
import { getUserOrNull, jsonError } from "@/app/_lib/route-utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getUserOrNull(request);

  if (!user) {
    return jsonError(401, "Unauthorized", "UNAUTHORIZED");
  }

  try {
    const prisma = getPrisma();
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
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
      !dbUser ||
      dbUser.weightInGrams === null ||
      dbUser.heightInCentimeters === null ||
      dbUser.age === null ||
      dbUser.bodyFatPercentage === null
    ) {
      return Response.json(null);
    }

    return Response.json({
      userId: dbUser.id,
      userName: dbUser.name,
      weightInGrams: dbUser.weightInGrams,
      heightInCentimeters: dbUser.heightInCentimeters,
      age: dbUser.age,
      bodyFatPercentage: dbUser.bodyFatPercentage,
    });
  } catch {
    return jsonError(500, "Internal server error", "INTERNAL_SERVER_ERROR");
  }
}
