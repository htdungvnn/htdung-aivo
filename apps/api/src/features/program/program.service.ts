/**
 * The program of a user.
 *
 * The service resolves the program of a user: the template that fits their
 * goal, their experience and their equipment, adapted to the duration and to
 * the recovery.
 *
 * The service is the single place that reads the templates of D1 and the
 * profile of the onboarding, so the schedule of the week and the progression
 * of the report can never disagree about the program of the user.
 */

import {
  buildProgram,
  selectTemplate,
  type TemplateSelectionInput,
} from "@aivo/analytics";
import { PROGRAM_TEMPLATES, PROGRAM_TEMPLATE_VERSION } from "@aivo/coach-content";
import type {
  Equipment,
  Goal,
  MovementPattern,
  OnboardingProfile,
  ProgramDay,
  ProgramTemplate,
  TrainingExperience,
} from "@aivo/types";

import type { CatalogRepository, OnboardingRepository } from "../../db/types";

/**
 * The recovery of the user, as the program engine reads it.
 */
export type ProgramRecovery = "GOOD" | "MODERATE" | "LOW";

/**
 * The dependencies of the program service.
 */
export type ProgramServiceDependencies = {
  onboardingRepository: OnboardingRepository;
  /**
   * The repository of the common data of the product.
   *
   * It is optional: without it the templates of the package are used, so the
   * service stays usable without the catalog.
   */
  catalogRepository?: CatalogRepository | null;
};

/**
 * The program of a user.
 */
export class ProgramService {
  private readonly onboardingRepository: OnboardingRepository;
  private readonly catalogRepository: CatalogRepository | null;

  constructor(dependencies: ProgramServiceDependencies) {
    this.onboardingRepository = dependencies.onboardingRepository;
    this.catalogRepository = dependencies.catalogRepository ?? null;
  }

  /**
   * The templates of the programs.
   *
   * The rows of D1 win over the templates of the package, so the product can
   * edit a template without a release. A row whose version is older than the
   * version of the code is ignored, so a template can never drift silently.
   */
  async templates(): Promise<ProgramTemplate[]> {
    if (!this.catalogRepository) {
      return PROGRAM_TEMPLATES;
    }

    try {
      const rows = await this.catalogRepository.listProgramTemplates();

      const fresh = rows.filter((row) => row.version >= PROGRAM_TEMPLATE_VERSION);

      if (fresh.length === 0) {
        return PROGRAM_TEMPLATES;
      }

      return fresh.map((row) => ({
        id: row.id,
        focus: row.focus,
        daysPerWeek: row.daysPerWeek,
        days: row.days,
        version: row.version,
      }));
    } catch {
      // A database that cannot be read leaves the package templates in
      // place: the user still gets a plan.
      return PROGRAM_TEMPLATES;
    }
  }

  /**
   * The inputs of the selection of the program of a user.
   */
  async selectionInput(input: {
    userId: string;
    daysPerWeek: number;
    recovery: ProgramRecovery;
  }): Promise<TemplateSelectionInput> {
    const profile = await this.onboardingRepository.findProfile(input.userId);

    return {
      goal: this.goalOf(profile?.data),
      daysPerWeek: input.daysPerWeek,
      availableEquipment: this.equipmentOf(profile?.data),
      trainingExperience: this.experienceOf(profile?.data),
      recovery: input.recovery,
    };
  }

  /**
   * The template that fits the user.
   *
   * @returns The template, or `null` when no template fits the user.
   */
  async template(input: {
    userId: string;
    daysPerWeek: number;
    recovery: ProgramRecovery;
  }): Promise<ProgramTemplate | null> {
    const selection = await this.selectionInput(input);

    return selectTemplate(selection, await this.templates());
  }

  /**
   * The days of the program of the user.
   *
   * The days are the template adapted to the equipment of the user, to the
   * duration of the session and to the recovery.
   */
  async days(input: {
    userId: string;
    daysPerWeek: number;
    durationMinutes: number;
    recovery: ProgramRecovery;
    avoidPatterns?: readonly MovementPattern[];
  }): Promise<ProgramDay[]> {
    const template = await this.template(input);

    if (!template) {
      return [];
    }

    const profile = await this.onboardingRepository.findProfile(input.userId);

    return buildProgram({
      template,
      durationMinutes: input.durationMinutes,
      recovery: input.recovery,
      availableEquipment: this.equipmentOf(profile?.data),
      avoidPatterns: input.avoidPatterns,
    });
  }

  /**
   * The goal of the user.
   */
  private goalOf(profile: OnboardingProfile | null | undefined): Goal {
    return profile?.primaryGoal ?? "MAINTAIN_HEALTH";
  }

  /**
   * The equipment of the user.
   */
  private equipmentOf(
    profile: OnboardingProfile | null | undefined,
  ): Equipment[] {
    return (profile?.availableEquipment ?? []) as Equipment[];
  }

  /**
   * The experience of the user with training.
   */
  private experienceOf(
    profile: OnboardingProfile | null | undefined,
  ): TrainingExperience {
    return profile?.trainingExperience ?? "BEGINNER";
  }
}
