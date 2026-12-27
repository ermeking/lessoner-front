import type {
  UseMutationOptions,
  UseQueryOptions,
} from "@tanstack/react-query";
import type { z } from "zod";
import * as hooks from "@/gen/hooks";
import * as schemas from "@/gen/zod";
import type { ApiError } from "@/lib/api/errors";
import type { Entity } from "./entities";

/** Fields of an entity as the form sees them. */
export type Values = Record<string, unknown>;
type Path = { path: { id: string } };

interface EntityApi {
  get: (options: Path) => UseQueryOptions<Values & { id: string }, ApiError>;
  create: () => UseMutationOptions<{ id: string }, ApiError, { body: Values }>;
  update: () => UseMutationOptions<
    { id: string },
    ApiError,
    Path & { body: Values }
  >;
  remove: () => UseMutationOptions<unknown, ApiError, Path>;
  createSchema: z.ZodType;
  updateSchema: z.ZodType;
}

/**
 * The generated functions of the five entities behind one shape. The types of the bodies differ, the
 * forms check them with the generated schemas, so here they are joined through `unknown`.
 */
export const ENTITY_API = {
  tracks: {
    get: hooks.adminContentGetTrackQueryOptions,
    create: hooks.adminContentCreateTrackMutationOptions,
    update: hooks.adminContentUpdateTrackMutationOptions,
    remove: hooks.adminContentDeleteTrackMutationOptions,
    createSchema: schemas.createTrackDtoSchema,
    updateSchema: schemas.updateTrackDtoSchema,
  },
  courses: {
    get: hooks.adminContentGetCourseQueryOptions,
    create: hooks.adminContentCreateCourseMutationOptions,
    update: hooks.adminContentUpdateCourseMutationOptions,
    remove: hooks.adminContentDeleteCourseMutationOptions,
    createSchema: schemas.createCourseDtoSchema,
    updateSchema: schemas.updateCourseDtoSchema,
  },
  modules: {
    get: hooks.adminContentGetModuleQueryOptions,
    create: hooks.adminContentCreateModuleMutationOptions,
    update: hooks.adminContentUpdateModuleMutationOptions,
    remove: hooks.adminContentDeleteModuleMutationOptions,
    createSchema: schemas.createModuleDtoSchema,
    updateSchema: schemas.updateModuleDtoSchema,
  },
  lessons: {
    get: hooks.adminContentGetLessonQueryOptions,
    create: hooks.adminContentCreateLessonMutationOptions,
    update: hooks.adminContentUpdateLessonMutationOptions,
    remove: hooks.adminContentDeleteLessonMutationOptions,
    createSchema: schemas.createLessonDtoSchema,
    updateSchema: schemas.updateLessonDtoSchema,
  },
  exercises: {
    get: hooks.adminContentGetExerciseQueryOptions,
    create: hooks.adminContentCreateExerciseMutationOptions,
    update: hooks.adminContentUpdateExerciseMutationOptions,
    remove: hooks.adminContentDeleteExerciseMutationOptions,
    createSchema: schemas.createExerciseDtoSchema,
    updateSchema: schemas.updateExerciseDtoSchema,
  },
} as unknown as Record<Entity, EntityApi>;
