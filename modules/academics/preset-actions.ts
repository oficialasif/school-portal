"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireSchoolActionRole } from "@/lib/auth/session";

const subjectItemSchema = z.object({
  code: z.string().trim().min(1).max(20),
  name: z.string().trim().min(1).max(120),
  nameBn: z.string().trim().max(120).optional(),
  maxMarks: z.number().int().min(10).max(500).default(100),
  isOptional: z.boolean().default(false),
});

const classItemSchema = z.object({
  name: z.string().trim().min(1).max(40),
  nameBn: z.string().trim().max(60).optional(),
  level: z.enum(["PRIMARY", "SECONDARY", "HIGHER_SECONDARY"]).default("SECONDARY"),
  sortOrder: z.number().int().min(0).max(99).default(0),
  sections: z.array(z.string().trim().min(1).max(20)).max(20),
  subjects: z.array(subjectItemSchema).max(60),
});

const publishPresetSchema = z.object({
  classes: z.array(classItemSchema).min(1).max(20),
});

export type PublishCurriculumInput = z.infer<typeof publishPresetSchema>;

export async function publishCurriculumPresetAction(input: PublishCurriculumInput) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false as const, error: "Unauthorized" };

  const parsed = publishPresetSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid curriculum selection",
    };
  }

  const schoolId = actor.schoolId;

  let createdClasses = 0;
  let createdSections = 0;
  let createdSubjects = 0;

  try {
    await prisma.$transaction(async (tx) => {
      const existingClasses = await tx.schoolClass.findMany({
        where: { schoolId },
        select: { id: true, name: true },
      });
      const classMap = new Map(existingClasses.map((c) => [c.name.toLowerCase(), c.id]));

      for (const item of parsed.data.classes) {
        let classId = classMap.get(item.name.toLowerCase());

        if (!classId) {
          const created = await tx.schoolClass.create({
            data: {
              schoolId,
              name: item.name,
              nameBn: item.nameBn || null,
              level: item.level,
              sortOrder: item.sortOrder,
            },
            select: { id: true },
          });
          classId = created.id;
          classMap.set(item.name.toLowerCase(), classId);
          createdClasses += 1;
        }

        const uniqueSections = Array.from(
          new Set(item.sections.map((s) => s.trim().toUpperCase()).filter(Boolean))
        );
        if (uniqueSections.length > 0) {
          const secResult = await tx.section.createMany({
            data: uniqueSections.map((name) => ({
              schoolId,
              classId: classId!,
              name,
            })),
            skipDuplicates: true,
          });
          createdSections += secResult.count;
        }

        if (item.subjects.length > 0) {
          const dedupedSubjects = new Map<
            string,
            z.infer<typeof subjectItemSchema>
          >();
          for (const sub of item.subjects) {
            dedupedSubjects.set(sub.code.trim().toUpperCase(), sub);
          }

          const subResult = await tx.subject.createMany({
            data: Array.from(dedupedSubjects.values()).map((sub) => ({
              schoolId,
              classId: classId!,
              code: sub.code.trim().toUpperCase(),
              name: sub.name.trim(),
              nameBn: sub.nameBn?.trim() || null,
              maxMarks: sub.maxMarks,
              isOptional: sub.isOptional,
            })),
            skipDuplicates: true,
          });
          createdSubjects += subResult.count;
        }
      }

      await tx.auditLog.create({
        data: {
          schoolId,
          actorId: actor.userId,
          action: "CURRICULUM_PRESET_PUBLISHED",
          entityType: "SchoolClass",
          metadata: {
            requestedClasses: parsed.data.classes.length,
            createdClasses,
            createdSections,
            createdSubjects,
          },
        },
      });
    });

    revalidatePath("/principal");
    revalidatePath("/principal/academics");
    revalidatePath("/principal/groups");
    revalidatePath("/teacher");

    return {
      ok: true as const,
      createdClasses,
      createdSections,
      createdSubjects,
    };
  } catch (err) {
    console.error("publishCurriculumPresetAction error:", err);
    return {
      ok: false as const,
      error: "Failed to publish selected curriculum. Please try again.",
    };
  }
}

export async function deleteSubjectAction(id: string) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false as const, error: "Unauthorized" };

  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false as const, error: "Invalid subject ID" };
  }

  const schoolId = actor.schoolId;
  const usedMarks = await prisma.mark.count({ where: { schoolId, subjectId: id } });
  if (usedMarks > 0) {
    return { ok: false as const, error: "Cannot delete subject with recorded marks" };
  }

  await prisma.subject.deleteMany({ where: { id, schoolId } });
  revalidatePath("/principal/academics");
  revalidatePath("/principal");
  revalidatePath("/teacher");
  return { ok: true as const };
}

export async function deleteSectionAction(id: string) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false as const, error: "Unauthorized" };

  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false as const, error: "Invalid section ID" };
  }

  const schoolId = actor.schoolId;
  const used = await prisma.enrollment.count({ where: { schoolId, sectionId: id } });
  if (used > 0) {
    return { ok: false as const, error: "Cannot delete section with enrolled students" };
  }

  await prisma.section.deleteMany({ where: { id, schoolId } });
  revalidatePath("/principal/academics");
  revalidatePath("/principal");
  revalidatePath("/teacher");
  return { ok: true as const };
}
