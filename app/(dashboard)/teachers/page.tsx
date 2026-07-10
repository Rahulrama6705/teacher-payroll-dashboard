import { getTeachers } from "@/services/teachers";
import { TeachersView } from "@/components/features/teachers/teachers-view";

export default async function TeachersPage() {
  const teachers = await getTeachers();
  return <TeachersView teachers={teachers} />;
}
