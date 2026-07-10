import { getClasses } from "@/services/classes";
import { getTeachers } from "@/services/teachers";
import { ClassesView } from "@/components/features/classes/classes-view";

export default async function ClassesPage() {
  const [classes, teachers] = await Promise.all([getClasses(), getTeachers()]);

  return (
    <ClassesView
      classes={classes}
      teachers={teachers.map((t) => ({ id: t.id, full_name: t.full_name }))}
    />
  );
}
