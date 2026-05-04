import { redirect } from "next/navigation";
import {
  getServerSession,
  hasServerSessionCookie,
} from "@/app/_lib/auth-server";
import { getTrainData } from "@/app/_lib/api/fetch-generated";
import { hasCompleteTrainingData } from "@/app/_lib/profile-training-data";
import { HomeBottomNav } from "@/app/_components/home-bottom-nav";
import { ProfilePageContent } from "@/app/perfil/_components/profile-page-content";

export default async function ProfilePage() {
  if (!(await hasServerSessionCookie())) {
    redirect("/auth");
  }

  const [session, trainingDataResponse] = await Promise.all([
    getServerSession(),
    getTrainData(),
  ]);

  if (trainingDataResponse.status === 401) {
    redirect("/auth");
  }

  const apiTrainingData = (() => {
    if (trainingDataResponse.status !== 200) {
      return null;
    }

    const responseData = trainingDataResponse.data;

    if (!hasCompleteTrainingData(responseData)) {
      return null;
    }

    return {
      weightInKilograms: responseData.weightInGrams / 1000,
      heightInCentimeters: responseData.heightInCentimeters,
      bodyFatPercentage: responseData.bodyFatPercentage,
      age: responseData.age,
    };
  })();

  return (
    <>
      <ProfilePageContent
        userName={session?.user.name ?? "Usuario"}
        userImageUrl={session?.user.image ?? null}
        trainingData={apiTrainingData}
      />
      <HomeBottomNav activeTab="profile" />
    </>
  );
}
